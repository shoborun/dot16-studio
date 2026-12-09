import type { ToolId } from './types';

export type CommandId =
  | 'new' | 'openImage' | 'openProject' | 'saveProject' | 'saveProjectAs' | 'exportPng' | 'copyImage' | 'resetAll'
  | 'undo' | 'redo' | 'copy' | 'cut' | 'paste' | 'deselect' | 'selectAll' | 'deleteSelection' | 'clearLayer'
  | 'openHsl' | 'openAA' | 'openGradient' | 'grayscale' | 'invert' | 'flipH' | 'flipV'
  | 'shiftLeft' | 'shiftRight' | 'shiftUp' | 'shiftDown'
  | 'toggleGrid' | 'toggleGuide' | 'togglePreviewValue' | 'toggleMirrorH' | 'toggleMirrorV'
  | 'penSizeUp' | 'penSizeDown' | 'zoomIn' | 'zoomOut' | 'zoomFit'
  | 'openShortcuts';

export type ActionId = CommandId | ToolId;

export interface ActionDef {
  id: ActionId;
  label: string;
}

/** ショートカットを割り当て可能なアクション一覧（設定画面の表示順） */
export const ACTION_DEFS: ActionDef[] = [
  { id: 'undo', label: '元に戻す' },
  { id: 'redo', label: 'やり直し' },
  { id: 'move', label: 'ツール: マウス（選択・移動）' },
  { id: 'pen', label: 'ツール: ペン' },
  { id: 'eraser', label: 'ツール: 消しゴム' },
  { id: 'bucket', label: 'ツール: バケツ' },
  { id: 'eyedropper', label: 'ツール: スポイト' },
  { id: 'line', label: 'ツール: 直線' },
  { id: 'penSizeDown', label: 'ペンを細く' },
  { id: 'penSizeUp', label: 'ペンを太く' },
  { id: 'toggleMirrorH', label: '左右ミラー切替' },
  { id: 'toggleMirrorV', label: '上下ミラー切替' },
  { id: 'copy', label: 'コピー' },
  { id: 'cut', label: '切り取り' },
  { id: 'paste', label: '貼り付け' },
  { id: 'selectAll', label: 'すべて選択' },
  { id: 'deselect', label: '選択解除' },
  { id: 'deleteSelection', label: '選択範囲を消去' },
  { id: 'clearLayer', label: 'アクティブレイヤーをクリア' },
  { id: 'shiftLeft', label: 'レイヤーを左へ1px移動' },
  { id: 'shiftRight', label: 'レイヤーを右へ1px移動' },
  { id: 'shiftUp', label: 'レイヤーを上へ1px移動' },
  { id: 'shiftDown', label: 'レイヤーを下へ1px移動' },
  { id: 'flipH', label: 'レイヤーを左右反転' },
  { id: 'flipV', label: 'レイヤーを上下反転' },
  { id: 'openHsl', label: '色相・彩度・明度' },
  { id: 'openAA', label: 'オートアンチエイリアシング' },
  { id: 'openGradient', label: 'グラデーション色彩変更' },
  { id: 'grayscale', label: 'グレースケール化' },
  { id: 'invert', label: '階調反転' },
  { id: 'zoomIn', label: '拡大' },
  { id: 'zoomOut', label: '縮小' },
  { id: 'zoomFit', label: 'ウィンドウに合わせる' },
  { id: 'toggleGrid', label: 'ピクセルグリッド切替' },
  { id: 'toggleGuide', label: '中央 8×8 ガイド切替' },
  { id: 'togglePreviewValue', label: 'プレビューを明度だけで表示' },
  { id: 'new', label: '新規作成' },
  { id: 'openImage', label: '画像から開く' },
  { id: 'openProject', label: 'プロジェクトを開く' },
  { id: 'saveProject', label: '上書き保存' },
  { id: 'saveProjectAs', label: '名前を付けて保存' },
  { id: 'exportPng', label: 'PNG エクスポート' },
  { id: 'copyImage', label: '画像をクリップボードにコピー' }
];

export const DEFAULT_SHORTCUTS: Record<string, string> = {
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Y',
  pen: 'B',
  eraser: 'E',
  bucket: 'G',
  eyedropper: 'I',
  line: 'L',
  move: 'V',
  selectAll: 'Ctrl+A',
  deleteSelection: 'Delete',
  copy: 'Ctrl+C',
  cut: 'Ctrl+X',
  paste: 'Ctrl+V',
  deselect: 'Ctrl+D',
  saveProject: 'Ctrl+S',
  saveProjectAs: 'Ctrl+Shift+S',
  copyImage: 'Ctrl+Shift+C',
  zoomFit: 'Ctrl+0',
  penSizeDown: '[',
  penSizeUp: ']',
  toggleMirrorH: 'Shift+H',
  toggleMirrorV: 'Shift+V',
  shiftLeft: 'Shift+ArrowLeft',
  shiftRight: 'Shift+ArrowRight',
  shiftUp: 'Shift+ArrowUp',
  shiftDown: 'Shift+ArrowDown',
  openImage: 'Ctrl+O'
};

export interface KeyLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export class KeyCombo {
  /** キーイベントを "Ctrl+Shift+Z" 形式に変換。修飾キー単体なら null */
  static from(e: KeyLike): string | null {
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return null;
    const parts: string[] = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    let k = e.key;
    if (k === ' ') k = 'Space';
    else if (k.length === 1) k = k.toUpperCase();
    parts.push(k);
    return parts.join('+');
  }
}
