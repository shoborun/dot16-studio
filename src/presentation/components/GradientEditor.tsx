import { useState, type DragEvent } from 'react';
import type { GradientMode } from '../../domain/adjust/GradientRecolor';
import { DND, hasType } from '../dnd';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';

const STOP_MIME = 'application/x-dot16-stop-index';

const MODES: Array<{ mode: GradientMode; label: string; hint: string }> = [
  { mode: 'points', label: 'エリア', hint: 'クリックで点を追加、ドラッグで移動。点を結んだ面の中で色がつながります' },
  { mode: 'linear', label: '直線方向', hint: 'ドラッグで方向を指定' },
  { mode: 'luminance', label: '明るさ', hint: '暗い部分 → 明るい部分の順に割り当て' }
];

/** グラデーション色彩変更の設定 */
export function GradientEditor() {
  const { store, adjust } = useEditor();
  const g = adjust.gradient;
  const selected = g.stops.find(s => s.id === g.selectedId) ?? null;
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const mode = MODES.find(m => m.mode === g.mode)!;
  const ordered = g.mode !== 'points';
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const onDragOver = (e: DragEvent, i: number) => {
    if (hasType(e, STOP_MIME) || hasType(e, DND.color)) {
      e.preventDefault();
      if (dropIndex !== i) setDropIndex(i);
    }
  };

  const onDrop = (e: DragEvent, i: number, id: number) => {
    e.preventDefault();
    setDropIndex(null);
    const color = e.dataTransfer.getData(DND.color);
    const from = e.dataTransfer.getData(STOP_MIME);
    setDragFrom(null);
    if (from !== '') adjust.moveStopOrder(Number(from), i);
    else if (color) adjust.setStopColor(id, color);
  };

  return (
    <div className="gradient-editor">
      <div className="seg-row">
        {MODES.map(m => (
          <button
            key={m.mode} type="button"
            className={'seg-btn' + (g.mode === m.mode ? ' active' : '')}
            onClick={() => adjust.setGradientMode(m.mode)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="hint">{mode.hint}</p>

      {ordered && (
        <div
          className="gradient-bar"
          style={{ background: g.stops.length > 1 ? `linear-gradient(90deg, ${g.stops.map(s => s.color).join(', ')})` : g.stops[0]?.color }}
        />
      )}

      <div className="stop-row">
        {g.stops.map((s, i) => (
          <div
            key={s.id}
            className={'stop-swatch' + (s.id === g.selectedId ? ' selected' : '') + (dropIndex === i && dragFrom !== i ? ' drop' : '') + (dragFrom === i ? ' dragging' : '')}
            style={{ background: s.color }}
            title={`${i + 1}: ${s.color.toUpperCase()}（ドラッグで順番を入れ替え / パレットの色をドロップで変更）`}
            draggable
            onDragStart={e => { e.dataTransfer.setData(STOP_MIME, String(i)); e.dataTransfer.effectAllowed = 'move'; setDragFrom(i); }}
            onDragEnd={() => { setDragFrom(null); setDropIndex(null); }}
            onDragOver={e => onDragOver(e, i)}
            onDragLeave={() => setDropIndex(null)}
            onDrop={e => onDrop(e, i, s.id)}
            onClick={() => adjust.selectStop(s.id === g.selectedId ? null : s.id)}
          >
            <span className="stop-index">{i + 1}</span>
          </div>
        ))}
        <button type="button" className="stop-add" title="現在の色を追加" onClick={() => adjust.addStop(store.color)}>
          <Icon name="plus" size={12} />
        </button>
        <button type="button" className="icon-btn" title="色の順番を反転" onClick={() => adjust.reverseStops()}>
          <Icon name="swap" size={12} />
        </button>
      </div>

      {selected ? (
        <div className="stop-detail">
          <label className="stop-color" style={{ background: selected.color }} title="色を選ぶ">
            <input type="color" value={selected.color} onChange={e => adjust.setStopColor(selected.id, e.target.value)} />
          </label>
          <span className="mono stop-hex">{selected.color.toUpperCase()}</span>
          <button type="button" className="icon-btn" title="現在の描画色をこの点に設定" onClick={() => adjust.setStopColor(selected.id, store.color)}>
            <span className="current-color-chip" style={{ background: store.color }} />
          </button>
          <button type="button" className="icon-btn danger" title="この色を削除" disabled={g.stops.length <= 1} onClick={() => adjust.removeStop(selected.id)}>
            <Icon name="trash" size={12} />
          </button>
        </div>
      ) : null}


      <label className="slider-field">
        <div className="slider-head"><span>適用の強さ</span><span className="mono">{g.strength}%</span></div>
        <input type="range" min={0} max={100} value={g.strength} onChange={e => adjust.setGradientStrength(Number(e.target.value))} />
      </label>
      <p className="hint">明暗を保って色味だけ変更（{store.selection ? '選択範囲' : 'アクティブレイヤー全体'}）</p>
    </div>
  );
}
