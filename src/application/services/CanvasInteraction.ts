import { Color, type Rgba } from '../../domain/color/Color';
import { FloodFill } from '../../domain/drawing/FloodFill';
import { ShapeGeometry } from '../../domain/drawing/ShapeGeometry';
import { Rects, type Point, type Rect } from '../../domain/geometry/Geometry';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';
import type { AdjustmentService } from './AdjustmentService';
import type { ClipboardService } from './ClipboardService';

type PointerMode = 'draw' | 'line' | 'select' | 'float' | 'eyedrop' | 'gradient';

const ERASE: Rgba = [0, 0, 0, 0];

/** キャンバス上のポインタ操作をツールごとの編集に変換する */
export class CanvasInteraction {
  private mode: PointerMode | null = null;
  private start: Point = [0, 0];
  private last: Point = [0, 0];
  private floatOffset: Point = [0, 0];
  private moved = false;

  constructor(
    private readonly store: EditorStore,
    private readonly clipboard: ClipboardService,
    private readonly adjust: AdjustmentService,
    private readonly notifier: Notifier
  ) {}

  get busy(): boolean {
    return this.mode !== null;
  }

  /** マウスツールで、この位置をつかむと移動になるか（カーソル表示用） */
  isGrabbable(p: Point | null): boolean {
    const s = this.store;
    if (!p || s.tool !== 'move') return false;
    const r = this.floatingRect() ?? s.selection;
    return !!r && Rects.contains(r, p[0], p[1]);
  }

  hover(p: Point | null): void {
    const c = this.store.cursor;
    if (c === p || (c && p && c[0] === p[0] && c[1] === p[1])) return;
    this.store.cursor = p;
    this.store.notify();
  }

  /** outside=true は絵の外から押し始めた場合（座標は端に寄せた値） */
  pointerDown(p: Point, outside = false): void {
    const s = this.store;
    this.start = p;
    this.last = p;
    this.moved = false;
    s.cursor = p;

    if (s.altDown || s.tool === 'eyedropper') {
      this.mode = 'eyedrop';
      this.pick(p);
      return;
    }

    if (s.adjustPanel === 'gradient') {
      this.mode = 'gradient';
      this.adjust.gradientPointerDown(p);
      return;
    }

    if (s.tool === 'move') {
      this.moveToolDown(p, outside);
      return;
    }
    if (outside) return;

    // 描画ツールでは、移動中の画像を確定してから描く
    this.clipboard.commitFloating();
    this.adjust.applyIfOpen();
    if (s.document.isEmpty) return;

    switch (s.tool) {
      case 'pen':
      case 'eraser':
        this.mode = 'draw';
        if (s.tool === 'pen') s.useColor(s.color);
        this.paint([p]);
        break;
      case 'bucket':
        this.fillAt(p, s.color);
        return;
      case 'line':
        this.mode = 'line';
        s.shapePreview = [p];
        break;
    }
    s.notify();
  }

  pointerMove(p: Point): void {
    const s = this.store;
    if (!this.mode) {
      this.hover(p);
      return;
    }
    s.cursor = p;
    if (p[0] !== this.start[0] || p[1] !== this.start[1]) this.moved = true;
    switch (this.mode) {
      case 'eyedrop':
        this.pick(p);
        return;
      case 'gradient':
        this.adjust.gradientPointerMove(p);
        return;
      case 'float':
        this.clipboard.moveFloating(p[0] - this.floatOffset[0], p[1] - this.floatOffset[1]);
        return;
      case 'draw':
        if (p[0] === this.last[0] && p[1] === this.last[1]) return;
        this.paint(ShapeGeometry.bresenham(this.last, p));
        this.last = p;
        break;
      case 'line': {
        const res = ShapeGeometry.equalStepLine(this.start[0], this.start[1], p[0], p[1]);
        s.shapePreview = res.points;
        s.statusExtra = res.info;
        break;
      }
      case 'select':
        s.selection = Rects.fromCorners(this.start, p);
        s.statusExtra = `選択 ${s.selection.w}×${s.selection.h}`;
        break;
    }
    s.notify();
  }

  pointerUp(): void {
    const s = this.store;
    const mode = this.mode;
    this.mode = null;
    switch (mode) {
      case 'gradient':
        this.adjust.gradientPointerUp();
        break;
      case 'draw':
        s.commit();
        break;
      case 'line':
        if (s.shapePreview) {
          s.useColor(s.color);
          this.paint(s.shapePreview, 1);
          s.shapePreview = null;
          s.statusExtra = '';
          s.commit();
        }
        break;
      case 'select':
        // ドラッグせずにクリックしただけなら選択解除
        if (!this.moved) s.selection = null;
        s.statusExtra = '';
        s.notify();
        break;
      default:
        break;
    }
  }

