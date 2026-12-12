import { GRID } from '../../domain/constants';
import { Color } from '../../domain/color/Color';
import { ShapeGeometry, type Symmetry } from '../../domain/drawing/ShapeGeometry';
import type { Point, PixelMask, Rect } from '../../domain/geometry/Geometry';
import type { OutlineSegment } from '../../domain/geometry/Selection';
import type { PixelBuffer } from '../../domain/pixel/PixelBuffer';
import { PixelPainter } from './PixelPainter';

export interface GradientOverlay {
  mode: 'points' | 'linear' | 'luminance';
  stops: ReadonlyArray<{ id: number; x: number; y: number; color: string }>;
  selectedId: number | null;
  start: Point;
  end: Point;
  /** エリア型で点どうしを結ぶ線（ストップの番号の組） */
  links: ReadonlyArray<readonly [number, number]>;
}

export interface CanvasScene {
  composite: PixelBuffer;
  preview: readonly Point[] | null;
  previewColor: string;
  symmetry: Symmetry;
  mask: PixelMask;
  /** 選択範囲・移動中の画像の輪郭（複数の範囲や任意の形に対応） */
  selection: readonly OutlineSegment[] | null;
  floating: readonly OutlineSegment[] | null;
  showGrid: boolean;
  showGuide: boolean;
  accent: string;
  gradient: GradientOverlay | null;
  /** ペンの塗り範囲（カーソル位置） */
  brush: Rect | null;
}

/** 表示領域上での絵の位置（すべてデバイスピクセル） */
export interface CanvasLayout {
  ox: number;
  oy: number;
  cell: number;
  dpr: number;
}

/**
 * 表示領域と同じ大きさのキャンバスに、拡大・移動を反映して描画する。
 * 拡大しても巨大なキャンバスを作らないため、高倍率でも軽い。
 */
export class CanvasRenderer {
  private readonly painter = new PixelPainter();
  private checker: { size: number; pattern: CanvasPattern } | null = null;
  march = 0;

  render(canvas: HTMLCanvasElement, scene: CanvasScene, layout: CanvasLayout): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { ox, oy, cell, dpr } = layout;
    const size = cell * GRID;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.clip();

    // 透過チェッカー
    ctx.fillStyle = this.checkerPattern(ctx, Math.max(4, Math.round(6 * dpr)));
    ctx.fillRect(0, 0, size, size);
    this.painter.draw(ctx, scene.composite, 0, 0, size, size);

    if (scene.preview && scene.preview.length > 0) {
      const [r, g, b] = Color.hexToRgba(scene.previewColor);
      ctx.fillStyle = `rgba(${r},${g},${b},0.85)`;
      for (const p of scene.preview) {
        for (const [x, y] of ShapeGeometry.mirror(p, scene.symmetry)) {
          if (x < 0 || x >= GRID || y < 0 || y >= GRID || !scene.mask(x, y)) continue;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }

    // ピクセルグリッド（セルが小さすぎるときは描かない）
    if (scene.showGrid && cell >= 6 * dpr) {
      ctx.strokeStyle = 'rgba(30, 35, 45, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < GRID; i++) {
        const p = i * cell + 0.5;
        ctx.moveTo(p, 0); ctx.lineTo(p, size);
        ctx.moveTo(0, p); ctx.lineTo(size, p);
      }
      ctx.stroke();
    }

    if (scene.showGuide) {
      const mid = (GRID / 2) * cell + 0.5;
      ctx.strokeStyle = scene.accent;
      ctx.lineWidth = Math.max(1, Math.round(dpr));
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.moveTo(mid, 0); ctx.lineTo(mid, size);
      ctx.moveTo(0, mid); ctx.lineTo(size, mid);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (scene.brush) {
      const b = scene.brush;
      const lw = Math.max(1, Math.round(dpr));
      ctx.lineWidth = lw;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.strokeRect(b.x * cell + lw / 2, b.y * cell + lw / 2, b.w * cell - lw, b.h * cell - lw);
      ctx.strokeStyle = 'rgba(20, 28, 40, 0.75)';
      ctx.strokeRect(b.x * cell + lw * 1.5, b.y * cell + lw * 1.5, b.w * cell - lw * 3, b.h * cell - lw * 3);
    }

    if (scene.selection) this.ants(ctx, scene.selection, cell, dpr, scene.accent, [4, 4]);
    if (scene.floating) this.ants(ctx, scene.floating, cell, dpr, scene.accent, [5, 3]);
    ctx.restore();

    // 外枠（絵の外側に 1px）
    ctx.strokeStyle = 'rgba(20, 28, 40, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 0.5, oy - 0.5, size + 1, size + 1);

    if (scene.gradient) {
      ctx.save();
      ctx.translate(ox, oy);
      this.gradientOverlay(ctx, scene.gradient, cell, dpr, scene.accent);
      ctx.restore();
    }
  }

  private checkerPattern(ctx: CanvasRenderingContext2D, q: number): CanvasPattern {
    if (this.checker && this.checker.size === q) return this.checker.pattern;
    const c = document.createElement('canvas');
    c.width = c.height = q * 2;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, q * 2, q * 2);
    g.fillStyle = '#e3e5e8';
    g.fillRect(q, 0, q, q);
    g.fillRect(0, q, q, q);
    const pattern = ctx.createPattern(c, 'repeat')!;
    this.checker = { size: q, pattern };
    return pattern;
  }

