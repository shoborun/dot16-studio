/** 保存・エクスポートのダイアログで使うプロジェクト名の入力欄 */
export function ProjectNameRow({ value, onChange, disabled }: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="field">
      <span className="field-label">プロジェクト名</span>
      <input
        type="text"
        className="text-input"
        value={value}
        maxLength={60}
        spellCheck={false}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        onFocus={e => e.target.select()}
      />
    </label>
  );
}
