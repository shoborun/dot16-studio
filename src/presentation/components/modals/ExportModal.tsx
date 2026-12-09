import { useState } from 'react';
import { useEditor } from '../../EditorContext';
import { PixelCanvas } from '../PixelCanvas';
import { Modal } from './Modal';

const SIZES = [
  { size: 16, label: 'x16', note: '16×16（等倍）' },
  { size: 64, label: 'x64', note: '64×64' },
  { size: 128, label: 'x128', note: '128×128' }
];

/** PNG エクスポート（既定は 16×16。拡大はニアレストネイバー） */
export function ExportModal() {
  const { store, project } = useEditor();
  const [size, setSize] = useState(16);
  const close = () => store.closeModal();
  const current = SIZES.find(s => s.size === size)!;
  const fileName = `${project.fileBaseName}${size === 16 ? '' : `_${size}x${size}`}.png`;
  return (
    <Modal
      title="エクスポート"
      size="sm"
      onClose={close}
      footer={
        <>
          <button type="button" className="small-btn" onClick={close}>キャンセル</button>
          <button type="button" className="small-btn primary" autoFocus onClick={() => { close(); void project.exportPng(size); }}>
            PNG をダウンロード
          </button>
        </>
      }
    >
      <div className="export-preview checker">
        <PixelCanvas buffer={store.document.flatten()} resolution={128} />
      </div>
      <div className="field">
        <span className="field-label">サイズ</span>
        <div className="seg-row">
          {SIZES.map(s => (
            <button key={s.size} type="button" className={'seg-btn' + (size === s.size ? ' active' : '')} onClick={() => setSize(s.size)}>
              {s.label}
            </button>
          ))}
        </div>
        <span className="hint">{current.note} / 透過PNG / {fileName}</span>
      </div>
    </Modal>
  );
}
