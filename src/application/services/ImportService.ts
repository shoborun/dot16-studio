import { GRID } from '../../domain/constants';
import { ColorReduction } from '../../domain/adjust/ColorReduction';
import { PixelDocument } from '../../domain/document/PixelDocument';
import { PixelBuffer } from '../../domain/pixel/PixelBuffer';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';
import { Observable } from '../Observable';
import type { FitMode, ImageRasterizer, InterpolationMode, LoadedImage } from '../ports';
import type { AdjustmentService } from './AdjustmentService';
import type { ClipboardService } from './ClipboardService';
import type { PaletteService } from './PaletteService';

export type ImportDestination = 'new' | 'layer' | 'overwrite';
export type PaletteLink = 'none' | 'replace' | 'append';

export interface ImportOptions {
  destination: ImportDestination;
  fit: FitMode;
  interpolation: InterpolationMode;
  binarize: boolean;
  threshold: number;
  colorCount: 0 | 4 | 8 | 16 | 32;
  paletteLink: PaletteLink;
}

/** 画像を 16×16 に変換して取り込むセッション */
export class ImportService extends Observable {
  image: LoadedImage | null = null;
  name = '';
  options: ImportOptions = {
    destination: 'new', fit: 'contain', interpolation: 'nearest',
    binarize: false, threshold: 128, colorCount: 0, paletteLink: 'none'
  };
  result = new PixelBuffer();
  resultColors: string[] = [];

  constructor(
    private readonly store: EditorStore,
    private readonly rasterizer: ImageRasterizer,
    private readonly palette: PaletteService,
    private readonly clipboard: ClipboardService,
    private readonly adjust: AdjustmentService,
    private readonly notifier: Notifier
  ) {
    super();
  }

  get canAddLayer(): boolean {
    return this.store.document.canAddLayer;
  }

  async open(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      this.notifier.show('画像ファイルを選択してください');
      return;
    }
    let img: LoadedImage;
    try {
      img = await this.rasterizer.load(file);
    } catch {
      this.notifier.show('画像を読み込めませんでした');
      return;
    }
    this.image?.dispose();
    this.image = img;
    this.name = file.name.replace(/\.[^.]+$/, '').slice(0, 24) || '画像';
    const small = img.width <= 64 && img.height <= 64;
    this.options = {
      ...this.options,
      destination: this.options.destination === 'layer' && !this.canAddLayer ? 'new' : this.options.destination,
      fit: 'contain',
      interpolation: small ? 'nearest' : 'bilinear',
      binarize: false,
      threshold: 128,
      colorCount: 0,
      paletteLink: 'none'
    };
    this.recompute();
    this.store.openModal('import');
  }

  setOptions(patch: Partial<ImportOptions>): void {
    this.options = { ...this.options, ...patch };
    this.recompute();
  }

  apply(): void {
    const s = this.store;
    if (!this.image) return;
    this.adjust.cancelIfOpen();
    this.clipboard.commitFloating(false);
    const pixels = this.result.clone();
    const { destination, paletteLink } = this.options;

    if (destination === 'new') {
      // 1 枚のレイヤーで作り直す（履歴には積むので元に戻せる）
      s.replaceDocument(PixelDocument.fromLayers([{ name: this.name, pixels }]), true);
      s.projectName = this.name;
    } else if ((destination === 'layer' || s.document.isEmpty) && s.document.canAddLayer) {
      s.document.addLayer({ name: this.name, pixels });
      s.selection = null;
      s.commit();
    } else if (s.document.activeLayer) {
      s.document.activeLayer.pixels = pixels;
      s.selection = null;
      s.commit();
    }

    if (paletteLink === 'replace') this.palette.replace(this.resultColors);
    else if (paletteLink === 'append') this.palette.append(this.resultColors);

    this.close();
    this.notifier.show('画像を読み込みました');
  }

  close(): void {
    this.image?.dispose();
    this.image = null;
    if (this.store.modal === 'import') this.store.closeModal();
    this.notify();
  }

  private recompute(): void {
    if (!this.image) return;
    const o = this.options;
    let buf = this.rasterizer.rasterize(this.image, GRID, o.fit, o.interpolation);
    if (o.binarize) buf = ColorReduction.binarizeAlpha(buf, o.threshold);
    if (o.colorCount > 0) buf = ColorReduction.quantize(buf, o.colorCount);
    this.result = buf;
    this.resultColors = ColorReduction.uniqueColors(buf);
    this.notify();
  }
}
