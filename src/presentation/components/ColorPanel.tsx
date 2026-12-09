import { useState, type DragEvent } from 'react';
import { RECENT_COLORS_MAX } from '../../domain/constants';
import { Color } from '../../domain/color/Color';
import { PALETTE_PRESETS } from '../../domain/palette/Palette';
import { DND, hasType } from '../dnd';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';
import { ColorRampSection } from './ColorRampSection';
import { HsvPicker } from './HsvPicker';
import { PanelHeader } from './PanelHeader';

function HexInput({ value, onCommit }: { value: string; onCommit: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) {
      const n = Color.normalizeHex(draft);
      if (n) onCommit(n);
    }
    setDraft(null);
  };
  return (
    <input
      type="text"
      className="hex-input mono"
      maxLength={7}
      value={draft ?? value.toUpperCase()}
      onChange={e => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') { commit(); (e.target as HTMLInputElement).blur(); } }}
    />
  );
}

const onSwatchDragStart = (e: DragEvent, hex: string) => {
  e.dataTransfer.setData(DND.color, hex);
  e.dataTransfer.setData('text/plain', hex.toUpperCase());
  e.dataTransfer.effectAllowed = 'copyMove';
};

export function ColorPanel() {
  const { store, palette, view } = useEditor();
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<{ index: number; after: boolean } | null>(null);
  const [fileOver, setFileOver] = useState(false);
  const [r, g, b] = Color.hexToRgba(store.color);
  const colors = store.palette.colors;
  const v = store.view;

  const onSwatchDragOver = (e: DragEvent<HTMLDivElement>, index: number) => {
    if (!hasType(e, DND.paletteIndex)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const after = e.clientX > rect.left + rect.width / 2;
    if (!dropAt || dropAt.index !== index || dropAt.after !== after) setDropAt({ index, after });
  };

  const onSwatchDrop = (e: DragEvent) => {
    const fromRaw = e.dataTransfer.getData(DND.paletteIndex);
    if (fromRaw === '' || !dropAt) return;
    e.preventDefault();
    e.stopPropagation();
    const from = Number(fromRaw);
    let to = dropAt.index + (dropAt.after ? 1 : 0);
    if (from < to) to--;
    palette.move(from, to);
    endDrag();
  };

  const endDrag = () => {
    setDragFrom(null);
    setDropAt(null);
  };

  const pickImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => { if (input.files?.[0]) void palette.extractFromImage(input.files[0]); };
    input.click();
  };

  return (
    <div className="color-column">
      {/* 現在の色とピッカー */}
      <section className="panel">
        <PanelHeader title="カラー" />
        <div className="panel-body">
          <HsvPicker
            color={store.color}
            onChange={hex => palette.selectColor(hex)}
            side={
              <>
                <label className="color-swatch-picker" style={{ background: store.color }} title="システムの色選択を開く">
                  <input type="color" value={store.color} onChange={e => palette.selectColor(e.target.value)} />
                </label>
                <HexInput value={store.color} onCommit={hex => palette.selectColor(hex)} />
                <span className="rgb-text mono">{r}, {g}, {b}</span>
              </>
            }
          />
        </div>
      </section>

      {/* パレット */}
      <section className="panel">
        <PanelHeader title="パレット">
          <button type="button" className="icon-btn" title="現在の色を追加" onClick={() => palette.addCurrentColor()}>
            <Icon name="plus" size={12} />
          </button>
          <button type="button" className="icon-btn" title="現在の色をパレットから削除" onClick={() => palette.removeCurrentColor()}>
            <Icon name="minus" size={12} />
          </button>
          <button type="button" className="icon-btn" title="画像からパレットを抽出" onClick={pickImage}>
            <Icon name="image" size={12} />
          </button>
        </PanelHeader>
        <div className="panel-body">
          <select className="palette-select" value={store.palette.key} onChange={e => palette.selectPreset(e.target.value)}>
            {Object.entries(PALETTE_PRESETS).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}
            {store.palette.isCustom && <option value="custom">カスタム</option>}
          </select>
          <div
            className={'palette-grid' + (fileOver ? ' file-over' : '')}
            title="ドラッグで並べ替え / キャンバスへドロップで塗りつぶし / 画像ドロップでパレット抽出"
            onDragOver={e => { if (hasType(e, 'Files')) { e.preventDefault(); if (!fileOver) setFileOver(true); } }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { setFileOver(false); setDropAt(null); } }}
            onDrop={e => {
              setFileOver(false);
              const file = e.dataTransfer.files[0];
              if (file) { e.preventDefault(); void palette.extractFromImage(file); }
            }}
          >
            {colors.map((c, i) => {
              const cls = ['pal-swatch'];
              if (c === store.color) cls.push('active');
              if (dragFrom === i) cls.push('dragging');
              if (dropAt && dropAt.index === i) cls.push(dropAt.after ? 'drop-after' : 'drop-before');
              return (
                <div
                  key={c}
                  className={cls.join(' ')}
                  style={{ background: c }}
                  title={c.toUpperCase()}
                  draggable
                  onDragStart={e => {
                    onSwatchDragStart(e, c);
                    e.dataTransfer.setData(DND.paletteIndex, String(i));
                    setDragFrom(i);
                  }}
                  onDragOver={e => onSwatchDragOver(e, i)}
                  onDrop={onSwatchDrop}
                  onDragEnd={endDrag}
                  onClick={() => palette.selectColor(c)}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* カラーランプ（折りたたみ） */}
      <ColorRampSection open={v.rampOpen} onToggle={() => view.toggle('rampOpen')} />

      {/* 使用色の履歴（折りたたみ） */}
      <section className="panel">
        <PanelHeader title="使用色の履歴" open={v.recentOpen} onToggle={() => view.toggle('recentOpen')} />
        {v.recentOpen && (
          <div className="panel-body">
            <div className="recent-row">
              {Array.from({ length: RECENT_COLORS_MAX }, (_, i) => {
                const c = store.recentColors[i];
                if (!c) return <div key={i} className="recent-swatch empty" />;
                return (
                  <div
                    key={i}
                    className={'recent-swatch' + (c === store.color ? ' active' : '')}
                    style={{ background: c }}
                    title={c.toUpperCase()}
                    draggable
                    onDragStart={e => onSwatchDragStart(e, c)}
                    onClick={() => palette.selectColor(c)}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
