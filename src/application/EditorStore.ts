import { MAX_HISTORY, RECENT_COLORS_MAX } from '../domain/constants';

export const MAX_PEN_SIZE = 8;
import { Color } from '../domain/color/Color';
import { PixelDocument } from '../domain/document/PixelDocument';
import type { Symmetry } from '../domain/drawing/ShapeGeometry';
import { ALL_PIXELS, type PixelMask, type Point } from '../domain/geometry/Geometry';
import type { Selection } from '../domain/geometry/Selection';
import { Palette } from '../domain/palette/Palette';
import type { PixelBuffer } from '../domain/pixel/PixelBuffer';
import { History } from './History';
import type { ProjectFileRef } from './ports';
import { Observable } from './Observable';
import {
  DEFAULT_VIEW, TOOL_LABELS,
  type AdjustPanelKind, type ConfirmRequest, type FloatingPaste, type ModalKind, type ToolId, type ViewSettings, type Viewport
} from './types';

export const DEFAULT_COLOR = '#2b2b2b';
export const DEFAULT_PROJECT_NAME = '無題';

/**
 * エディタ全体の状態を保持するストア。
 * 状態の変更は各サービス（ユースケース）経由で行い、最後に notify() で UI に通知する。
 */
export class EditorStore extends Observable {
  document: PixelDocument = PixelDocument.empty();
  projectName = DEFAULT_PROJECT_NAME;
  /** Ctrl+S の上書き先（未設定なら null） */
  saveTargets: { project: ProjectFileRef | null; image: ProjectFileRef | null } = { project: null, image: null };
  /** 最後に保存してから変更があるか */
  dirty = false;
  readonly history = new History<PixelDocument>(MAX_HISTORY, d => d.clone());

  tool: ToolId = 'pen';
  color = DEFAULT_COLOR;
  /** ペンの太さ（正方形、1〜8px） */
  penSize = 1;
  symmetry: Symmetry = { horizontal: false, vertical: false };
  view: ViewSettings = { ...DEFAULT_VIEW };
  viewport: Viewport = { zoom: 1, panX: 0, panY: 0 };
  palette: Palette = Palette.preset('pico8');
  recentColors: string[] = [];
  shortcuts: Record<string, string> = {};

  /** 選択範囲（ピクセル単位。複数の範囲を含められる）。null は選択なし */
  selection: Selection | null = null;
  floating: FloatingPaste | null = null;
  /** コピーした画像と、その形（複数範囲のすき間は形の外） */
  clipboard: { buffer: PixelBuffer; shape: PixelBuffer } | null = null;
  shapePreview: Point[] | null = null;

  cursor: Point | null = null;
  statusExtra = '';
  altDown = false;

  modal: ModalKind | null = null;
  confirmRequest: ConfirmRequest | null = null;
  adjustPanel: AdjustPanelKind | null = null;

  constructor() {
    super();
    this.history.reset(this.document);
  }

  get selectionMask(): PixelMask {
    return this.selection ? this.selection.toMask() : ALL_PIXELS;
  }

  get toolLabel(): string {
    return TOOL_LABELS[this.tool];
  }

  /** ドキュメントの変更を履歴に記録して通知 */
  commit(): void {
    this.history.push(this.document);
    this.dirty = true;
    this.notify();
  }

  markDirty(): void {
    this.dirty = true;
  }

  /** ドキュメントを丸ごと差し替えて履歴をリセット */
  replaceDocument(doc: PixelDocument, recordHistory: boolean): void {
    this.document = doc;
    this.selection = null;
    this.floating = null;
    this.shapePreview = null;
    if (recordHistory) {
      this.history.push(doc);
      this.dirty = true;
    } else {
      this.history.reset(doc);
    }
  }

  setColor(hex: string): boolean {
    const n = Color.normalizeHex(hex);
    if (!n) return false;
    this.color = n;
    return true;
  }

  /** 実際に描画で使った色: 使用色の履歴に積み、パレットに無ければ追加（カスタムに切替） */
  useColor(hex: string): void {
    this.rememberColor(hex);
    if (!this.palette.includes(hex)) {
      this.palette = this.palette.add(hex);
      this.dirty = true;
    }
  }

  rememberColor(hex: string): void {
    const c = hex.toLowerCase();
    this.recentColors = [c, ...this.recentColors.filter(x => x !== c)].slice(0, RECENT_COLORS_MAX);
  }

  setTool(tool: ToolId): void {
    this.tool = tool;
    this.statusExtra = '';
  }

  openModal(kind: ModalKind): void {
    this.modal = kind;
    this.notify();
  }

  closeModal(): void {
    this.modal = null;
    this.confirmRequest = null;
    this.notify();
  }

  requestConfirm(req: ConfirmRequest): void {
    this.confirmRequest = req;
    this.modal = 'confirm';
    this.notify();
  }
}
