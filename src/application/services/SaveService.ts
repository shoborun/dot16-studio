import { GRID } from '../../domain/constants';
import type { EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';
import type { ImageClipboard, ImageRasterizer, ProjectFiles, SaveKind, SaveResult } from '../ports';
import type { SaveDialogMode } from '../types';
import { ClipboardShapes } from './ClipboardService';
import type { ProjectService } from './ProjectService';

export interface SaveRequest {
  project: boolean;
  image: boolean;
  /** 画像のサイズ（px）。Ctrl+S から開いたときは常に 16 */
  imageSize: number;
}

/** Ctrl+S で上書きする画像は常に等倍 */
const QUICK_IMAGE_SIZE = GRID;

/**
 * 保存（プロジェクト .d16 と画像 .png の両方に対応）とクリップボードへのコピー。
 * 一度保存先を選ぶと、以後の Ctrl+S はその組み合わせのファイルへ上書きする。
 */
export class SaveService {
  dialogMode: SaveDialogMode = 'shortcut';
  /** プロジェクトの保存後、画像の保存先選択にもう一度クリックが必要なとき */
  pendingImageSize: number | null = null;
  busy = false;

  constructor(
    private readonly store: EditorStore,
    private readonly project: ProjectService,
    private readonly files: ProjectFiles,
    private readonly rasterizer: ImageRasterizer,
    private readonly clipboardWriter: ImageClipboard,
    private readonly notifier: Notifier
  ) {}

  get hasTargets(): boolean {
    const t = this.store.saveTargets;
    return !!(t.project || t.image);
  }

  /** Ctrl+S: 保存先があれば上書き、無ければ保存ダイアログ */
  async quickSave(): Promise<void> {
    if (!this.files.canOverwrite || !this.hasTargets) {
      this.openDialog('shortcut');
      return;
    }
    const { project, image } = this.store.saveTargets;
    const saved: string[] = [];
    try {
      if (project) {
        const bytes = await this.project.encode();
        if (!bytes) return;
        await this.files.overwrite(project, bytes);
        saved.push(project.name);
      }
      if (image) {
        await this.files.overwrite(image, await this.png(QUICK_IMAGE_SIZE));
        saved.push(image.name);
      }
      this.project.markSaved();
      this.notifier.show(`上書き保存しました（${saved.join('、')}）`);
    } catch {
      this.notifier.show('上書きできなかったため、保存先を選び直してください');
      this.openDialog('shortcut');
    }
  }

  openDialog(mode: SaveDialogMode): void {
    this.dialogMode = mode;
    this.pendingImageSize = null;
    this.store.openModal('save');
  }

  /** ダイアログの「保存」: チェックしたものの保存先を選んで保存し、以後の上書き先にする */
  async saveWith(req: SaveRequest): Promise<void> {
    if (!req.project && !req.image) return;
    this.store.view = { ...this.store.view, saveProject: req.project, saveImage: req.image };
    this.busy = true;
    this.store.notify();
    try {
      if (req.project) {
        const bytes = await this.project.encode();
        if (!bytes) return;
        const res = await this.files.saveAs('project', bytes, this.project.projectFileName());
        if (!this.apply('project', res)) return;
      } else {
        this.project.setTarget('project', null);
      }
      if (req.image) {
        if (!(await this.saveImage(req.imageSize))) return;
      } else {
        this.project.setTarget('image', null);
      }
      this.finish();
    } catch {
      this.notifier.show('保存に失敗しました');
    } finally {
      this.busy = false;
      this.store.notify();
    }
  }

  /** 画像の保存先選択（ブラウザの制限で 2 回目のクリックが必要になった場合） */
  async savePendingImage(): Promise<void> {
    const size = this.pendingImageSize;
    if (size === null) return;
    try {
      if (await this.saveImage(size)) this.finish();
    } catch {
      this.notifier.show('保存に失敗しました');
    }
  }

  /** 画像全体（x16）をクリップボードへ */
  async copyImage(): Promise<void> {
    this.project.settle();
    await this.writeClipboard(await this.rasterizer.encodePng(this.store.document.flatten(), QUICK_IMAGE_SIZE), '画像');
  }

  /** 選択範囲（または移動中の画像）を等倍の PNG としてクリップボードへ。範囲のすき間は透明 */
  async copySelectionImage(): Promise<void> {
    const s = this.store;
    const f = s.floating;
    const composite = s.document.flatten(f ? { buffer: f.buffer, x: f.x, y: f.y } : null);
    let image;
    if (f) {
      image = ClipboardShapes.maskByShape(composite.crop({ x: f.x, y: f.y, w: f.buffer.width, h: f.buffer.height }), f.shape);
    } else {
      const area = s.selection?.bounds();
      if (!s.selection || !area) return;
      image = ClipboardShapes.maskByShape(composite.crop(area), ClipboardShapes.shapeOf(s.selection, area));
    }
    await this.writeClipboard(await this.rasterizer.encodePngNative(image), '選択範囲');
  }

  private async writeClipboard(png: Blob, label: string): Promise<void> {
    try {
      await this.clipboardWriter.writePng(png);
      this.notifier.show(`${label}をクリップボードにコピーしました`);
    } catch {
      this.notifier.show('クリップボードにコピーできませんでした');
    }
  }

  private async saveImage(size: number): Promise<boolean> {
    this.project.settle();
    const res = await this.files.saveAs('image', await this.png(size), this.project.imageFileName(size));
    if (res.kind === 'needsGesture') {
      this.pendingImageSize = size;
      this.store.notify();
      return false;
    }
    return this.apply('image', res);
  }

  /** 保存結果を反映。続行してよければ true */
  private apply(kind: SaveKind, res: SaveResult): boolean {
    if (res.kind === 'cancelled' || res.kind === 'needsGesture') return false;
    this.project.setTarget(kind, res.kind === 'saved' ? res.ref : null);
    return true;
  }

  private finish(): void {
    this.pendingImageSize = null;
    this.project.markSaved();
    if (this.store.modal === 'save') this.store.closeModal();
    const t = this.store.saveTargets;
    const names = [t.project?.name, t.image?.name].filter(Boolean);
    this.notifier.show(names.length > 0 ? `保存しました（${names.join('、')}）` : 'ダウンロードしました');
  }

  private async png(size: number): Promise<Uint8Array> {
    const blob = await this.rasterizer.encodePng(this.store.document.flatten(), size);
    return new Uint8Array(await blob.arrayBuffer());
  }
}
