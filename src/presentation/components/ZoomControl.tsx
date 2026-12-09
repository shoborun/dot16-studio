import { MAX_ZOOM, MIN_ZOOM } from '../../application/types';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';

/** メニューバー右側の拡大率バー（スライダーは対数目盛） */
export function ZoomControl() {
  const { store, view } = useEditor();
  const zoom = store.viewport.zoom;
  const disabled = store.document.isEmpty;
  return (
    <div className="zoom-control" aria-label="拡大率">
      <button type="button" className="icon-btn" title="縮小" disabled={disabled || zoom <= MIN_ZOOM} onClick={() => view.zoomStep(-1)}>
        <Icon name="minus" size={12} />
      </button>
      <input
        type="range"
        min={Math.log2(MIN_ZOOM)} max={Math.log2(MAX_ZOOM)} step={0.01}
        value={Math.log2(zoom)}
        disabled={disabled}
        title="拡大率（キャンバス上でホイールでも変更）"
        onChange={e => view.zoomTo(2 ** Number(e.target.value))}
      />
      <button type="button" className="icon-btn" title="拡大" disabled={disabled || zoom >= MAX_ZOOM} onClick={() => view.zoomStep(1)}>
        <Icon name="plus" size={12} />
      </button>
      <span className="zoom-value mono">{Math.round(zoom * 100)}%</span>
      <button type="button" className="icon-btn" title="ウィンドウに合わせる (Ctrl+0)" disabled={disabled} onClick={() => view.fitView()}>
        <Icon name="fit" size={13} />
      </button>
    </div>
  );
}