  /**
   * 操作を途中でやめる（2 本指の操作に切り替わったときなど）。
   * 描きかけの線は取り消し、範囲選択はなかったことにする。
   */
  abort(): void {
    const s = this.store;
    const mode = this.mode;
    this.mode = null;
    if (mode === 'draw') {
      const doc = s.history.current();
      if (doc) s.document = doc;
    } else if (mode === 'line') {
      s.shapePreview = null;
    } else if (mode === 'select' && !this.moved) {
      s.selection = null;
    } else if (mode === 'gradient') {
      this.adjust.gradientPointerUp();
    }
    s.statusExtra = '';
    s.notify();
  }

  /** 結果を残したまま操作を終える（長押しでメニューを出したときなど） */
  release(): void {
    if (this.mode === 'gradient') this.adjust.gradientPointerUp();
    this.mode = null;
  }

  /** ダブルクリック: マウスツールではつながった同じ色の範囲を選択 */
  doubleClick(p: Point): void {
    if (this.store.tool !== 'move' || this.store.adjustPanel === 'gradient') return;
    this.clipboard.selectRegion(p);
  }

  /** この位置で右クリックしたら選択範囲メニューを出すか */
  hasSelectionAt(p: Point | null): boolean {
    if (!p) return false;
    const r = this.floatingRect() ?? this.store.selection;
    return !!r && Rects.contains(r, p[0], p[1]);
  }

  /** 右クリック（選択範囲の外）: 移動中の画像を確定して選択解除 */
  contextMenu(): void {
    this.clipboard.commitFloating();
    if (this.store.selection) {
      this.store.selection = null;
      this.store.notify();
      this.notifier.show('選択を解除しました');
    }
  }

  /** パレットからドロップされた色でその位置を塗りつぶす */
  dropColor(p: Point, hex: string): void {
    const s = this.store;
    if (!s.setColor(hex)) return;
    this.clipboard.commitFloating();
    this.adjust.applyIfOpen();
    this.fillAt(p, s.color);
  }

  private moveToolDown(p: Point, outside: boolean): void {
    const s = this.store;
    const fr = this.floatingRect();
    // 移動中の画像をつかむ
    if (!outside && fr && Rects.contains(fr, p[0], p[1])) {
      this.grab(p);
      return;
    }
    this.clipboard.commitFloating();
    this.adjust.applyIfOpen();
    // 選択範囲をつかむ → 中身を持ち上げて移動
    if (!outside && s.selection && Rects.contains(s.selection, p[0], p[1]) && this.clipboard.liftSelection()) {
      this.grab(p);
      s.notify();
      return;
    }
    // 新しく範囲選択
    if (s.document.isEmpty) return;
    this.mode = 'select';
    s.selection = Rects.fromCorners(p, p);
    s.notify();
  }

  private grab(p: Point): void {
    const f = this.store.floating!;
    this.mode = 'float';
    this.floatOffset = [p[0] - f.x, p[1] - f.y];
  }

  private floatingRect(): Rect | null {
    const f = this.store.floating;
    return f ? { x: f.x, y: f.y, w: f.buffer.width, h: f.buffer.height } : null;
  }

  private fillAt(p: Point, hex: string): void {
    const s = this.store;
    const layer = s.document.activeLayer;
    if (!layer) return;
    s.useColor(hex);
    if (FloodFill.fill(layer.pixels, p[0], p[1], Color.hexToRgba(hex), s.selectionMask)) s.commit();
    else s.notify();
  }

  /** ペンは太さぶんの正方形で塗る（ミラーは各ピクセルごとに反映） */
  private paint(points: readonly Point[], brush = this.store.tool === 'pen' ? this.store.penSize : 1): void {
    const s = this.store;
    const rgba = s.tool === 'eraser' ? ERASE : Color.hexToRgba(s.color);
    const mask = s.selectionMask;
    const layer = s.document.activeLayer;
    if (!layer) return;
    for (const pt of points) {
      for (const bp of ShapeGeometry.brush(pt, brush)) {
        for (const [x, y] of ShapeGeometry.mirror(bp, s.symmetry)) {
          if (mask(x, y)) layer.pixels.set(x, y, rgba);
        }
      }
    }
  }

  private pick(p: Point): void {
    const s = this.store;
    const f = s.floating;
    const c = s.document.flatten(f ? { buffer: f.buffer, x: f.x, y: f.y } : null).get(p[0], p[1]);
    if (c[3] > 0 && s.setColor(Color.rgbToHex(c[0], c[1], c[2]))) {
      s.statusExtra = `スポイト ${s.color.toUpperCase()}`;
    }
    s.notify();
  }
}
