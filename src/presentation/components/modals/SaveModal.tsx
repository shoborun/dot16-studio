import { useState } from 'react';
import { useEditor } from '../../EditorContext';
import { Modal } from './Modal';

const SIZES = [16, 64, 128];

/**
 * 保存ダイアログ: 画像（.png）とプロジェクト（.d16）をチェックで選ぶ。
 * Ctrl+S から開いたときは画像は常に 16×16、メニューからはサイズを選べる。
 */
export function SaveModal() {
  const { store, save, project } = useEditor();
  const [saveProject, setSaveProject] = useState(store.view.saveProject);
  const [saveImage, setSaveImage] = useState(store.view.saveImage);
  const [size, setSize] = useState(16);
  const canChooseSize = save.dialogMode === 'menu';
  const imageSize = canChooseSize ? size : 16;
  const pending = save.pendingImageSize !== null;
  const close = () => store.closeModal();

  return (
    <Modal
      title="保存"
      size="sm"
      onClose={close}
      footer={
        <>
          <button type="button" className="small-btn" onClick={close}>キャンセル</button>
          {pending ? (
            <button type="button" className="small-btn primary" autoFocus onClick={() => void save.savePendingImage()}>
              画像の保存先を選ぶ
            </button>
          ) : (
            <button
              type="button"
              className="small-btn primary"
              autoFocus
              disabled={(!saveProject && !saveImage) || save.busy}
              onClick={() => void save.saveWith({ project: saveProject, image: saveImage, imageSize })}
            >
              保存先を選んで保存
            </button>
          )}
        </>
      }
    >
      <div className="save-options">
        <label className="save-option">
          <input type="checkbox" checked={saveProject} disabled={pending} onChange={e => setSaveProject(e.target.checked)} />
          <span className="save-option-label">プロジェクト</span>
          <span className="mono muted">{project.projectFileName}</span>
        </label>
        <label className="save-option">
          <input type="checkbox" checked={saveImage} disabled={pending} onChange={e => setSaveImage(e.target.checked)} />
          <span className="save-option-label">画像（透過PNG）</span>
          <span className="mono muted">{project.imageFileName(imageSize)}</span>
        </label>
        {canChooseSize && saveImage && (
          <div className="seg-row save-size">
            {SIZES.map(s => (
              <button key={s} type="button" disabled={pending} className={'seg-btn' + (size === s ? ' active' : '')} onClick={() => setSize(s)}>
                x{s}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="hint">
        {pending
          ? 'プロジェクトを保存しました。続けて画像の保存先を選んでください。'
          : '以後の Ctrl+S は、ここで選んだファイルにまとめて上書きします（画像は 16×16）。'}
      </p>
    </Modal>
  );
}
