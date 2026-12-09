import type { ReactNode } from 'react';
import type { ImportOptions } from '../../../application/services/ImportService';
import { MAX_LAYERS } from '../../../domain/constants';
import { useEditor, useObservable } from '../../EditorContext';
import { PixelCanvas } from '../PixelCanvas';
import { Modal } from './Modal';

function Segmented<T extends string | number>({ value, options, onChange, columns }: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <div className="seg-row" style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, 1fr)` }}>
      {options.map(o => (
        <button key={String(o.value)} type="button" className={'seg-btn' + (o.value === value ? ' active' : '')} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
    </div>
  );
}

export function ImportModal() {
  const { store, importer, actions } = useEditor();
  useObservable(importer);
  const img = importer.image;
  if (!img) return null;
  const o = importer.options;
  const set = (patch: Partial<ImportOptions>) => importer.setOptions(patch);
  const canAdd = importer.canAddLayer;
  const n = store.document.layers.length;

  return (
    <Modal
      title="画像から開く（16×16 変換）"
      size="lg"
      onClose={() => importer.close()}
      footer={
        <>
          <button type="button" className="small-btn" onClick={() => actions.run('openImage')}>別の画像を選択...</button>
          <span className="spacer" />
          <button type="button" className="small-btn" onClick={() => importer.close()}>キャンセル</button>
          <button type="button" className="small-btn primary" onClick={() => importer.apply()}>読み込む</button>
        </>
      }
    >
      <div className="import-grid">
        <div className="import-previews">
          <div className="card">
            <div className="card-head"><span>元画像</span><span className="mono muted">{img.width}×{img.height}</span></div>
            <div className="import-orig checker-sm"><img src={img.url} alt="元画像" /></div>
          </div>
          <div className="card">
            <div className="card-head"><span>変換後 16×16</span><span className="mono muted">{importer.resultColors.length}色</span></div>
            <div className="import-result checker">
              <PixelCanvas buffer={importer.result} resolution={144} />
            </div>
            <div className="compare-row">
              {[1, 2].map(s => (
                <div className="compare-item" key={s}>
                  <div className="compare-box bg-checker"><PixelCanvas buffer={importer.result} resolution={16 * s} /></div>
                  <span className="compare-label">x{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="import-options">
          <Field label="1. 読み込み先">
            <div className="radio-col">
              <label className="radio-item">
                <input type="radio" checked={o.destination === 'new'} onChange={() => set({ destination: 'new' })} /> 新規キャンバスとして開く
              </label>
              <label className={'radio-item' + (canAdd ? '' : ' disabled')}>
                <input type="radio" disabled={!canAdd} checked={o.destination === 'layer'} onChange={() => set({ destination: 'layer' })} />
                新しいレイヤーとして追加 ({canAdd ? `${n}/${MAX_LAYERS}` : `上限${MAX_LAYERS}枚`})
              </label>
              <label className="radio-item">
                <input type="radio" checked={o.destination === 'overwrite'} onChange={() => set({ destination: 'overwrite' })} /> 現在のレイヤーに上書き
              </label>
            </div>
          </Field>
          <Field label="2. リサイズ方式">
            <Segmented value={o.fit} onChange={v => set({ fit: v })} options={[
              { value: 'contain', label: '収める' }, { value: 'cover', label: '中央切抜' }, { value: 'stretch', label: '引き伸ばす' }
            ]} />
          </Field>
          <Field label="3. 補間方式">
            <Segmented value={o.interpolation} onChange={v => set({ interpolation: v })} options={[
              { value: 'nearest', label: 'ニアレストネイバー' }, { value: 'bilinear', label: 'バイリニア' }
            ]} />
          </Field>
          <Field label="4. 透過処理">
            <label className="radio-item">
              <input type="checkbox" checked={o.binarize} onChange={e => set({ binarize: e.target.checked })} /> しきい値でくっきり二値化
            </label>
            <label className={'slider-field' + (o.binarize ? '' : ' disabled')}>
              <div className="slider-head"><span>しきい値</span><span className="mono">{o.threshold}</span></div>
              <input type="range" min={1} max={254} value={o.threshold} disabled={!o.binarize} onChange={e => set({ threshold: Number(e.target.value) })} />
            </label>
          </Field>
          <Field label="5. 減色">
            <Segmented value={o.colorCount} onChange={v => set({ colorCount: v })} options={[
              { value: 0, label: 'なし' }, { value: 4, label: '4色' }, { value: 8, label: '8色' }, { value: 16, label: '16色' }, { value: 32, label: '32色' }
            ]} />
          </Field>
          <Field label="6. パレット連動">
            <Segmented value={o.paletteLink} onChange={v => set({ paletteLink: v })} options={[
              { value: 'none', label: 'そのまま' }, { value: 'replace', label: '置換' }, { value: 'append', label: '追加' }
            ]} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
