import { useEffect, useState } from 'react';
import { DEFAULT_PROJECT_NAME } from '../application/EditorStore';
import { useEditor } from './EditorContext';
import { AdjustPanel } from './components/AdjustPanel';
import { CanvasStage } from './components/CanvasStage';
import { ColorPanel } from './components/ColorPanel';
import { LayerPanel } from './components/LayerPanel';
import { MenuBar } from './components/MenuBar';
import { MobileToolbar, type Drawer } from './components/MobileToolbar';
import { PreviewPanel } from './components/PreviewPanel';
import { Toast } from './components/Toast';
import { ToolPanel } from './components/ToolPanel';
import { ConfirmModal } from './components/modals/ConfirmModal';
import { ExportModal } from './components/modals/ExportModal';
import { ImportModal } from './components/modals/ImportModal';
import { SaveModal } from './components/modals/SaveModal';
import { ShortcutModal } from './components/modals/ShortcutModal';
import { useKeyboard } from './hooks/useKeyboard';
import { AccentTheme } from './theme';

export function App() {
  const app = useEditor();
  const { store } = app;
  useKeyboard(app);
  // 幅の狭い画面で引き出すパネル（広い画面では使われない）
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const toggle = (d: Drawer) => setDrawer(cur => (cur === d ? null : d));

  const accent = store.view.accentStrength;
  useEffect(() => AccentTheme.apply(accent), [accent]);

  // 未編集の初期状態では検索結果向けの説明的なタイトルを保つ
  const untouched = store.projectName === DEFAULT_PROJECT_NAME && !store.dirty && store.document.isEmpty;
  const title = untouched
    ? 'Dot16 Studio - x16 ピクセルアート エディタ｜無料ウェブアプリ'
    : `${store.dirty ? '● ' : ''}${store.projectName} - Dot16 Studio`;
  useEffect(() => { document.title = title; }, [title]);

  return (
    <div className={'app-shell' + (drawer ? ` drawer-${drawer}` : '')}>
      <MenuBar onToggleDrawer={() => toggle('left')} />
      <div className="workspace">
        <aside className="sidebar sidebar-left">
          <PreviewPanel />
          <LayerPanel />
        </aside>
        <CanvasStage />
        <aside className="sidebar sidebar-right">
          <ToolPanel />
          <AdjustPanel />
          <ColorPanel />
        </aside>
        <div className="drawer-backdrop" onClick={() => setDrawer(null)} />
      </div>
      <MobileToolbar onOpen={toggle} />
      {store.modal === 'import' && <ImportModal />}
      {store.modal === 'export' && <ExportModal />}
      {store.modal === 'shortcuts' && <ShortcutModal />}
      {store.modal === 'confirm' && <ConfirmModal />}
      {store.modal === 'save' && <SaveModal />}
      <Toast />
    </div>
  );
}
