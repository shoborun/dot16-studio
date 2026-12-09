import { Color } from '../color/Color';

export const PALETTE_PRESETS = {
  pico8: {
    label: 'PICO-8 (16色)',
    colors: ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
      '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa']
  },
  mono: {
    label: 'モノクロ (8色)',
    colors: ['#000000', '#262626', '#4d4d4d', '#737373', '#999999', '#bfbfbf', '#e0e0e0', '#ffffff']
  },
  classic4: {
    label: 'クラシック4色',
    colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f']
  },
  retro: {
    label: 'レトロ (16色)',
    colors: ['#111111', '#ffffff', '#d9381e', '#ff9900', '#ffe600', '#33b249', '#0099cc', '#3b4cca',
      '#9933cc', '#ff66aa', '#8b5a2b', '#d2b48c', '#666666', '#aaaaaa', '#224466', '#66cc99']
  }
} as const;

export type PresetKey = keyof typeof PALETTE_PRESETS;
export const CUSTOM_PALETTE_KEY = 'custom';

/** 不変なパレット。変更操作は新しいインスタンスを返す */
export class Palette {
  private constructor(readonly key: string, readonly colors: readonly string[]) {}

  static isPresetKey(key: string): key is PresetKey {
    return Object.prototype.hasOwnProperty.call(PALETTE_PRESETS, key);
  }

  static preset(key: PresetKey): Palette {
    return new Palette(key, [...PALETTE_PRESETS[key].colors]);
  }

  static custom(colors: readonly string[]): Palette {
    const valid = colors.map(c => Color.normalizeHex(c)).filter((c): c is string => c !== null);
    return new Palette(CUSTOM_PALETTE_KEY, Array.from(new Set(valid)));
  }

  static restore(key: string, colors: readonly string[]): Palette {
    if (Palette.isPresetKey(key)) {
      const p = Palette.preset(key);
      const same = p.colors.length === colors.length && p.colors.every((c, i) => c === colors[i]);
      if (same) return p;
    }
    return Palette.custom(colors);
  }

  get isCustom(): boolean {
    return this.key === CUSTOM_PALETTE_KEY;
  }

  includes(hex: string): boolean {
    return this.colors.includes(hex.toLowerCase());
  }

  add(hex: string): Palette {
    return this.includes(hex) ? this : Palette.custom([...this.colors, hex]);
  }

  addAll(list: readonly string[]): Palette {
    return Palette.custom([...this.colors, ...list]);
  }

  remove(hex: string): Palette {
    if (this.colors.length <= 1 || !this.includes(hex)) return this;
    return Palette.custom(this.colors.filter(c => c !== hex.toLowerCase()));
  }

  move(from: number, to: number): Palette {
    if (from === to || from < 0 || from >= this.colors.length) return this;
    const list = [...this.colors];
    const [item] = list.splice(from, 1);
    list.splice(Math.max(0, Math.min(to, list.length)), 0, item);
    return Palette.custom(list);
  }
}
