import { AutoAntiAlias, type AntiAliasMode } from '../../domain/adjust/AutoAntiAlias';
import { ColorAdjust, NEUTRAL_HSL, type HslParams } from '../../domain/adjust/ColorAdjust';
import { GradientRecolor, type GradientMode, type GradientStop } from '../../domain/adjust/GradientRecolor';
import { GRID } from '../../domain/constants';
import { Color } from '../../domain/color/Color';
import type { Point } from '../../domain/geometry/Geometry';
import type { PixelBuffer } from '../../domain/pixel/PixelBuffer';
import type { EditorStore } from '../EditorStore';
import type { AdjustPanelKind } from '../types';
import type { ClipboardService } from './ClipboardService';

/** グラデーション色彩変更の編集状態 */
export interface GradientState {
  mode: GradientMode;
  stops: GradientStop[];
  selectedId: number | null;
  start: Point;
  end: Point;
  strength: number; // 0-100
}

const DEFAULT_GRADIENT_COLORS = ['#2f6bff', '#22c97a', '#ffd23f'];

/**
 * 色相・彩度・明度 / オートアンチエイリアシング / グラデーション色彩変更 のプレビューセッション。
 * 開いた時点のピクセルを保持し、パラメータ変更のたびに再計算する。
 */
export class AdjustmentService {
  hsl: HslParams = { ...NEUTRAL_HSL };
  aaMode: AntiAliasMode = 'outer';
  aaStrength = 40;
  gradient: GradientState;
  comparing = false;
  private backup: PixelBuffer[] | null = null;
  private nextStopId = 1;
  private dragStopId: number | null = null;
  private draggingLine = false;

  constructor(private readonly store: EditorStore, private readonly clipboard: ClipboardService) {
    const start: Point = [0, 0];
    const end: Point = [GRID - 1, GRID - 1];
    this.gradient = {
      mode: 'points',
      stops: DEFAULT_GRADIENT_COLORS.map((color, i, a) => this.makeStop(color, this.along(start, end, i / (a.length - 1)))),
      selectedId: null,
      start,
      end,
      strength: 100
    };
  }

  get kind(): AdjustPanelKind | null {
    return this.store.adjustPanel;
  }

  open(kind: AdjustPanelKind): void {
    if (this.kind === kind) return;
    if (this.kind) this.cancel();
    this.clipboard.commitFloating();
    this.backup = this.store.document.layers.map(l => l.pixels.clone());
    this.hsl = { ...NEUTRAL_HSL };
    this.aaMode = 'outer';
    this.aaStrength = 40;
    this.comparing = false;
    this.store.adjustPanel = kind;
    this.preview();
  }

  setHsl(patch: Partial<HslParams>): void {
    this.hsl = { ...this.hsl, ...patch };
    this.preview();
  }

  setAntiAlias(patch: { mode?: AntiAliasMode; strength?: number }): void {
    if (patch.mode) this.aaMode = patch.mode;
    if (patch.strength !== undefined) this.aaStrength = patch.strength;
    this.preview();
  }

  // ---------- グラデーション ----------
  setGradientMode(mode: GradientMode): void {
    this.patchGradient({ mode });
  }

  setGradientStrength(strength: number): void {
    this.patchGradient({ strength: Math.max(0, Math.min(100, Math.round(strength))) });
  }

  /** 色を追加（points モードでは線上の空いた位置に置く） */
  addStop(color: string): void {
    const g = this.gradient;
    const pos = this.along(g.start, g.end, g.stops.length % 2 === 0 ? 0.5 : 0.25 + (g.stops.length % 3) * 0.25);
    const stop = this.makeStop(color, pos);
    this.patchGradient({ stops: [...g.stops, stop], selectedId: stop.id });
  }

  removeStop(id: number): void {
    const g = this.gradient;
    if (g.stops.length <= 1) return;
    this.patchGradient({
      stops: g.stops.filter(s => s.id !== id),
      selectedId: g.selectedId === id ? null : g.selectedId
    });
  }

  selectStop(id: number | null): void {
    this.gradient = { ...this.gradient, selectedId: id };
    this.store.notify();
  }

  setStopColor(id: number, color: string): void {
    const hex = Color.normalizeHex(color);
    if (!hex) return;
    this.patchGradient({ stops: this.gradient.stops.map(s => (s.id === id ? { ...s, color: hex } : s)) });
  }

  /**
   * 色の順番を入れ替える。位置は番号に属するので動かさず、色だけが番号の間で移動する。
   */
  moveStopOrder(from: number, to: number): void {
    const stops = this.gradient.stops;
    if (from < 0 || from >= stops.length || from === to) return;
    const target = Math.max(0, Math.min(to, stops.length - 1));
    const colors = stops.map(s => s.color);
    const [moved] = colors.splice(from, 1);
    colors.splice(target, 0, moved);
    const next = stops.map((s, i) => ({ ...s, color: colors[i] }));
    this.patchGradient({ stops: next, selectedId: next[target].id });
  }

