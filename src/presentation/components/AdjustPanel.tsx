import type { AntiAliasMode } from '../../domain/adjust/AutoAntiAlias';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';
import { GradientEditor } from './GradientEditor';

function Slider({ label, value, unit, min, max, onChange }: {
  label: string; value: number; unit: string; min: number; max: number; onChange: (v: number) => void;
}) {
  return (
    <label className="slider-field">
      <div className="slider-head"><span>{label}</span><span className="mono">{value}{unit}</span></div>
      <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} />
    </label>
  );
}

const AA_MODES: Array<{ mode: AntiAliasMode; label: string }> = [
  { mode: 'outer', label: '外側' },
  { mode: 'inner', label: '内側' },
  { mode: 'both', label: '両方' }
];

/** 右サイドバーにドッキングされる色調補正パネル */
export function AdjustPanel() {
  const { store, adjust } = useEditor();
  const kind = store.adjustPanel;
  if (!kind) return null;

  const title = { hsl: '色相・彩度・明度', aa: 'オートアンチエイリアシング', gradient: 'グラデーション色彩変更' }[kind];

  return (
    <section className="panel adjust-panel">
      <div className="panel-header">
        <span className="panel-title">{title}</span>
        <button type="button" className="icon-btn ghost" title="キャンセルして閉じる" onClick={() => adjust.cancel()}>
          <Icon name="close" size={12} />
        </button>
      </div>
      <div className="panel-body">
        {kind === 'gradient' ? (
          <GradientEditor />
        ) : kind === 'hsl' ? (
          <>
            <Slider label="色相 (H)" unit="°" min={-180} max={180} value={adjust.hsl.hue} onChange={v => adjust.setHsl({ hue: v })} />
            <Slider label="彩度 (S)" unit="%" min={-100} max={100} value={adjust.hsl.saturation} onChange={v => adjust.setHsl({ saturation: v })} />
            <Slider label="明度 (L)" unit="%" min={-100} max={100} value={adjust.hsl.lightness} onChange={v => adjust.setHsl({ lightness: v })} />
          </>
        ) : (
          <>
            <div className="slider-head"><span>処理モード</span></div>
            <div className="seg-row">
              {AA_MODES.map(m => (
                <button
                  key={m.mode} type="button"
                  className={'seg-btn' + (adjust.aaMode === m.mode ? ' active' : '')}
                  onClick={() => adjust.setAntiAlias({ mode: m.mode })}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <Slider label="強度" unit="%" min={10} max={80} value={adjust.aaStrength} onChange={v => adjust.setAntiAlias({ strength: v })} />
          </>
        )}
        {store.selection && kind !== 'gradient' && <div className="hint">選択範囲内のみ適用されます</div>}
        <div className="adjust-footer">
          <button
            type="button"
            className={'small-btn' + (adjust.comparing ? ' active' : '')}
            onPointerDown={() => adjust.setComparing(true)}
            onPointerUp={() => adjust.setComparing(false)}
            onPointerLeave={() => adjust.setComparing(false)}
          >
            比較(長押し)
          </button>
          <div className="adjust-actions">
            <button type="button" className="small-btn" onClick={() => adjust.cancel()}>キャンセル</button>
            <button type="button" className="small-btn primary" onClick={() => adjust.apply()}>適用</button>
          </div>
        </div>
      </div>
    </section>
  );
}
