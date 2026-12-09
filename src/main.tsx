import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createEditorApp } from './container';
import { registerServiceWorker } from './infrastructure/pwa/registerServiceWorker';
import { App } from './presentation/App';
import { EditorProvider } from './presentation/EditorContext';
import './presentation/styles/app.css';

const app = createEditorApp();
app.start();
// 閉じる・リロード・タブ切替の直前に未保存分を書き込む
window.addEventListener('pagehide', () => app.project.flushAutosave());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') app.project.flushAutosave();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EditorProvider app={app}>
      <App />
    </EditorProvider>
  </StrictMode>
);

registerServiceWorker(import.meta.env.PROD);
