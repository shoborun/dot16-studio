import type { PixelBuffer } from '../domain/pixel/PixelBuffer';

export type ToolId = 'move' | 'pen' | 'eraser' | 'bucket' | 'eyedropper' | 'line';

export const TOOL_LABELS: Record<ToolId, string> = {
  move: 'マウス',
  pen: 'ペン',
  eraser: '消しゴム',
  bucket: 'バケツ',
  eyedropper: 'スポイト',
  line: '直線'
};

export const TOOL_IDS = Object.keys(TOOL_LABELS) as ToolId[];

export const isToolId = (v: unknown): v is ToolId => typeof v === 'string' && v in TOOL_LABELS;

export type PreviewBackground = 'checker' | 'white' | 'black';

export interface ViewSettings {
  showGrid: boolean;
  showGuide: boolean;
  previewBg: PreviewBackground;
  previewTile: boolean;
  /** プレビューを明度だけ（白黒）で表示 */
  previewValue: boolean;
  /** カラー欄の折りたたみ（開いていれば true） */
  rampOpen: boolean;
  /** 保存ダイアログで前回チェックした内容 */
  saveProject: boolean;
  saveImage: boolean;
  recentOpen: boolean;
  /** アクセント色の濃さ 0(淡い) - 100(濃い) */
  accentStrength: number;
}

export const DEFAULT_VIEW: ViewSettings = {
  showGrid: true,
  showGuide: false,
  previewBg: 'checker',
  previewTile: false,
  previewValue: false,
  rampOpen: false,
  saveProject: true,
  saveImage: false,
  recentOpen: true,
  accentStrength: 50
};

/** 表示倍率（ウィンドウに合わせた大きさ = 1）と、中央からのずらし量(px) */
export interface Viewport {
  zoom: number;
  panX: number;
  panY: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 8;
export const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 1, 1.5, 2, 3, 4, 6, 8];

export interface FloatingPaste {
  x: number;
  y: number;
  buffer: PixelBuffer;
  /** 選ばれている形（buffer と同じ大きさ。alpha > 0 が範囲内）。複数範囲の輪郭表示と確定後の選択に使う */
  shape: PixelBuffer;
  /** 選択範囲から持ち上げた場合の元の位置（取り消し時に戻す） */
  origin: { x: number; y: number } | null;
}

export type ModalKind = 'import' | 'export' | 'shortcuts' | 'confirm' | 'save';
/** 保存ダイアログの開き方: shortcut は Ctrl+S（画像は常に x16）、menu はサイズを選べる */
export type SaveDialogMode = 'shortcut' | 'menu';
export type AdjustPanelKind = 'hsl' | 'aa' | 'gradient';

export interface ConfirmRequest {
  title: string;
  message: string;
  okLabel: string;
  onConfirm: () => void;
}
