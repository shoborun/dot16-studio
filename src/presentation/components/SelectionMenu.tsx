import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ActionId } from '../../application/actions';
import { useEditor } from '../EditorContext';
import { Icon, type IconName } from '../icons';
import { KeyBadge } from './KeyBadge';

type Entry = { label: string; icon: IconName; run: () => void; shortcut?: ActionId; disabled?: boolean } | 'sep';

/** 選択範囲を右クリックしたときのメニュー */
export function SelectionMenu({ x, y, onClose }: { x: number; y: number; onClose: () => void }) {
  const app = useEditor();
  const { store, clipboard, adjust, shortcuts, save } = app;
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });

  // 画面からはみ出さない位置に調整
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({
      x: Math.min(x, window.innerWidth - r.width - 4),
      y: Math.min(y, window.innerHeight - r.height - 4)
    });
  }, [x, y]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', onClose, true);
    window.addEventListener('blur', onClose);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', onClose, true);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);

  const entries: Entry[] = [
    { label: 'コピー', icon: 'copy', shortcut: 'copy', run: () => clipboard.copy(false) },
    { label: '切り取り', icon: 'cut', shortcut: 'cut', run: () => clipboard.copy(true) },
    { label: '貼り付け', icon: 'paste', shortcut: 'paste', run: () => clipboard.paste(), disabled: !store.clipboard },
    { label: '削除', icon: 'trash', shortcut: 'deleteSelection', run: () => clipboard.deleteSelection() },
    'sep',
    { label: '左右反転', icon: 'flipH', run: () => clipboard.transformSelection('flipH') },
    { label: '上下反転', icon: 'flipV', run: () => clipboard.transformSelection('flipV') },
    { label: '右に 90° 回転', icon: 'rotateCW', run: () => clipboard.transformSelection('rotateCW') },
    { label: '左に 90° 回転', icon: 'rotateCCW', run: () => clipboard.transformSelection('rotateCCW') },
    'sep',
    { label: '色相・彩度・明度…', icon: 'sliders', run: () => { clipboard.commitKeepingSelection(); adjust.open('hsl'); } },
    { label: 'グラデーション色彩変更…', icon: 'gradient', run: () => { clipboard.commitKeepingSelection(); adjust.open('gradient'); } },
    'sep',
    { label: 'PNG としてクリップボードにコピー', icon: 'image', run: () => void save.copySelectionImage() },
    { label: '選択解除', icon: 'deselect', shortcut: 'deselect', run: () => clipboard.deselect() }
  ];

  return (
    <div className="context-menu" ref={ref} style={{ left: pos.x, top: pos.y }} role="menu" onContextMenu={e => e.preventDefault()}>
      {entries.map((e, i) =>
        e === 'sep' ? (
          <div key={i} className="menu-sep" />
        ) : (
          <button
            key={i}
            type="button"
            role="menuitem"
            className="menu-item"
            disabled={e.disabled}
            onClick={() => { onClose(); e.run(); }}
          >
            <span className="menu-icon"><Icon name={e.icon} /></span>
            <span className="menu-label">{e.label}</span>
            {e.shortcut && <KeyBadge combo={shortcuts.bindingOf(e.shortcut)} />}
          </button>
        )
      )}
    </div>
  );
}