  /** 色の順番を反転（位置はそのまま） */
  reverseStops(): void {
    const colors = this.gradient.stops.map(s => s.color).reverse();
    this.patchGradient({ stops: this.gradient.stops.map((s, i) => ({ ...s, color: colors[i] })) });
  }

  /** キャンバス上の操作（points: 点の追加・移動 / linear: 方向の指定） */
  gradientPointerDown(p: Point): void {
    const g = this.gradient;
    if (g.mode === 'points') {
      const hit = [...g.stops].reverse().find(s => Math.abs(s.x - p[0]) <= 1 && Math.abs(s.y - p[1]) <= 1);
      if (hit) {
        this.dragStopId = hit.id;
        this.selectStop(hit.id);
      } else {
        const stop = this.makeStop(this.store.color, p);
        this.dragStopId = stop.id;
        this.patchGradient({ stops: [...g.stops, stop], selectedId: stop.id });
      }
    } else if (g.mode === 'linear') {
      this.draggingLine = true;
      this.patchGradient({ start: p, end: p });
    }
  }

  gradientPointerMove(p: Point): void {
    const g = this.gradient;
    if (this.dragStopId !== null) {
      const id = this.dragStopId;
      const cur = g.stops.find(s => s.id === id);
      if (!cur || (cur.x === p[0] && cur.y === p[1])) return;
      this.patchGradient({ stops: g.stops.map(s => (s.id === id ? { ...s, x: p[0], y: p[1] } : s)) });
    } else if (this.draggingLine) {
      if (g.end[0] === p[0] && g.end[1] === p[1]) return;
      this.patchGradient({ end: p });
    }
  }

  gradientPointerUp(): void {
    this.dragStopId = null;
    this.draggingLine = false;
  }

  // ---------- 共通 ----------
  /** 押している間だけ補正前を表示 */
  setComparing(on: boolean): void {
    if (!this.backup || this.comparing === on) return;
    this.comparing = on;
    if (on) this.restoreBackup();
    else this.preview();
  }

  apply(): void {
    if (!this.kind) return;
    if (this.comparing) {
      this.comparing = false;
      this.preview();
    }
    this.finish();
    this.store.commit();
  }

  cancel(): void {
    if (!this.kind) return;
    this.restoreBackup();
    this.finish();
    this.store.notify();
  }

  applyIfOpen(): void {
    if (this.kind) this.apply();
  }

  cancelIfOpen(): void {
    if (this.kind) this.cancel();
  }

  private patchGradient(patch: Partial<GradientState>): void {
    this.gradient = { ...this.gradient, ...patch };
    this.preview();
  }

  private makeStop(color: string, p: Point): GradientStop {
    return { id: this.nextStopId++, color, x: p[0], y: p[1] };
  }

  private along(a: Point, b: Point, t: number): Point {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
  }

  private finish(): void {
    this.backup = null;
    this.comparing = false;
    this.dragStopId = null;
    this.draggingLine = false;
    this.store.adjustPanel = null;
  }

  private restoreBackup(): void {
    const backup = this.backup;
    if (!backup) return;
    this.store.document.layers.forEach((l, i) => {
      if (backup[i]) l.pixels = backup[i].clone();
    });
    this.store.notify();
  }

  private transform(src: PixelBuffer): PixelBuffer {
    const mask = this.store.selectionMask;
    switch (this.kind) {
      case 'hsl':
        return ColorAdjust.hsl(src, this.hsl, mask);
      case 'aa':
        return AutoAntiAlias.apply(src, this.aaMode, this.aaStrength / 100, mask);
      case 'gradient': {
        const g = this.gradient;
        return GradientRecolor.apply(src, {
          mode: g.mode, stops: g.stops, start: g.start, end: g.end, strength: g.strength / 100
        }, mask);
      }
      default:
        return src.clone();
    }
  }

  private preview(): void {
    const backup = this.backup;
    if (!backup || this.comparing) {
      this.store.notify();
      return;
    }
    // グラデーションはアクティブレイヤーのみ、その他の補正は表示中の全レイヤーが対象
    const activeIndex = this.store.document.activeIndex;
    const onlyActive = this.kind === 'gradient';
    this.store.document.layers.forEach((l, i) => {
      const src = backup[i];
      if (!src) return;
      const target = onlyActive ? i === activeIndex : l.visible;
      l.pixels = target ? this.transform(src) : src.clone();
    });
    this.store.notify();
  }
}
