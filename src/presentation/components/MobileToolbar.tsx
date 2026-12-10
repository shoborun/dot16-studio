import { TOOL_IDS, TOOL_LABELS } from '../../application/types';
import { useEditor } from '../EditorContext';
import { Icon, type IconName } from '../icons';

export type Drawer = 'left' | 'right';

/** スマホ用の下部ツールバー（幅の狭い画面でだけ表示） */
export function MobileToolbar({ onOpen }: { onOpen: (d: Drawer) => void }) {
  const { store, view } = useEditor();
  return (
    <nav className="mobile-toolbar" aria-label="ツール">
      {TOOL_IDS.map(id => (
        <button
          key={id}
          type="button"
          className={'tool-btn' + (store.tool === id ? ' active' : '')}
          aria-label={TOOL_LABELS[id]}
          aria-pressed={store.tool === id}
          onClick={() => view.setTool(id)}
        >
          <Icon name={id as IconName} size={18} />
        </button>
      ))}
      <span className="mobile-sep" />
      <button
        type="button"
        className="mobile-color"
        style={{ background: store.color }}
        aria-label="カラー・パレットを開く"
        onClick={() => onOpen('right')}
      />
      <button type="button" className="tool-btn" aria-label="レイヤー・プレビューを開く" onClick={() => onOpen('left')}>
        <Icon name="layers" size={18} />
      </button>
    </nav>
  );
}
