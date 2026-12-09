import { TOOL_IDS, TOOL_LABELS } from '../../application/types';
import { MAX_PEN_SIZE } from '../../application/EditorStore';
import { useEditor } from '../EditorContext';
import { Icon, type IconName } from '../icons';

/** アイコンのみのツール選択（選択中だけ背景を濃く） */
export function ToolPanel() {
  const { store, view, shortcuts } = useEditor();
  const sym = store.symmetry;
  const mirror = [sym.horizontal && '左右', sym.vertical && '上下'].filter(Boolean).join('・');

  return (
    <section className="panel tools-panel">
      <div className="panel-header">
        <span className="panel-title">ツール</span>
        {mirror && <span className="mirror-badge" title="ツールメニューで切り替え"><Icon name="mirrorH" size={11} />ミラー: {mirror}</span>}
      </div>
      <div className="tool-grid" role="toolbar" aria-label="描画ツール">
        {TOOL_IDS.map(id => {
          const key = shortcuts.bindingOf(id);
          const label = TOOL_LABELS[id];
          return (
            <button
              key={id}
              type="button"
              className={'tool-btn' + (store.tool === id ? ' active' : '')}
              title={key ? `${label} (${key})` : label}
              aria-label={label}
              aria-pressed={store.tool === id}
              onClick={() => view.setTool(id)}
            >
              <Icon name={id as IconName} size={18} />
            </button>
          );
        })}
      </div>
      <div className={'pen-size' + (store.tool === 'pen' ? '' : ' inactive')} title="ペンの太さ（[ と ] キーでも変更）">
        <span className="pen-size-label">ペンの太さ</span>
        <input
          type="range" min={1} max={MAX_PEN_SIZE} step={1}
          value={store.penSize}
          onChange={e => view.setPenSize(Number(e.target.value))}
        />
        <span className="mono pen-size-val">{store.penSize}px</span>
      </div>
    </section>
  );
}
