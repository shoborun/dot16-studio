import type { ReactNode } from 'react';
import { Icon } from '../icons';

/** パネルの見出し帯。onToggle を渡すと折りたたみ可能になる */
export function PanelHeader({ title, open, onToggle, children }: {
  title: string;
  open?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="panel-header">
      {onToggle ? (
        <button type="button" className="section-toggle" onClick={onToggle} aria-expanded={open}>
          <Icon name={open ? 'chevronDown' : 'chevronRight'} size={12} />
          <span className="panel-title">{title}</span>
        </button>
      ) : (
        <span className="panel-title">{title}</span>
      )}
      {children && <div className="panel-actions">{children}</div>}
    </div>
  );
}
