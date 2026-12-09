import type { ActionId } from '../actions';
import type { EditorStore } from '../EditorStore';
import type { FilePicker } from '../ports';
import { isToolId } from '../types';
import type { AdjustmentService } from './AdjustmentService';
import type { ClipboardService } from './ClipboardService';
import type { DocumentService } from './DocumentService';
import type { ImportService } from './ImportService';
import type { ProjectService } from './ProjectService';
import type { SaveService } from './SaveService';
import type { ShortcutService } from './ShortcutService';
import type { ViewService } from './ViewService';

/** メニューとショートカットから呼ばれる「アクション ID → ユースケース」の振り分け */
export class ActionDispatcher {
  constructor(
    private readonly store: EditorStore,
    private readonly doc: DocumentService,
    private readonly clipboard: ClipboardService,
    private readonly adjust: AdjustmentService,
    private readonly view: ViewService,
    private readonly project: ProjectService,
    private readonly save: SaveService,
    private readonly importer: ImportService,
    private readonly shortcuts: ShortcutService,
    private readonly picker: FilePicker
  ) {}

  run(id: ActionId): void {
    if (isToolId(id)) {
      this.view.setTool(id);
      return;
    }
    switch (id) {
      case 'new': this.project.requestNew(); break;
      case 'openImage': void this.pickAndImport(); break;
      case 'openProject': void this.project.openWithPicker(); break;
      case 'saveProject': void this.save.quickSave(); break;
      case 'saveProjectAs': this.save.openDialog('menu'); break;
      case 'copyImage': void this.save.copyImage(); break;
      case 'exportPng': this.store.openModal('export'); break;
      case 'resetAll': this.project.requestReset(); break;
      case 'undo': this.doc.undo(); break;
      case 'redo': this.doc.redo(); break;
      case 'copy': this.clipboard.copy(false); break;
      case 'cut': this.clipboard.copy(true); break;
      case 'paste': this.clipboard.paste(); break;
      case 'deselect': this.clipboard.deselect(); break;
      case 'selectAll': this.clipboard.selectAll(); break;
      case 'deleteSelection': this.clipboard.deleteSelection(); break;
      case 'clearLayer': this.doc.clearActiveLayer(); break;
      case 'openHsl': this.adjust.open('hsl'); break;
      case 'openAA': this.adjust.open('aa'); break;
      case 'openGradient': this.adjust.open('gradient'); break;
      case 'shiftLeft': this.doc.shift(-1, 0); break;
      case 'shiftRight': this.doc.shift(1, 0); break;
      case 'shiftUp': this.doc.shift(0, -1); break;
      case 'shiftDown': this.doc.shift(0, 1); break;
      case 'grayscale': this.doc.grayscale(); break;
      case 'invert': this.doc.invert(); break;
      case 'flipH': this.doc.flip(true); break;
      case 'flipV': this.doc.flip(false); break;
      case 'toggleGrid': this.view.toggle('showGrid'); break;
      case 'toggleGuide': this.view.toggle('showGuide'); break;
      case 'togglePreviewValue': this.view.toggle('previewValue'); break;
      case 'zoomIn': this.view.zoomStep(1); break;
      case 'zoomOut': this.view.zoomStep(-1); break;
      case 'zoomFit': this.view.fitView(); break;
      case 'penSizeUp': this.view.setPenSize(this.store.penSize + 1); break;
      case 'penSizeDown': this.view.setPenSize(this.store.penSize - 1); break;
      case 'toggleMirrorH': this.view.toggleMirror('horizontal'); break;
      case 'toggleMirrorV': this.view.toggleMirror('vertical'); break;
      case 'openShortcuts':
        this.shortcuts.stopCapture();
        this.store.openModal('shortcuts');
        break;
    }
  }

  isChecked(id: ActionId): boolean | undefined {
    const v = this.store.view;
    if (isToolId(id)) return this.store.tool === id;
    switch (id) {
      case 'toggleGrid': return v.showGrid;
      case 'toggleGuide': return v.showGuide;
      case 'togglePreviewValue': return v.previewValue;
      case 'toggleMirrorH': return this.store.symmetry.horizontal;
      case 'toggleMirrorV': return this.store.symmetry.vertical;
      default: return undefined;
    }
  }

  isEnabled(id: ActionId): boolean {
    switch (id) {
      case 'undo': return this.store.history.canUndo;
      case 'redo': return this.store.history.canRedo;
      case 'paste': return this.store.clipboard !== null;
      default: return true;
    }
  }

  private async pickAndImport(): Promise<void> {
    const file = await this.picker.pick('image/*');
    if (file) await this.importer.open(file);
  }
}
