import type { PreviewBackground } from '../../application/types';
import { ColorAdjust } from '../../domain/adjust/ColorAdjust';
import { ALL_PIXELS } from '../../domain/geometry/Geometry';
import { useEditor } from '../EditorContext';
import { Icon, type IconName } from '../icons';
import { PanelHeader } from './PanelHeader';
import { PixelCanvas } from './PixelCanvas';

const BG_BUTTONS: Array<{ bg: PreviewBackground; label: string; icon: IconName }> = [
  { bg: 'checker', label: '背景: 透過', icon: 'checker' },
  { bg: 'white', label: '背景: 白', icon: 'squareOutline' },
  { bg: 'black', label: '背景: 黒', icon: 'squareFill' }
];

export function PreviewPanel() {
  const { store, view } = useEditor();
  const f = store.floating;
  const v = store.view;
  const flat = store.document.flatten(f ? { buffer: f.buffer, x: f.x, y: f.y } : null);
  const composite = v.previewValue ? ColorAdjust.grayscale(flat, ALL_PIXELS) : flat;

  return (
    <section className="panel preview-panel">
      <PanelHeader title="プレビュー">
        {BG_BUTTONS.map(b => (
          <button
            key={b.bg} type="button"
            className={'icon-btn' + (v.previewBg === b.bg ? ' active' : '')}
            title={b.label}
            onClick={() => view.setPreviewBackground(b.bg)}
          >
            <Icon name={b.icon} size={12} />
          </button>
        ))}
        <span className="header-sep" />
        <button type="button" className={'icon-btn' + (v.previewTile ? ' active' : '')} title="3×3 タイル表示" onClick={() => view.toggle('previewTile')}>
          <Icon name="tile" size={12} />
        </button>
        <button type="button" className={'icon-btn' + (v.previewValue ? ' active' : '')} title="明度だけ（白黒）で表示" onClick={() => view.toggle('previewValue')}>
          <Icon name="contrast" size={12} />
        </button>
      </PanelHeader>
      <div className="panel-body">
        <div className={`preview-square bg-${v.previewBg}`}>
          <PixelCanvas buffer={composite} resolution={192} size="100%" tile={v.previewTile} />
        </div>
      </div>
    </section>
  );
}
