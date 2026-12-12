import { Color, type Rgba } from '../../domain/color/Color';
import { FloodFill } from '../../domain/drawing/FloodFill';
import { ShapeGeometry } from '../../domain/drawing/ShapeGeometry';
import { Rects, type Point, type Rect } from '../../domain/geometry/Geometry';
import { Selection } from '../../domain/geometry/Selection';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';
import type { AdjustmentService } from './AdjustmentService';
import type { ClipboardService } from './ClipboardService';

/** 範囲選択の修飾キー: Shift で追加、Ctrl で取り除き */
export interface SelectModifiers {
  add: boolean;
  subtract: boolean;
}

const NO_MODIFIERS: SelectModifiers = { add: false, subtract: false };

type PointerMode = 'draw' | 'line' | 'select' | 'float' | 'eyedrop' | 'gradient';

const ERASE: Rgba = [0, 0, 0, 0];

/** キャンバス上のポインタ操作をツールごとの編集に変換する */
export class CanvasInteraction {
  private mode: PointerMode | null = null;
  private start: Point = [0, 0];
  private last: Point = [0, 0];
  private floatOffset: Point = [0, 0];
  private moved = false;
  /** 範囲選択を始めたときの選択範囲と、その操作の種類 */
  private selectBase: Selection | null = null;
  private selectOp: 'replace' | 'add' | 'subtract' = 'replace';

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
    return this.store.tool === 'move' && this.hasSelectionAt(p);
  }

  hover(p: Point | null): void {
    const c = this.store.cursor;
    if (c === p || (c && p && c[0] === p[0] && c[1] === p[1])) return;
    this.store.cursor = p;
    this.store.notify();
  }

  /** outside=true は絵の外から押し始めた場合（座標は端に寄せた値） */
  pointerDown(p: Point, outside = false, mods: SelectModifiers = NO_MODIFIERS): void {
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
      this.moveToolDown(p, outside, mods);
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
      case 'select': {
        const r = Rects.fromCorners(this.start, p);
        s.selection = this.combine(r);
        s.statusExtra = `${this.selectOp === 'subtract' ? '除外' : this.selectOp === 'add' ? '追加' : '選択'} ${r.w}×${r.h}`;
        break;
      }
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
        // ドラッグせずにクリックしただけなら選択解除（Shift / Ctrl のときはそのまま）
        // Shift / Ctrl＋クリックだけなら元の選択範囲のまま（ダブルクリックでの追加に備える）
        if (!this.moved) s.selection = this.selectOp === 'replace' ? null : this.selectBase;
        this.selectBase = null;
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
  doubleClick(p: Point, add = false): void {
    if (this.store.tool !== 'move' || this.store.adjustPanel === 'gradient') return;
    this.clipboard.selectRegion(p, add);
  }

  /** この位置で右クリックしたら選択範囲メニューを出すか */
  hasSelectionAt(p: Point | null): boolean {
    if (!p) return false;
    const f = this.store.floating;
    if (f) return f.shape.alpha(p[0] - f.x, p[1] - f.y) > 0;
    return !!this.store.selection?.has(p[0], p[1]);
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

  private moveToolDown(p: Point, outside: boolean, mods: SelectModifiers): void {
    const s = this.store;
    const modified = mods.add || mods.subtract;
    // 移動中の画像をつかむ（複数範囲はまとめて動く）
    if (!modified && !outside && this.hasSelectionAt(p) && s.floating) {
      this.grab(p);
      return;
    }
    // Shift / Ctrl のときは、移動中の画像を確定して形を選択範囲に戻してから足し引きする
    if (modified) this.clipboard.commitKeepingSelection();
    else this.clipboard.commitFloating();
    this.adjust.applyIfOpen();
    // 選択範囲をつかむ → 中身を持ち上げて移動
    if (!modified && !outside && this.hasSelectionAt(p) && this.clipboard.liftSelection()) {
      this.grab(p);
      s.notify();
      return;
    }
    // 範囲選択（新規 / 追加 / 取り除き）
    if (s.document.isEmpty) return;
    this.mode = 'select';
    this.selectBase = s.selection;
    this.selectOp = mods.subtract ? 'subtract' : mods.add ? 'add' : 'replace';
    s.selection = this.combine(Rects.fromCorners(p, p));
    s.notify();
  }

  /** ドラッグ中の矩形を、始めたときの選択範囲と組み合わせる */
  private combine(r: Rect): Selection | null {
    const rect = Selection.rect(r);
    const base = this.selectBase;
    if (this.selectOp === 'add') return base ? base.union(rect) : rect;
    if (this.selectOp === 'subtract') return base ? base.subtract(rect).orNull() : null;
    return rect;
  }

  private grab(p: Point): void {
    const f = this.store.floating!;
    this.mode = 'float';
    this.floatOffset = [p[0] - f.x, p[1] - f.y];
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
