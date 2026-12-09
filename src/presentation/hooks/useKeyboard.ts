import { useEffect } from 'react';
import { KeyCombo } from '../../application/actions';
import type { EditorApp } from '../../application/EditorApp';

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

/** グローバルなキーボード操作（ショートカット・Alt スポイト・貼り付け移動） */
export function useKeyboard(app: EditorApp): void {
  useEffect(() => {
    const { store, shortcuts, clipboard, adjust, view, actions } = app;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault();
        view.setAltDown(true);
      }

      // ショートカットのキー入力待ち
      if (shortcuts.capturing) {
        e.preventDefault();
        if (e.key === 'Escape') { shortcuts.stopCapture(); return; }
        if (e.key === 'Backspace' || e.key === 'Delete') { shortcuts.assign(null); return; }
        const combo = KeyCombo.from(e);
        if (combo) shortcuts.assign(combo);
        return;
      }

      if (isTyping(e.target)) return;

      if (e.key === 'Escape') {
        if (store.modal) {
          if (store.modal === 'import') app.importer.close();
          else store.closeModal();
          return;
        }
        if (store.adjustPanel) { adjust.cancel(); return; }
        if (store.floating) { clipboard.cancelFloating(); return; }
        if (store.selection) { clipboard.deselect(); return; }
      }

      if (store.modal) return;

      // 選択範囲・移動中の画像は矢印キーで 1px ずつ動かせる（修飾キーなし）
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
      };
      const m = moves[e.key];
      if (m && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && clipboard.nudge(m[0], m[1])) {
        e.preventDefault();
        return;
      }
      if (e.key === 'Enter' && store.floating) { e.preventDefault(); clipboard.commitFloating(); return; }

      const combo = KeyCombo.from(e);
      if (!combo) return;
      const id = shortcuts.match(combo);
      if (id) {
        e.preventDefault();
        actions.run(id);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault();
        view.setAltDown(false);
      }
    };
    const onBlur = () => view.setAltDown(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [app]);
}