  /** 輪郭の線分に沿って点線（白の下地＋アクセント色の破線） */
  private ants(ctx: CanvasRenderingContext2D, segs: readonly OutlineSegment[], cell: number, dpr: number, color: string, dash: number[]): void {
    if (segs.length === 0) return;
    const lw = Math.max(1, Math.round(1.5 * dpr));
    const size = cell * GRID;
    // 絵の端の線が半分切れないよう、内側に寄せる
    const pos = (v: number) => Math.min(size - lw / 2, Math.max(lw / 2, v * cell));
    const path = () => {
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of segs) {
        ctx.moveTo(pos(x0), pos(y0));
        ctx.lineTo(pos(x1), pos(y1));
      }
    };
    ctx.lineWidth = lw;
    ctx.lineCap = 'square';
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffffff';
    path();
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.setLineDash(dash.map(d => d * dpr));
    ctx.lineDashOffset = -this.march * dpr;
    path();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';
  }

  private gradientOverlay(ctx: CanvasRenderingContext2D, g: GradientOverlay, cell: number, dpr: number, accent: string): void {
    const center = (p: Point): Point => [(p[0] + 0.5) * cell, (p[1] + 0.5) * cell];
    const dot = (p: Point, color: string, radius: number, selected: boolean) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2 * dpr;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p[0], p[1], radius + 1.5 * dpr, 0, Math.PI * 2);
      ctx.lineWidth = (selected ? 2 : 1) * dpr;
      ctx.strokeStyle = selected ? accent : 'rgba(20, 28, 40, 0.6)';
      ctx.stroke();
    };
    const label = (p: Point, n: number, r: number) => {
      ctx.font = `700 ${Math.max(9, Math.round(r * 1.05))}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3 * dpr;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeText(String(n), p[0], p[1] - r - 7 * dpr);
      ctx.fillStyle = '#22262b';
      ctx.fillText(String(n), p[0], p[1] - r - 7 * dpr);
    };
    if (g.mode === 'points') {
      const r = Math.max(5 * dpr, Math.min(14 * dpr, cell * 0.32));
      // 点を結んだ面（三角形）の辺
      ctx.lineWidth = Math.max(1, dpr);
      ctx.setLineDash([3 * dpr, 3 * dpr]);
      ctx.strokeStyle = 'rgba(20, 28, 40, 0.55)';
      ctx.beginPath();
      for (const [i, j] of g.links) {
        const a = g.stops[i];
        const b = g.stops[j];
        if (!a || !b) continue;
        const pa = center([a.x, a.y]);
        const pb = center([b.x, b.y]);
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      g.stops.forEach((s, i) => {
        const p = center([s.x, s.y]);
        dot(p, s.color, s.id === g.selectedId ? r * 1.2 : r, s.id === g.selectedId);
        label(p, i + 1, r);
      });
    } else if (g.mode === 'linear') {
      const a = center(g.start);
      const b = center(g.end);
      ctx.lineWidth = 3 * dpr;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.lineWidth = 1.5 * dpr;
      ctx.strokeStyle = accent;
      ctx.setLineDash([4 * dpr, 3 * dpr]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.setLineDash([]);
      const n = g.stops.length;
      const r = Math.max(4 * dpr, Math.min(10 * dpr, cell * 0.24));
      g.stops.forEach((s, i) => {
        const t = n === 1 ? 0 : i / (n - 1);
        const p: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        dot(p, s.color, r, false);
        label(p, i + 1, r);
      });
    }
  }
}
