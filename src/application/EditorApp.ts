import { EditorStore } from './EditorStore';
import { Notifier } from './Notifier';
import type { AutosaveRepository, FilePicker, FileSaver, ImageClipboard, ImageRasterizer, ProjectCodec, ProjectFiles } from './ports';
import { ActionDispatcher } from './services/ActionDispatcher';
import { AdjustmentService } from './services/AdjustmentService';
import { CanvasInteraction } from './services/CanvasInteraction';
import { ClipboardService } from './services/ClipboardService';
import { DocumentService } from './services/DocumentService';
import { ImportService } from './services/ImportService';
import { PaletteService } from './services/PaletteService';
import { ProjectService } from './services/ProjectService';
import { SaveService } from './services/SaveService';
import { ShortcutService } from './services/ShortcutService';
import { ViewService } from './services/ViewService';

export interface EditorPorts {
  codec: ProjectCodec;
  saver: FileSaver;
  picker: FilePicker;
  rasterizer: ImageRasterizer;
  autosave: AutosaveRepository;
  files: ProjectFiles;
  imageClipboard: ImageClipboard;
}

/** application 層のファサード。presentation はこのオブジェクトだけを参照する */
export class EditorApp {
  readonly store = new EditorStore();
  readonly notifier = new Notifier();
  readonly clipboard: ClipboardService;
  readonly adjust: AdjustmentService;
  readonly document: DocumentService;
  readonly interaction: CanvasInteraction;
  readonly palette: PaletteService;
  readonly view: ViewService;
  readonly shortcuts: ShortcutService;
  readonly project: ProjectService;
  readonly importer: ImportService;
  readonly save: SaveService;
  readonly actions: ActionDispatcher;

  constructor(ports: EditorPorts) {
    const s = this.store;
    this.clipboard = new ClipboardService(s, this.notifier);
    this.adjust = new AdjustmentService(s, this.clipboard);
    this.document = new DocumentService(s, this.clipboard, this.adjust);
    this.interaction = new CanvasInteraction(s, this.clipboard, this.adjust, this.notifier);
    this.palette = new PaletteService(s, ports.rasterizer, this.notifier);
    this.view = new ViewService(s);
    this.shortcuts = new ShortcutService(s);
    this.project = new ProjectService(
      s, ports.codec, ports.saver, ports.rasterizer, ports.autosave, this.notifier, this.clipboard, this.adjust, ports.files
    );
    this.save = new SaveService(s, this.project, ports.files, ports.rasterizer, ports.imageClipboard, this.notifier);
    this.importer = new ImportService(s, ports.rasterizer, this.palette, this.clipboard, this.adjust, this.notifier);
    this.actions = new ActionDispatcher(
      s, this.document, this.clipboard, this.adjust, this.view, this.project, this.save, this.importer, this.shortcuts, ports.picker
    );
  }

  /** 自動保存の復元と監視を開始。戻り値で監視を停止 */
  start(): () => void {
    this.project.restoreAutosave();
    void this.project.restoreTargets();
    return this.project.startAutosave(() => this.interaction.busy);
  }

  /** ドロップされたファイルを種類に応じて開く */
  async openDroppedFile(file: File): Promise<void> {
    const name = file.name.toLowerCase();
    if (name.endsWith('.d16')) await this.project.open(file);
    else if (file.type.startsWith('image/')) await this.importer.open(file);
    else this.notifier.show('未対応のファイル形式です');
  }
}
