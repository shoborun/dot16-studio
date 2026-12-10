import { useEffect, useRef, useState } from 'react';
import type { ActionId } from '../../application/actions';
import { useEditor } from '../EditorContext';
import { Icon, type IconName } from '../icons';
import { KeyBadge } from './KeyBadge';
import { ProjectNameField } from './ProjectNameField';
import { ZoomControl } from './ZoomControl';

type MenuEntry =
  | { kind: 'item'; id: ActionId; label: string; icon: IconName; danger?: boolean; toggle?: boolean }
  | { kind: 'heading'; label: string }
  | { kind: 'sep' }
  | { kind: 'accent' };

interface MenuDef {
  label: string;
  wide?: boolean;
  entries: MenuEntry[];
}

const item = (id: ActionId, label: string, icon: IconName, opts: { danger?: boolean; toggle?: boolean } = {}): MenuEntry =>
  ({ kind: 'item', id, label, icon, ...opts });
const heading = (label: string): MenuEntry => ({ kind: 'heading', label });
const SEP: MenuEntry = { kind: 'sep' };

const MENUS: MenuDef[] = [
  {
    label: 'ファイル',
    entries: [
      item('new', '新規作成', 'fileNew'),
      item('openProject', 'プロジェクトを開く…', 'folder'),
      item('openImage', '画像から開く…', 'image'),
      SEP,
      item('saveProject', '上書き保存', 'save'),
      item('saveProjectAs', '名前を付けて保存…', 'save'),
      heading('エクスポート'),
      item('exportPng', 'PNG…', 'export'),
      item('copyImage', 'クリップボードにコピー', 'copy'),
      SEP,
      item('resetAll', '全データ・設定をリセット', 'reset', { danger: true })
    ]
  },
  {
    label: '編集',
    entries: [
      item('undo', '元に戻す', 'undo'),
      item('redo', 'やり直し', 'redo'),
      SEP,
      item('cut', '切り取り', 'cut'),
      item('copy', 'コピー', 'copy'),
      item('paste', '貼り付け', 'paste'),
      SEP,
      item('selectAll', 'すべて選択', 'select'),
      item('deselect', '選択解除', 'deselect'),
      item('deleteSelection', '選択範囲を消去', 'clear'),
      SEP,
      item('clearLayer', 'アクティブレイヤーをクリア', 'trash', { danger: true })
    ]
  },
  {
    label: 'ツール',
    wide: true,
    entries: [
      heading('ツール'),
      item('move', 'マウス（選択・移動）', 'move', { toggle: true }),
      item('pen', 'ペン', 'pen', { toggle: true }),
      item('eraser', '消しゴム', 'eraser', { toggle: true }),
      item('bucket', 'バケツ', 'bucket', { toggle: true }),
      item('eyedropper', 'スポイト', 'eyedropper', { toggle: true }),
      item('line', '直線', 'line', { toggle: true }),
      heading('ミラー描画'),
      item('toggleMirrorH', '左右ミラー', 'mirrorH', { toggle: true }),
      item('toggleMirrorV', '上下ミラー', 'mirrorV', { toggle: true }),
      heading('ペンの太さ'),
      item('penSizeUp', '太くする', 'plus'),
      item('penSizeDown', '細くする', 'minus'),
      heading('レイヤー変形'),
      item('shiftLeft', '左へ 1px 移動', 'arrowLeft'),
      item('shiftRight', '右へ 1px 移動', 'arrowRight'),
      item('shiftUp', '上へ 1px 移動', 'arrowUp'),
      item('shiftDown', '下へ 1px 移動', 'arrowDown'),
      item('flipH', '左右反転', 'flipH'),
      item('flipV', '上下反転', 'flipV')
    ]
  },
  {
    label: '画像',
    entries: [
      heading('色調補正'),
      item('openHsl', '色相・彩度・明度…', 'sliders'),
      item('openGradient', 'グラデーション色彩変更…', 'gradient'),
      item('openAA', 'オートアンチエイリアシング…', 'sparkle'),
      heading('フィルタ'),
      item('grayscale', 'グレースケール化', 'contrast'),
      item('invert', '階調反転', 'invert')
    ]
  },
  {
    label: '表示',
    entries: [
      item('zoomIn', '拡大', 'plus'),
      item('zoomOut', '縮小', 'minus'),
      item('zoomFit', 'ウィンドウに合わせる', 'fit'),
      SEP,
      item('toggleGrid', 'ピクセルグリッド', 'grid', { toggle: true }),
      item('toggleGuide', '中央 8×8 ガイド', 'guide', { toggle: true }),
      item('togglePreviewValue', 'プレビューを明度だけで表示', 'contrast', { toggle: true }),
      SEP,
      { kind: 'accent' },
      SEP,
      item('openShortcuts', 'ショートカット設定…', 'keyboard')
    ]
  }
];

