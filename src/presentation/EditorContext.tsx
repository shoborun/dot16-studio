import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import type { EditorApp } from '../application/EditorApp';
import type { Observable } from '../application/Observable';

const EditorContext = createContext<EditorApp | null>(null);

export function EditorProvider({ app, children }: { app: EditorApp; children: ReactNode }) {
  return <EditorContext.Provider value={app}>{children}</EditorContext.Provider>;
}

/** Observable の変更で再描画させ、現在のバージョン番号を返す */
export function useObservable(obs: Observable): number {
  return useSyncExternalStore(obs.subscribe, obs.getVersion);
}

/** EditorApp を取得し、ストアの変更を購読する */
export function useEditor(): EditorApp {
  const app = useContext(EditorContext);
  if (!app) throw new Error('EditorProvider is missing');
  useObservable(app.store);
  return app;
}
