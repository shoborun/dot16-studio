/** アクセントの濃さ(0-100)から CSS 変数を生成 */
export class AccentTheme {
  private static readonly LIGHT = 150; // 0 のときのグレー値
  private static readonly DARK = 20;   // 100 のときのグレー値

  static gray(strength: number): number {
    const t = Math.max(0, Math.min(100, strength)) / 100;
    return Math.round(AccentTheme.LIGHT + (AccentTheme.DARK - AccentTheme.LIGHT) * t);
  }

  static apply(strength: number, root: HTMLElement = document.documentElement): void {
    const g = AccentTheme.gray(strength);
    const hover = Math.max(0, g - 14);
    const hex = (v: number) => '#' + v.toString(16).padStart(2, '0').repeat(3);
    root.style.setProperty('--accent', hex(g));
    root.style.setProperty('--accent-hover', hex(hover));
    root.style.setProperty('--accent-soft', `rgba(${g}, ${g}, ${g}, 0.12)`);
    root.style.setProperty('--accent-ring', `rgba(${g}, ${g}, ${g}, 0.35)`);
  }
}
