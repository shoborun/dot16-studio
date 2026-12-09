import { MAX_LAYERS } from '../constants';
import { Compositor, type CompositeOverlay } from '../pixel/Compositor';
import { PixelBuffer } from '../pixel/PixelBuffer';
import { Layer, type LayerInit } from './Layer';

/**
 * 1 枚の絵（レイヤーの集合）を表す集約。
 * layers[0] が最下層、末尾が最上層。
 */
export class PixelDocument {
  private constructor(
    private layerList: Layer[],
    private activeIdx: number,
    private nextId: number
  ) {}

  /** レイヤー 0 枚の空のドキュメント（起動直後・新規作成） */
  static empty(): PixelDocument {
    return new PixelDocument([], -1, 1);
  }

  /** レイヤー 0 枚（空のドキュメント）も許容する */
  static fromLayers(inits: readonly LayerInit[], active = 0): PixelDocument {
    const list = inits.slice(0, MAX_LAYERS).map((init, i) => Layer.from(i + 1, init));
    const idx = list.length === 0 ? -1 : Math.max(0, Math.min(active, list.length - 1));
    return new PixelDocument(list, idx, list.length + 1);
  }

  get layers(): readonly Layer[] {
    return this.layerList;
  }

  get activeIndex(): number {
    return this.activeIdx;
  }

  /** レイヤーが 1 枚も無いときは null */
  get activeLayer(): Layer | null {
    return this.layerList[this.activeIdx] ?? null;
  }

  get isEmpty(): boolean {
    return this.layerList.length === 0;
  }

  get canAddLayer(): boolean {
    return this.layerList.length < MAX_LAYERS;
  }

  select(index: number): void {
    if (index >= 0 && index < this.layerList.length) this.activeIdx = index;
  }

  /** アクティブレイヤーの上に追加してアクティブにする */
  addLayer(init?: Partial<LayerInit>): Layer | null {
    if (!this.canAddLayer) return null;
    const id = this.nextId++;
    const layer = Layer.from(id, { ...init, name: init?.name || this.nextDefaultName() });
    this.layerList.splice(this.activeIdx + 1, 0, layer);
    this.activeIdx++;
    return layer;
  }

  /** 「レイヤー N」のうち、使われていない一番小さい番号の名前 */
  nextDefaultName(): string {
    const used = new Set(
      this.layerList.map(l => /^レイヤー\s*(\d+)$/.exec(l.name)?.[1]).filter(Boolean).map(Number)
    );
    let n = 1;
    while (used.has(n)) n++;
    return `レイヤー ${n}`;
  }

  /** アクティブレイヤーを 1 つ下のレイヤーへ結合 */
  mergeActiveDown(): boolean {
    if (this.activeIdx <= 0) return false;
    const top = this.layerList[this.activeIdx];
    const bottom = this.layerList[this.activeIdx - 1];
    const merged = bottom.pixels.clone();
    Compositor.blend(merged, top.pixels, top.opacity / 100);
    bottom.pixels = merged;
    this.layerList.splice(this.activeIdx, 1);
    this.activeIdx--;
    return true;
  }

  /** 最後の 1 枚も削除でき、その場合はレイヤー 0 枚になる */
  removeActive(): boolean {
    if (this.layerList.length === 0) return false;
    this.layerList.splice(this.activeIdx, 1);
    this.activeIdx = this.layerList.length === 0 ? -1 : Math.min(this.activeIdx, this.layerList.length - 1);
    return true;
  }

  /** from 番目のレイヤーを to 番目へ移動（アクティブ状態は移動したレイヤーに追従） */
  moveLayer(from: number, to: number): boolean {
    const n = this.layerList.length;
    if (from === to || from < 0 || from >= n || to < 0 || to >= n) return false;
    const activeId = this.activeLayer?.id;
    const [item] = this.layerList.splice(from, 1);
    this.layerList.splice(to, 0, item);
    this.activeIdx = this.layerList.findIndex(l => l.id === activeId);
    return true;
  }

  rename(index: number, name: string): boolean {
    const layer = this.layerList[index];
    const trimmed = name.trim();
    if (!layer || !trimmed || trimmed === layer.name) return false;
    layer.name = trimmed;
    return true;
  }

  flatten(overlay?: CompositeOverlay | null): PixelBuffer {
    return Compositor.flatten(this.layerList, overlay);
  }

  clone(): PixelDocument {
    return new PixelDocument(this.layerList.map(l => l.clone()), this.activeIdx, this.nextId);
  }
}
