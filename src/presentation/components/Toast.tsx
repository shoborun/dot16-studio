import { useEffect, useState } from 'react';
import { useEditor, useObservable } from '../EditorContext';

export function Toast() {
  const { notifier } = useEditor();
  const seq = useObservable(notifier);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (notifier.seq === 0) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 2200);
    return () => window.clearTimeout(id);
  }, [seq, notifier]);

  return <div className={'toast' + (visible ? ' show' : '')} role="status">{notifier.message}</div>;
}
