import { useEditor } from '../../EditorContext';
import { Modal } from './Modal';

export function ConfirmModal() {
  const { store } = useEditor();
  const req = store.confirmRequest;
  if (!req) return null;
  const close = () => store.closeModal();
  return (
    <Modal
      title={req.title}
      size="sm"
      onClose={close}
      footer={
        <>
          <button type="button" className="small-btn" onClick={close}>キャンセル</button>
          <button
            type="button"
            className="small-btn danger-solid"
            autoFocus
            onClick={() => { close(); req.onConfirm(); }}
          >
            {req.okLabel}
          </button>
        </>
      }
    >
      <p className="confirm-msg">{req.message}</p>
    </Modal>
  );
}
