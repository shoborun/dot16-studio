import { useEffect, useRef, useState, type DragEvent } from 'react';
import { MAX_LAYERS } from '../../domain/constants';
import { DND, hasType } from '../dnd';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';
import { PanelHeader } from './PanelHeader';
import { PixelCanvas } from './PixelCanvas';

interface DropHint {
  index: number; // 表示順（上が 0）
  after: boolean;
}

function NameEditor({ initial, onCommit, onCancel }: {
  initial: string;
  onCommit: (name: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (commit: boolean) => {
    if (done.current) return;
    done.current = true;
    if (commit) onCommit(ref.current?.value ?? initial);
    else onCancel();
  };
  return (
    <input
      ref={ref}
      className="layer-name-input"
      defaultValue={initial}
      maxLength={40}
      onClick={e => e.stopPropagation()}
      onDoubleClick={e => e.stopPropagation()}
      onBlur={() => finish(true)}
      onKeyDown={e => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(true);
        if (e.key === 'Escape') finish(false);
      }}
    />
  );
}

export function LayerPanel() {
  const { store, document: docs } = useEditor();
  const doc = store.document;
  const layers = doc.layers;
  const n = layers.length;
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null); // モデル上の index
  const [hint, setHint] = useState<DropHint | null>(null);

  // 表示は上が最上層
  const display = layers.map((l, i) => ({ layer: l, index: i })).reverse();

  const onDragStart = (e: DragEvent, modelIndex: number) => {
    e.dataTransfer.setData(DND.layerIndex, String(modelIndex));
    e.dataTransfer.effectAllowed = 'move';
    setDragFrom(modelIndex);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>, displayIndex: number) => {
    if (!hasType(e, DND.layerIndex)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    if (!hint || hint.index !== displayIndex || hint.after !== after) setHint({ index: displayIndex, after });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const from = Number(e.dataTransfer.getData(DND.layerIndex));
    if (hint && Number.isInteger(from)) {
      const fromDisplay = n - 1 - from;
      let insert = hint.index + (hint.after ? 1 : 0);
      if (fromDisplay < insert) insert--;
      const toModel = n - 1 - insert;
      docs.moveLayer(from, toModel);
    }
    endDrag();
  };

  const endDrag = () => {
    setDragFrom(null);
    setHint(null);
  };

  return (
    <section className="panel layers-panel">
      <PanelHeader title="レイヤー">
        <span className="mono muted">{n}/{MAX_LAYERS}</span>
      </PanelHeader>
      <div className="panel-body layers-body">
        <div className="layer-toolbar">
          <button type="button" className="square danger" title="レイヤー削除" disabled={n === 0} onClick={() => docs.removeLayer()}>
            <Icon name="trash" />
          </button>
          <span className="spacer" />
          <button type="button" className="wide" title="レイヤー追加" disabled={!doc.canAddLayer} onClick={() => docs.addLayer()}>
            <Icon name="plus" />
          </button>
          <button type="button" className="square" title="下のレイヤーと結合" disabled={doc.activeIndex <= 0} onClick={() => docs.mergeDown()}>
            <Icon name="merge" />
          </button>
        </div>

        <div className="layer-list" onDragLeave={e => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setHint(null);
        }}>
          {n === 0 && <div className="layer-empty">レイヤーがありません</div>}
          {display.map(({ layer, index }, di) => {
            const classes = ['layer-item'];
            if (index === doc.activeIndex) classes.push('active');
            if (dragFrom === index) classes.push('dragging');
            if (hint && hint.index === di) classes.push(hint.after ? 'drop-after' : 'drop-before');
            return (
              <div
                key={layer.id}
                className={classes.join(' ')}
                draggable={editingId !== layer.id}
                onDragStart={e => onDragStart(e, index)}
                onDragOver={e => onDragOver(e, di)}
                onDrop={onDrop}
                onDragEnd={endDrag}
                onClick={() => docs.selectLayer(index)}
                onDoubleClick={() => setEditingId(layer.id)}
                title="ダブルクリックで名前変更 / ドラッグで並べ替え"
              >
                <span className="layer-grip"><Icon name="grip" size={12} /></span>
                <div className="layer-thumb checker-sm">
                  <PixelCanvas buffer={layer.pixels} resolution={16} size={26} />
                </div>
                {editingId === layer.id ? (
                  <NameEditor
                    initial={layer.name}
                    onCommit={name => { setEditingId(null); docs.renameLayer(index, name); }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <span className="layer-name">{layer.name}</span>
                )}
                {layer.opacity < 100 && <span className="layer-opacity-badge mono">{layer.opacity}%</span>}
                <button
                  type="button"
                  className={'layer-vis' + (layer.visible ? '' : ' off')}
                  title={layer.visible ? '非表示にする' : '表示する'}
                  onClick={e => { e.stopPropagation(); docs.toggleVisibility(index); }}
                  onDoubleClick={e => e.stopPropagation()}
                >
                  <Icon name={layer.visible ? 'eye' : 'eyeOff'} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="opacity-row">
          <span>不透明度</span>
          <input
            type="range" min={0} max={100}
            value={doc.activeLayer?.opacity ?? 100}
            disabled={!doc.activeLayer}
            onChange={e => docs.previewOpacity(Number(e.target.value))}
            onPointerUp={() => docs.commitOpacity()}
            onKeyUp={() => docs.commitOpacity()}
          />
          <span className="mono opacity-val">{doc.activeLayer?.opacity ?? 100}%</span>
        </div>
      </div>
    </section>
  );
}
