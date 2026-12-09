import { ACTION_DEFS } from '../../../application/actions';
import { useEditor, useObservable } from '../../EditorContext';
import { Modal } from './Modal';

export function ShortcutModal() {
  const { store, shortcuts } = useEditor();
  useObservable(shortcuts);
  const close = () => {
    shortcuts.stopCapture();
    store.closeModal();
  };
  return (
    <Modal
      title="ショートカット設定"
      onClose={close}
      footer={
        <>
          <button type="button" className="small-btn danger" onClick={() => shortcuts.resetDefaults()}>初期値に戻す</button>
          <span className="spacer" />
          <button type="button" className="small-btn primary" onClick={close}>閉じる</button>
        </>
      }
    >
      <p className="hint">ボタンを押してから割り当てたいキーを入力してください（Backspace で解除）。</p>
      <div className="shortcut-list">
        {ACTION_DEFS.map(def => {
          const capturing = shortcuts.capturing === def.id;
          return (
            <div key={def.id} className="shortcut-row">
              <span>{def.label}</span>
              <button
                type="button"
                className={'shortcut-bind mono' + (capturing ? ' capturing' : '')}
                onClick={() => shortcuts.toggleCapture(def.id)}
              >
                {capturing ? 'キーを入力...' : shortcuts.bindingOf(def.id) || '未設定'}
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
