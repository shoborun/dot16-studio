import { PIXELS_LEN, RECENT_COLORS_MAX } from '../domain/constants';
import { Color } from '../domain/color/Color';
import { PixelDocument } from '../domain/document/PixelDocument';
import { Palette } from '../domain/palette/Palette';
import { PixelBuffer } from '../domain/pixel/PixelBuffer';
import { DEFAULT_PROJECT_NAME, type EditorStore } from './EditorStore';
import type { ProjectSnapshot } from './ports';

/** ドメインオブジェクト ⇔ 保存用スナップショット の変換 */
export class ProjectMapper {
  static toSnapshot(store: EditorStore): ProjectSnapshot {
    const doc = store.document;
    return {
      name: store.projectName,
      activeLayer: doc.activeIndex,
      layers: doc.layers.map(l => ({
        name: l.name,
        visible: l.visible,
        opacity: l.opacity,
        pixels: new Uint8ClampedArray(l.pixels.data)
      })),
      palette: { key: store.palette.key, colors: [...store.palette.colors] },
      recentColors: [...store.recentColors]
    };
  }

  /** スナップショットを検証しながらストアへ反映 */
  static applySnapshot(store: EditorStore, snap: ProjectSnapshot, recordHistory: boolean): void {
    const inits = snap.layers
      .filter(l => l && l.pixels && l.pixels.length === PIXELS_LEN)
      .map((l, i) => ({
        name: typeof l.name === 'string' && l.name.trim() ? l.name : `レイヤー ${i + 1}`,
        visible: l.visible !== false,
        opacity: typeof l.opacity === 'number' ? l.opacity : 100,
        pixels: new PixelBuffer(undefined, undefined, new Uint8ClampedArray(l.pixels))
      }));
    store.replaceDocument(PixelDocument.fromLayers(inits, snap.activeLayer ?? 0), recordHistory);

    store.projectName = typeof snap.name === 'string' && snap.name.trim() ? snap.name.trim().slice(0, 60) : DEFAULT_PROJECT_NAME;
    if (snap.palette && Array.isArray(snap.palette.colors) && snap.palette.colors.length > 0) {
      store.palette = Palette.restore(String(snap.palette.key ?? ''), snap.palette.colors);
    }
    if (Array.isArray(snap.recentColors)) {
      store.recentColors = snap.recentColors.filter(c => Color.isHex(c)).map(c => c.toLowerCase()).slice(0, RECENT_COLORS_MAX);
    }
  }
}
