import { useRef, useState } from 'react';
import { useEditor } from '../EditorContext';

/** メニューバー中央のプロジェクト名（保存・書き出し時のファイル名にも使用） */
export function ProjectNameField() {
  const { store, project } = useEditor();
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  const targetsLabel = [store.saveTargets.project?.name, store.saveTargets.image?.name].filter(Boolean).join('、');

  const commit = () => {
    if (draft !== null && !cancelled.current) project.setProjectName(draft);
    cancelled.current = false;
    setDraft(null);
  };

  return (
    <div className="project-name">
      <input
        className="project-name-input"
        value={draft ?? store.projectName}
        maxLength={60}
        spellCheck={false}
        title={targetsLabel ? `Ctrl+S の上書き先: ${targetsLabel}` : 'プロジェクト名（保存・書き出しのファイル名になります）'}
        aria-label="プロジェクト名"
        placeholder="プロジェクト名"
        onChange={e => setDraft(e.target.value)}
        onFocus={e => e.target.select()}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') { cancelled.current = true; (e.target as HTMLInputElement).blur(); }
        }}
      />
      {store.dirty && <span className="dirty-mark" title="未保存の変更があります">●</span>}
    </div>
  );
}