export function MenuBar({ onToggleDrawer }: { onToggleDrawer?: () => void }) {
  const { store, actions, view, shortcuts, document: docService } = useEditor();
  const [open, setOpen] = useState<number | null>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open === null) return;
    const onDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const runItem = (id: ActionId) => {
    setOpen(null);
    actions.run(id);
  };

  return (
    <header className="topbar" ref={barRef}>
      <div className="topbar-left">
        <button type="button" className="icon-btn drawer-toggle" title="レイヤー・プレビュー" aria-label="レイヤー・プレビューを開く" onClick={onToggleDrawer}>
          <Icon name="layers" />
        </button>
        <div className="brand">
          <img className="brand-mark" src="./icons/gem.png" width={16} height={16} alt="" aria-hidden="true" />
          <span className="brand-text">Dot16 Studio</span>
        </div>
        <nav className="menubar">
          {MENUS.map((menu, mi) => (
            <div key={menu.label} className={'menu-wrap' + (open === mi ? ' open' : '')}>
              <button
                type="button"
                className="menu-trigger"
                onClick={() => setOpen(open === mi ? null : mi)}
                onPointerEnter={() => { if (open !== null) setOpen(mi); }}
              >
                {menu.label}
              </button>
              {open === mi && (
                <div className={'menu-dropdown' + (menu.wide ? ' wide' : '')} role="menu">
                  {menu.entries.map((e, i) => {
                    if (e.kind === 'sep') return <div key={i} className="menu-sep" />;
                    if (e.kind === 'heading') return <div key={i} className="menu-heading">{e.label}</div>;
                    if (e.kind === 'accent') {
                      return (
                        <div key={i} className="menu-slider" onPointerDown={ev => ev.stopPropagation()}>
                          <div className="menu-slider-head">
                            <span className="menu-icon"><Icon name="palette" /></span>
                            <span className="menu-label">アクセントの濃さ</span>
                            <span className="mono menu-value">{store.view.accentStrength}</span>
                          </div>
                          <input
                            type="range" min={0} max={100}
                            value={store.view.accentStrength}
                            onChange={ev => view.setAccentStrength(Number(ev.target.value))}
                          />
                        </div>
                      );
                    }
                    const checked = e.toggle ? actions.isChecked(e.id) : false;
                    const cls = ['menu-item'];
                    if (e.danger) cls.push('danger');
                    if (checked) cls.push('checked');
                    return (
                      <button
                        key={i}
                        type="button"
                        role={e.toggle ? 'menuitemcheckbox' : 'menuitem'}
                        aria-checked={e.toggle ? !!checked : undefined}
                        className={cls.join(' ')}
                        disabled={!actions.isEnabled(e.id)}
                        onClick={() => runItem(e.id)}
                      >
                        <span className="menu-icon"><Icon name={e.icon} /></span>
                        <span className="menu-label">{e.label}</span>
                        {checked && <span className="menu-dot" aria-hidden="true" />}
                        <KeyBadge combo={shortcuts.bindingOf(e.id)} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>
      <ProjectNameField />
      <div className="topbar-right">
        <ZoomControl />
        <span className="topbar-sep" />
        <button type="button" className="icon-btn" title="元に戻す" disabled={!store.history.canUndo} onClick={() => docService.undo()}>
          <Icon name="undo" />
        </button>
        <button type="button" className="icon-btn" title="やり直し" disabled={!store.history.canRedo} onClick={() => docService.redo()}>
          <Icon name="redo" />
        </button>
      </div>
    </header>
  );
}
