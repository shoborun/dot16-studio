import { MAX_PEN_SIZE, type EditorStore } from '../EditorStore';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEPS, type PreviewBackground, type ToolId, type ViewSettings } from '../types';

/** 表示設定・ツール選択・ミラーなど、ドキュメント以外の UI 状態 */
export class ViewService {
  constructor(private readonly store: EditorStore) {}

  setTool(tool: ToolId): void {
    this.store.setTool(tool);
    this.store.notify();
  }

  toggle(key: 'showGrid' | 'showGuide' | 'previewTile' | 'previewValue' | 'rampOpen' | 'recentOpen'): void {
    this.patch({ [key]: !this.store.view[key] } as Partial<ViewSettings>);
  }

  setPenSize(size: number): void {
    const n = Math.max(1, Math.min(MAX_PEN_SIZE, Math.round(size)));
    if (n === this.store.penSize) return;
    this.store.penSize = n;
    this.store.notify();
  }

  // ---------- 表示倍率・移動 ----------
  /**
   * 倍率を変更。anchor（キャンバス表示領域の中心からの px）の位置にある絵が動かないよう移動量も補正する
   */
  zoomTo(zoom: number, anchor: { x: number; y: number } = { x: 0, y: 0 }): void {
    const v = this.store.viewport;
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
    if (z === v.zoom) return;
    const k = z / v.zoom;
    this.store.viewport = {
      zoom: z,
      panX: anchor.x - (anchor.x - v.panX) * k,
      panY: anchor.y - (anchor.y - v.panY) * k
    };
    this.store.notify();
  }

  zoomStep(direction: 1 | -1, anchor?: { x: number; y: number }): void {
    const z = this.store.viewport.zoom;
    const next = direction > 0
      ? ZOOM_STEPS.find(s => s > z + 0.001) ?? MAX_ZOOM
      : [...ZOOM_STEPS].reverse().find(s => s < z - 0.001) ?? MIN_ZOOM;
    this.zoomTo(next, anchor);
  }

  panBy(dx: number, dy: number): void {
    const v = this.store.viewport;
    this.store.viewport = { ...v, panX: v.panX + dx, panY: v.panY + dy };
    this.store.notify();
  }

  fitView(): void {
    this.store.viewport = { zoom: 1, panX: 0, panY: 0 };
    this.store.notify();
  }

  setPreviewBackground(bg: PreviewBackground): void {
    this.patch({ previewBg: bg });
  }

  setAccentStrength(value: number): void {
    this.patch({ accentStrength: Math.max(0, Math.min(100, Math.round(value))) });
  }

  toggleMirror(axis: 'horizontal' | 'vertical'): void {
    this.store.symmetry = { ...this.store.symmetry, [axis]: !this.store.symmetry[axis] };
    this.store.notify();
  }

  setAltDown(down: boolean): void {
    if (this.store.altDown === down) return;
    this.store.altDown = down;
    this.store.notify();
  }

  private patch(p: Partial<ViewSettings>): void {
    this.store.view = { ...this.store.view, ...p };
    this.store.notify();
  }
}
