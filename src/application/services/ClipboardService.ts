import { GRID } from '../../domain/constants';
import { FloodFill } from '../../domain/drawing/FloodFill';
import type { Point, Rect } from '../../domain/geometry/Geometry';
import { Selection } from '../../domain/geometry/Selection';
import { PixelBuffer } from '../../domain/pixel/PixelBuffer';
import { PixelTransform } from '../../domain/pixel/PixelTransform';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';

/** 範囲の矩形ぶんのバッファで、選択されている所だけ alpha 255 の形 */
function shapeOf(sel: Selection, area: Rect): PixelBuffer {
  const shape = new PixelBuffer(area.w, area.h);
  for (let y = 0; y < area.h; y++) {
    for (let x = 0; x < area.w; x++) {
      if (sel.has(area.x + x, area.y + y)) shape.set(x, y, [255, 255, 255, 255]);
    }
  }
  return shape;
}

/** 形の外側を透明にする */
function maskByShape(buf: PixelBuffer, shape: PixelBuffer): PixelBuffer {
  const out = buf.clone();
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) if (shape.alpha(x, y) === 0) out.set(x, y, [0, 0, 0, 0]);
  }
  return out;
}

/**
 * 選択範囲・コピー/貼り付け・フローティング（持ち上げて移動中の画像）の管理。
 * 選択範囲はピクセル単位で、複数の範囲を含められる。
 * 選択範囲を動かすと中身がフローティングになり、確定するまで元の位置は空く。
 */
export class ClipboardService {
  constructor(private readonly store: EditorStore, private readonly notifier: Notifier) {}

  copy(cut: boolean): void {
    const s = this.store;
    // 移動中の画像があれば確定し、その範囲を対象にする
    this.commitKeepingSelection();
    const layer = s.document.activeLayer;
    if (!layer) return;
    const sel = s.selection ?? Selection.full();
    const area = sel.bounds();
    if (!area) return;
    const shape = shapeOf(sel, area);
    s.clipboard = { buffer: maskByShape(layer.pixels.crop(area), shape), shape };
    if (cut) {
      const next = layer.pixels.clone();
      next.clear(sel.toMask());
      layer.pixels = next;
      s.commit();
      this.notifier.show('切り取りました');
    } else {
      this.notifier.show('コピーしました');
    }
  }

  paste(): void {
    const s = this.store;
    if (!s.clipboard) {
      this.notifier.show('クリップボードが空です');
      return;
    }
    if (s.document.isEmpty) {
      this.notifier.show('レイヤーがありません');
      return;
    }
    this.commitFloating();
    const cb = s.clipboard;
    s.floating = {
      x: Math.floor((GRID - cb.buffer.width) / 2),
      y: Math.floor((GRID - cb.buffer.height) / 2),
      buffer: cb.buffer.clone(),
      shape: cb.shape.clone(),
      origin: null
    };
    s.selection = null;
    s.setTool('move');
    s.notify();
  }

  /** 選択範囲の中身をアクティブレイヤーから持ち上げてフローティングにする（複数範囲はまとめて） */
  liftSelection(): boolean {
    const s = this.store;
    const sel = s.selection;
    const layer = s.document.activeLayer;
    const area = sel?.bounds();
    if (!sel || !area || !layer || s.floating) return false;
    const shape = shapeOf(sel, area);
    const buffer = maskByShape(layer.pixels.crop(area), shape);
    const next = layer.pixels.clone();
    next.clear(sel.toMask());
    layer.pixels = next;
    s.floating = { x: area.x, y: area.y, buffer, shape, origin: { x: area.x, y: area.y } };
    s.selection = null;
    return true;
  }

  /** フローティングをアクティブレイヤーへ確定 */
  commitFloating(record = true): void {
    const s = this.store;
    const f = s.floating;
    if (!f) return;
    const layer = s.document.activeLayer;
    if (layer) {
      const next = layer.pixels.clone();
      next.stamp(f.buffer, f.x, f.y);
      layer.pixels = next;
    }
    s.floating = null;
    if (record) s.commit();
    else s.notify();
  }

