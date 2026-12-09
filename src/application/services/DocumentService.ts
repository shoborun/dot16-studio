import { ColorAdjust } from '../../domain/adjust/ColorAdjust';
import type { PixelBuffer } from '../../domain/pixel/PixelBuffer';
import { PixelTransform } from '../../domain/pixel/PixelTransform';
import type { EditorStore } from '../EditorStore';
import type { AdjustmentService } from './AdjustmentService';
import type { ClipboardService } from './ClipboardService';

/** 履歴・レイヤー・変形・フィルタなど、ドキュメントへの操作 */
export class DocumentService {
  constructor(
    private readonly store: EditorStore,
    private readonly clipboard: ClipboardService,
    private readonly adjust: AdjustmentService
  ) {}

  /** 編集前に、開いている補正や貼り付けを確定させる */
  private settle(): void {
    this.adjust.applyIfOpen();
    this.clipboard.commitFloating();
  }

  // ---------- History ----------
  undo(): void {
    this.adjust.cancelIfOpen();
    // 移動中・貼り付け中の画像があれば、まずそれを取り消すだけにする
    if (this.store.floating) {
      this.clipboard.cancelFloating();
      return;
    }
    const doc = this.store.history.undo();
    if (doc) {
      this.store.document = doc;
      this.store.markDirty();
      this.store.notify();
    }
  }

  redo(): void {
    this.adjust.cancelIfOpen();
    this.clipboard.cancelFloating();
    const doc = this.store.history.redo();
    if (doc) {
      this.store.document = doc;
      this.store.markDirty();
      this.store.notify();
    }
  }

  // ---------- Layers ----------
  selectLayer(index: number): void {
    if (index === this.store.document.activeIndex) return;
    this.settle();
    this.store.document.select(index);
    this.store.notify();
  }

  addLayer(): void {
    this.settle();
    if (this.store.document.addLayer()) this.store.commit();
  }

  mergeDown(): void {
    this.settle();
    if (this.store.document.mergeActiveDown()) this.store.commit();
  }

  removeLayer(): void {
    this.settle();
    if (this.store.document.removeActive()) this.store.commit();
  }

  moveLayer(from: number, to: number): void {
    this.settle();
    if (this.store.document.moveLayer(from, to)) this.store.commit();
  }

  renameLayer(index: number, name: string): void {
    if (this.store.document.rename(index, name)) this.store.commit();
    else this.store.notify();
  }

  toggleVisibility(index: number): void {
    this.settle();
    const layer = this.store.document.layers[index];
    if (!layer) return;
    layer.visible = !layer.visible;
    this.store.commit();
  }

  /** スライダー操作中のプレビュー（履歴に積まない） */
  previewOpacity(value: number): void {
    const layer = this.store.document.activeLayer;
    if (!layer) return;
    layer.opacity = Math.max(0, Math.min(100, Math.round(value)));
    this.store.notify();
  }

  commitOpacity(): void {
    this.store.commit();
  }

  clearActiveLayer(): void {
    this.settle();
    this.replaceActive(p => {
      const next = p.clone();
      next.clear();
      return next;
    });
  }

  // ---------- Transform ----------
  shift(dx: number, dy: number): void {
    this.settle();
    this.replaceActive(p => PixelTransform.shift(p, dx, dy));
  }

  flip(horizontal: boolean): void {
    this.settle();
    this.replaceActive(p => PixelTransform.flip(p, horizontal));
  }

  // ---------- Filters（表示中の全レイヤー・選択範囲内） ----------
  grayscale(): void {
    this.applyToVisible(p => ColorAdjust.grayscale(p, this.store.selectionMask));
  }

  invert(): void {
    this.applyToVisible(p => ColorAdjust.invert(p, this.store.selectionMask));
  }

  private replaceActive(fn: (p: PixelBuffer) => PixelBuffer): void {
    const layer = this.store.document.activeLayer;
    if (!layer) return;
    layer.pixels = fn(layer.pixels);
    this.store.commit();
  }

  private applyToVisible(fn: (p: PixelBuffer) => PixelBuffer): void {
    this.settle();
    this.store.document.layers.forEach(l => {
      if (l.visible) l.pixels = fn(l.pixels);
    });
    this.store.commit();
  }
}
