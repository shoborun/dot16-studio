/** ドラッグ＆ドロップで使う独自 MIME タイプ */
export const DND = {
  color: 'application/x-dot16-color',
  paletteIndex: 'application/x-dot16-palette-index',
  layerIndex: 'application/x-dot16-layer-index'
} as const;

export const hasType = (e: { dataTransfer: DataTransfer | null }, type: string): boolean =>
  !!e.dataTransfer && Array.from(e.dataTransfer.types).includes(type);
