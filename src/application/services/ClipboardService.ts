import { GRID } from '../../domain/constants';
import { FloodFill } from '../../domain/drawing/FloodFill';
import { PixelTransform } from '../../domain/pixel/PixelTransform';
import { Rects, type Point } from '../../domain/geometry/Geometry';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';

/**
 * 選択範囲・コピー/貼り付け・フローティング（持ち上げて移動中の画像）の管理。
 * 選択範囲を動かすと中身がフローティングになり、確定するまで元の位置は空く。
 */
export class ClipboardService {
  constructor(private readonly store: EditorStore, private readonly notifier: Notifier) {}

  copy(cut: boolean): void {
    const s = this.store;
    // 移動中の画像があれば確定し、その範囲を対象にする
    this.commitKeepingSelection();
    const area = s.selection ?? Rects.full();
    const layer = s.document.activeLayer;
    if (!layer) return;
    s.clipboard = layer.pixels.crop(area);
    if (cut) {
      const next = layer.pixels.clone();
      next.clear(Rects.toMask(area));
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
      x: Math.floor((GRID - cb.width) / 2),
      y: Math.floor((GRID - cb.height) / 2),
      buffer: cb.clone(),
      origin: null
    };
    s.selection = null;
    s.setTool('move');
    s.notify();
  }

  /** 選択範囲の中身をアクティブレイヤーから持ち上げてフローティングにする */
  liftSelection(): boolean {
    const s = this.store;
    const sel = s.selection;
    const layer = s.document.activeLayer;
    if (!sel || !layer || s.floating) return false;
    const buffer = layer.pixels.crop(sel);
    const next = layer.pixels.clone();
    next.clear(Rects.toMask(sel));
    layer.pixels = next;
    s.floating = { x: sel.x, y: sel.y, buffer, origin: { x: sel.x, y: sel.y } };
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

  /** フローティングを取り消す。持ち上げたものは元の位置に戻す */
  cancelFloating(): void {
    const s = this.store;
    const f = s.floating;
    if (!f) return;
    const layer = s.document.activeLayer;
    if (f.origin && layer) {
      const next = layer.pixels.clone();
      next.stamp(f.buffer, f.origin.x, f.origin.y);
      layer.pixels = next;
      s.selection = { x: f.origin.x, y: f.origin.y, w: f.buffer.width, h: f.buffer.height };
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

  /** 選択範囲の中身だけを反転・回転（持ち上げた状態になり、確定するまで動かせる） */
  transformSelection(kind: 'flipH' | 'flipV' | 'rotateCW' | 'rotateCCW'): void {
    if (!this.store.floating && !this.liftSelection()) return;
    const f = this.store.floating!;
    if (kind === 'flipH' || kind === 'flipV') {
      f.buffer = PixelTransform.flip(f.buffer, kind === 'flipH');
    } else {
      const { width: w, height: h } = f.buffer;
      f.buffer = PixelTransform.rotate90(f.buffer, kind === 'rotateCW');
      // 中心を保つ
      f.x += Math.floor((w - h) / 2);
      f.y += Math.floor((h - w) / 2);
    }
    this.store.notify();
  }

  /** 移動中の画像を確定し、その範囲を選択範囲として残す（色調補正を範囲にかける前など） */
  commitKeepingSelection(): void {
    const f = this.store.floating;
    if (!f) return;
    const rect = { x: f.x, y: f.y, w: f.buffer.width, h: f.buffer.height };
    this.commitFloating();
    const x0 = Math.max(0, rect.x);
    const y0 = Math.max(0, rect.y);
    const x1 = Math.min(GRID, rect.x + rect.w);
    const y1 = Math.min(GRID, rect.y + rect.h);
    this.store.selection = x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
    this.store.notify();
  }

  selectAll(): void {
    this.commitFloating();
    if (this.store.document.isEmpty) return;
    this.store.selection = Rects.full();
    this.store.notify();
  }

  /** つながった同じ色の部分を囲む範囲を選択 */
  selectRegion(p: Point): void {
    this.commitFloating();
    const layer = this.store.document.activeLayer;
    if (!layer) return;
    this.store.selection = FloodFill.regionBounds(layer.pixels, p[0], p[1]);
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
    next.clear(Rects.toMask(s.selection));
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
}
