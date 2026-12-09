import { ColorReduction } from '../../domain/adjust/ColorReduction';
import { Palette, type PresetKey } from '../../domain/palette/Palette';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';
import type { ImageRasterizer } from '../ports';

export class PaletteService {
  constructor(
    private readonly store: EditorStore,
    private readonly rasterizer: ImageRasterizer,
    private readonly notifier: Notifier
  ) {}

  selectPreset(key: string): void {
    if (!Palette.isPresetKey(key)) return;
    this.store.palette = Palette.preset(key as PresetKey);
    this.store.markDirty();
    this.store.notify();
  }

  addCurrentColor(): void {
    this.update(this.store.palette.add(this.store.color));
  }

  removeCurrentColor(): void {
    this.update(this.store.palette.remove(this.store.color));
  }

  move(from: number, to: number): void {
    this.update(this.store.palette.move(from, to));
  }

  replace(colors: readonly string[]): void {
    if (colors.length > 0) this.update(Palette.custom(colors));
  }

  append(colors: readonly string[]): void {
    if (colors.length > 0) this.update(this.store.palette.addAll(colors));
  }

  selectColor(hex: string): void {
    if (this.store.setColor(hex)) this.store.notify();
  }

  async extractFromImage(file: Blob): Promise<void> {
    try {
      const img = await this.rasterizer.load(file);
      const sample = this.rasterizer.sample(img, 64);
      img.dispose();
      const colors = ColorReduction.extractPalette(sample);
      if (colors.length === 0) {
        this.notifier.show('有効な色が抽出できませんでした');
        return;
      }
      this.store.palette = Palette.custom(colors);
      this.store.markDirty();
      this.store.setColor(colors[0]);
      this.store.notify();
      this.notifier.show(`${colors.length}色のパレットを読み込みました`);
    } catch {
      this.notifier.show('画像を読み込めませんでした');
    }
  }

  private update(next: Palette): void {
    if (next === this.store.palette) return;
    this.store.palette = next;
    this.store.markDirty();
    this.store.notify();
  }
}
