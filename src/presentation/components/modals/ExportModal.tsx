import { useState } from 'react';
import { useEditor } from '../../EditorContext';
import { PixelCanvas } from '../PixelCanvas';
import { Modal } from './Modal';
import { ProjectNameRow } from './ProjectNameRow';

const SIZES = [
  { size: 16, label: 'x16', note: 'x16（等倍）' },
  { size: 64, label: 'x64', note: 'x64（4倍）' },
  { size: 128, label: 'x128', note: 'x128（8倍）' }
];

/** PNG エクスポート（既定は x16。拡大はニアレストネイバー） */
export function ExportModal() {
  const { store, project } = useEditor();
  const [size, setSize] = useState(16);
  const [name, setName] = useState(store.projectName);
  const close = () => store.closeModal();
  const current = SIZES.find(s => s.size === size)!;

  const download = () => {
    project.setProjectName(name);
    close();
    void project.exportPng(size);
  };

  return (
    <Modal
      title="エクスポート"
      size="sm"
      onClose={close}
      footer={
        <>
          <button type="button" className="small-btn" onClick={close}>キャンセル</button>
          <button type="button" className="small-btn primary" onClick={download}>PNG をダウンロード</button>
        </>
      }
    >
      <div className="export-preview checker">
        <PixelCanvas buffer={store.document.flatten()} resolution={128} />
      </div>
      <ProjectNameRow value={name} onChange={setName} />
      <div className="field">
        <span className="field-label">サイズ</span>
        <div className="seg-row">
          {SIZES.map(s => (
            <button key={s.size} type="button" className={'seg-btn' + (size === s.size ? ' active' : '')} onClick={() => setSize(s.size)}>
              {s.label}
            </button>
          ))}
        </div>
        <span className="hint">{current.note} / 透過PNG / {project.imageFileName(size, name)}</span>
      </div>
    </Modal>
  );
}
