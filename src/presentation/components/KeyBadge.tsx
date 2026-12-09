const KEY_LABELS: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Shift: '⇧',
  Enter: '↵',
  Escape: 'Esc',
  Delete: 'Del',
  Space: '␣'
};

/** "Ctrl+Shift+Z" をキーキャップ風のバッジで表示 */
export function KeyBadge({ combo }: { combo: string }) {
  if (!combo) return null;
  return (
    <span className="kbd-group" aria-label={combo}>
      {combo.split('+').map((k, i) => (
        <kbd key={i} className="kbd">{KEY_LABELS[k] ?? k}</kbd>
      ))}
    </span>
  );
}
