import { useEffect, useState, type DragEvent } from 'react';
import { ColorRamp, DEFAULT_RAMP, type RampParams } from '../../domain/palette/ColorRamp';
import { DND } from '../dnd';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';
import { PanelHeader } from './PanelHeader';

function Slider({ label, value, min, max, unit, onChange }: {
  label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void;
}) {
  return (
    <label className="ramp-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} />
      <span className="mono">{value}{unit}</span>
    </label>
  );
}

/**
 * 現在の色を中間色として、色相・彩度・明度をずらしたランプを作る。
 * ランプ内の色を選んでいる間は、基準の中間色を保持する。
 */
export function ColorRampSection({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { store, palette } = useEditor();
  const [params, setParams] = useState<RampParams>(DEFAULT_RAMP);
  const [base, setBase] = useState(store.color);
  const [settings, setSettings] = useState(false);
  const ramp = ColorRamp.generate(base, params);
  const inRamp = ramp.includes(store.color);

  useEffect(() => {
    if (!inRamp) setBase(store.color);
  }, [store.color, inRamp]);

  const set = (patch: Partial<RampParams>) => setParams(p => ({ ...p, ...patch }));
  const mid = (params.steps - 1) / 2;

  const onDragStart = (e: DragEvent, hex: string) => {
    e.dataTransfer.setData(DND.color, hex);
    e.dataTransfer.setData('text/plain', hex.toUpperCase());
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <section className="panel">
      <PanelHeader title="カラーランプ" open={open} onToggle={onToggle}>
        {open && (
          <>
            <button type="button" className={'icon-btn' + (settings ? ' active' : '')} title="ランプの設定" onClick={() => setSettings(!settings)}>
              <Icon name="sliders" size={12} />
            </button>
            <button type="button" className="icon-btn" title="ランプの色をすべてパレットに追加" onClick={() => palette.append(ramp)}>
              <Icon name="addTo" size={12} />
            </button>
          </>
        )}
      </PanelHeader>
      {open && (
        <div className="panel-body">
          <div className="ramp-row" style={{ gridTemplateColumns: `repeat(${ramp.length}, minmax(0, 1fr))` }}>
            {ramp.map((c, i) => (
              <div
                key={i}
                className={'ramp-swatch' + (c === store.color ? ' active' : '') + (i === mid ? ' mid' : '')}
                style={{ background: c }}
                title={`${i < mid ? '影' : i > mid ? 'ハイライト' : '中間色'} ${c.toUpperCase()}`}
                draggable
                onDragStart={e => onDragStart(e, c)}
                onClick={() => palette.selectColor(c)}
              />
            ))}
          </div>
          {settings && (
            <div className="ramp-settings">
              <div className="seg-row">
                {([3, 5, 7] as const).map(n => (
                  <button key={n} type="button" className={'seg-btn' + (params.steps === n ? ' active' : '')} onClick={() => set({ steps: n })}>
                    {n}段
                  </button>
                ))}
              </div>
              <Slider label="色相" value={params.hueShift} min={0} max={30} unit="°" onChange={v => set({ hueShift: v })} />
              <Slider label="明度" value={params.valueStep} min={4} max={25} unit="%" onChange={v => set({ valueStep: v })} />
              <Slider label="彩度" value={params.saturationStep} min={0} max={15} unit="%" onChange={v => set({ saturationStep: v })} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
