import type { ReactNode } from 'react';
import { Icon } from '../../icons';

interface Props {
  title: string;
  size?: 'sm' | 'md' | 'lg';
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

export function Modal({ title, size = 'md', onClose, footer, children }: Props) {
  return (
    <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <span>{title}</span>
          <button type="button" className="icon-btn ghost" title="閉じる" onClick={onClose}>
            <Icon name="close" size={12} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
