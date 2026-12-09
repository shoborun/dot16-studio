import { PixelDocument } from '../../domain/document/PixelDocument';
import type { Symmetry } from '../../domain/drawing/ShapeGeometry';
import { Palette } from '../../domain/palette/Palette';
import { DEFAULT_SHORTCUTS } from '../actions';
import { DEFAULT_COLOR, DEFAULT_PROJECT_NAME, type EditorStore } from '../EditorStore';
import type { Notifier } from '../Notifier';
import type { AutosaveRepository, FileSaver, ImageRasterizer, ProjectCodec, ProjectFileRef, ProjectFiles, SaveKind } from '../ports';
import { ProjectMapper } from '../ProjectMapper';
import { DEFAULT_VIEW, isToolId, type ViewSettings } from '../types';
import type { AdjustmentService } from './AdjustmentService';
import type { ClipboardService } from './ClipboardService';

/** 新規作成・保存・読み込み・書き出し・自動保存 */
export class ProjectService {
  private autosaveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly store: EditorStore,
    private readonly codec: ProjectCodec,
    private readonly saver: FileSaver,
    private readonly rasterizer: ImageRasterizer,
    private readonly repository: AutosaveRepository,
    private readonly notifier: Notifier,
    private readonly clipboard: ClipboardService,
    private readonly adjust: AdjustmentService,
    private readonly files: ProjectFiles
  ) {}

  /** Ctrl+S の上書き先を設定（再起動後も覚えておく） */
  setTarget(kind: SaveKind, ref: ProjectFileRef | null): void {
    this.store.saveTargets = { ...this.store.saveTargets, [kind]: ref };
    void this.files.remember(kind, ref);
  }

  private clearTargets(): void {
    this.setTarget('project', null);
    this.setTarget('image', null);
  }

  settle(): void {
    this.adjust.applyIfOpen();
    this.clipboard.commitFloating();
  }

  setProjectName(name: string): void {
    const n = name.trim().slice(0, 60) || DEFAULT_PROJECT_NAME;
    if (n === this.store.projectName) return;
    this.store.projectName = n;
    this.store.markDirty();
    this.store.notify();
  }

  /** name を省略すると現在のプロジェクト名から作る（ダイアログの入力途中のプレビューにも使う） */
  projectFileName(name?: string): string {
    return `${this.fileBase(name)}.${this.codec.extension}`;
  }

  /** x16 はそのままテクスチャとして使えるようプロジェクト名だけ、それ以外は _x64 のようにサイズを付ける */
  imageFileName(size: number, name?: string): string {
    const base = this.fileBase(name);
    return size === 16 ? `${base}.png` : `${base}_x${size}.png`;
  }

  get fileBaseName(): string {
    return this.fileBase();
  }

  /** ファイル名に使えない文字を除いたプロジェクト名 */
  private fileBase(name = this.store.projectName): string {
    const cleaned = (name.trim() || DEFAULT_PROJECT_NAME).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
    return cleaned || 'dot16';
  }

  requestNew(): void {
    this.store.requestConfirm({
      title: '新規作成',
      message: '現在のキャンバスをクリアして新規作成しますか？（元に戻すで復元できます）',
      okLabel: '新規作成',
      onConfirm: () => this.createNew()
    });
  }

  createNew(): void {
    this.adjust.cancelIfOpen();
    this.store.replaceDocument(PixelDocument.empty(), true);
    this.store.projectName = DEFAULT_PROJECT_NAME;
    this.store.dirty = false;
    this.clearTargets();
    this.store.notify();
  }

  /** ファイル選択ダイアログからプロジェクトを開く（上書き保存の対象になる） */
  async openWithPicker(): Promise<void> {
    try {
      const opened = await this.files.open();
      if (!opened) return;
      await this.load(opened.bytes, opened.name, opened.ref);
    } catch {
      this.notifier.show('プロジェクトの読み込みに失敗しました');
    }
  }

  /** ドロップなどで渡されたファイルを開く（上書き保存の対象にはしない） */
  async open(file: File): Promise<void> {
    try {
      await this.load(new Uint8Array(await file.arrayBuffer()), file.name, null);
    } catch {
      this.notifier.show('プロジェクトの読み込みに失敗しました');
    }
  }

  private async load(bytes: Uint8Array, fileName: string, ref: ProjectFileRef | null): Promise<void> {
    this.adjust.cancelIfOpen();
    const snap = await this.codec.decode(bytes);
    if (!snap.name) snap.name = fileName.replace(/\.[^.]+$/, '');
    ProjectMapper.applySnapshot(this.store, snap, true);
    this.setTarget('project', ref);
    this.setTarget('image', null);
    this.store.dirty = false;
    this.store.notify();
    this.notifier.show(ref ? `開きました（${ref.name}）` : 'プロジェクトを読み込みました');
  }

  /** 現在の状態を .d16 のバイト列にする */
  async encode(): Promise<Uint8Array | null> {
    this.settle();
    try {
      return await this.codec.encode(ProjectMapper.toSnapshot(this.store));
    } catch {
      this.notifier.show('保存データの作成に失敗しました');
      return null;
    }
  }

  markSaved(): void {
    this.store.dirty = false;
    this.store.notify();
  }

  async exportPng(size: number): Promise<void> {
    this.settle();
    try {
      const blob = await this.rasterizer.encodePng(this.store.document.flatten(), size);
      this.saver.save(blob, this.imageFileName(size));
      this.notifier.show(`透過PNG（x${size}）を書き出しました`);
    } catch {
      this.notifier.show('PNGの書き出しに失敗しました');
    }
  }

  requestReset(): void {
    this.store.requestConfirm({
      title: '全データ・設定をリセット',
      message: '保存されている絵・パレット・設定をすべて初期化します。この操作は元に戻せません。',
      okLabel: 'リセット',
      onConfirm: () => this.resetAll()
    });
  }

  resetAll(): void {
    const s = this.store;
    this.adjust.cancelIfOpen();
    this.repository.clear();
    s.replaceDocument(PixelDocument.empty(), false);
    s.projectName = DEFAULT_PROJECT_NAME;
    s.dirty = false;
    this.clearTargets();
    s.tool = 'pen';
    s.color = DEFAULT_COLOR;
    s.penSize = 1;
    s.symmetry = { horizontal: false, vertical: false };
    s.view = { ...DEFAULT_VIEW };
    s.viewport = { zoom: 1, panX: 0, panY: 0 };
    s.palette = Palette.preset('pico8');
    s.recentColors = [];
    s.shortcuts = { ...DEFAULT_SHORTCUTS };
    s.clipboard = null;
    s.notify();
    this.notifier.show('リセットしました');
  }

  // ---------- 自動保存 ----------
  restoreAutosave(): boolean {
    const data = this.repository.load();
    if (!data) return false;
    const s = this.store;
    try {
      ProjectMapper.applySnapshot(s, data.project, false);
    } catch {
      return false;
    }
    s.dirty = !!data.dirty;
    if (isToolId(data.tool)) s.tool = data.tool;
    s.setColor(data.color);
    if (typeof data.penSize === 'number') s.penSize = Math.max(1, Math.min(8, Math.round(data.penSize)));
    s.symmetry = sanitizeSymmetry(data.symmetry);
    s.view = sanitizeView(data.view);
    if (data.shortcuts && typeof data.shortcuts === 'object') {
      s.shortcuts = Object.fromEntries(
        Object.entries(data.shortcuts).filter(([, v]) => typeof v === 'string')
      );
    }
    s.notify();
    return true;
  }

  /** 前回の保存先を復元（非同期） */
  async restoreTargets(): Promise<void> {
    const [project, image] = await Promise.all([this.files.restore('project'), this.files.restore('image')]);
    if (project || image) {
      this.store.saveTargets = { project, image };
      this.store.notify();
    }
  }

  /** ストアの変更を監視して一定時間後に保存 */
  startAutosave(isBusy: () => boolean): () => void {
    return this.store.subscribe(() => {
      if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
      this.autosaveTimer = setTimeout(() => {
        this.autosaveTimer = null;
        if (this.store.adjustPanel || isBusy()) return;
        this.saveNow();
      }, 400);
    });
  }

  /** 保存待ちの変更があれば即座に保存（ページを閉じる直前など） */
  flushAutosave(): void {
    if (!this.autosaveTimer) return;
    clearTimeout(this.autosaveTimer);
    this.autosaveTimer = null;
    this.saveNow();
  }

  saveNow(): void {
    const s = this.store;
    this.repository.save({
      project: ProjectMapper.toSnapshot(s),
      tool: s.tool,
      color: s.color,
      penSize: s.penSize,
      symmetry: s.symmetry,
      view: s.view,
      shortcuts: s.shortcuts,
      dirty: s.dirty
    });
  }
}

function sanitizeSymmetry(v: unknown): Symmetry {
  const o = (v ?? {}) as Partial<Symmetry>;
  return { horizontal: !!o.horizontal, vertical: !!o.vertical };
}

function sanitizeView(v: unknown): ViewSettings {
  const o = (v ?? {}) as Partial<ViewSettings>;
  return {
    showGrid: o.showGrid !== false,
    showGuide: !!o.showGuide,
    previewBg: o.previewBg === 'white' || o.previewBg === 'black' ? o.previewBg : 'checker',
    previewTile: !!o.previewTile,
    previewValue: !!o.previewValue,
    saveProject: o.saveProject !== false,
    saveImage: !!o.saveImage,
    rampOpen: !!o.rampOpen,
    recentOpen: o.recentOpen !== false,
    accentStrength: typeof o.accentStrength === 'number'
      ? Math.max(0, Math.min(100, o.accentStrength))
      : DEFAULT_VIEW.accentStrength
  };
}