  /** フローティングを取り消す。持ち上げたものは元の位置に戻し、元の選択範囲も戻す */
  cancelFloating(): void {
    const s = this.store;
    const f = s.floating;
    if (!f) return;
    const layer = s.document.activeLayer;
    if (f.origin && layer) {
      const next = layer.pixels.clone();
      next.stamp(f.buffer, f.origin.x, f.origin.y);
      layer.pixels = next;
      s.selection = this.selectionFromShape(f.shape, f.origin.x, f.origin.y);
    }
    s.floating = null;
    s.notify();
  }

  moveFloating(x: number, y: number): void {
    const f = this.store.floating;
    if (!f || (f.x === x && f.y === y)) return;
    f.x = x;
    f.y = y;
    this.store.notify();
  }

  /** 矢印キー: 選択範囲があれば持ち上げてから 1px 移動 */
  nudge(dx: number, dy: number): boolean {
    if (!this.store.floating && !this.liftSelection()) return false;
    const f = this.store.floating!;
    this.moveFloating(f.x + dx, f.y + dy);
    return true;
  }

  /** 選択範囲の中身だけを反転・回転（複数範囲は全体を 1 つの塊として扱う） */
  transformSelection(kind: 'flipH' | 'flipV' | 'rotateCW' | 'rotateCCW'): void {
    if (!this.store.floating && !this.liftSelection()) return;
    const f = this.store.floating!;
    if (kind === 'flipH' || kind === 'flipV') {
      f.buffer = PixelTransform.flip(f.buffer, kind === 'flipH');
      f.shape = PixelTransform.flip(f.shape, kind === 'flipH');
    } else {
      const { width: w, height: h } = f.buffer;
      const cw = kind === 'rotateCW';
      f.buffer = PixelTransform.rotate90(f.buffer, cw);
      f.shape = PixelTransform.rotate90(f.shape, cw);
      // 中心を保つ
      f.x += Math.floor((w - h) / 2);
      f.y += Math.floor((h - w) / 2);
    }
    this.store.notify();
  }

  /** 移動中の画像を確定し、その形を選択範囲として残す（色調補正を範囲にかける前など） */
  commitKeepingSelection(): void {
    const f = this.store.floating;
    if (!f) return;
    const sel = this.selectionFromShape(f.shape, f.x, f.y);
    this.commitFloating();
    this.store.selection = sel;
    this.store.notify();
  }

  selectAll(): void {
    this.commitFloating();
    if (this.store.document.isEmpty) return;
    this.store.selection = Selection.full();
    this.store.notify();
  }

  /** つながった同じ色の部分を選択。add=true なら今の選択範囲に追加 */
  selectRegion(p: Point, add = false): void {
    this.commitKeepingSelection();
    const layer = this.store.document.activeLayer;
    if (!layer) return;
    const region = FloodFill.region(layer.pixels, p[0], p[1]);
    if (!region) return;
    const cur = this.store.selection;
    this.store.selection = add && cur ? cur.union(region) : region;
    this.store.notify();
  }

  /** 選択範囲（または移動中の画像）を消去 */
  deleteSelection(): void {
    const s = this.store;
    if (s.floating) {
      const lifted = !!s.floating.origin;
      s.floating = null;
      if (lifted) s.commit();
      else s.notify();
      return;
    }
    const layer = s.document.activeLayer;
    if (!s.selection || !layer) return;
    const next = layer.pixels.clone();
    next.clear(s.selection.toMask());
    layer.pixels = next;
    s.commit();
  }

  deselect(): void {
    this.commitFloating();
    if (this.store.selection) {
      this.store.selection = null;
      this.store.notify();
    }
  }

  /** フローティングの形（左上が ox, oy）をキャンバス上の選択範囲に変換（はみ出しは切り捨て） */
  private selectionFromShape(shape: PixelBuffer, ox: number, oy: number): Selection | null {
    return Selection.fromPredicate((x, y) => shape.alpha(x - ox, y - oy) > 0).orNull();
  }
}

/** ClipboardService 外でも使う: 選択の形と、形の外を透明にする処理 */
export const ClipboardShapes = { shapeOf, maskByShape };
