export type Rgba = [number, number, number, number];
export type Rgb = [number, number, number];

export const TRANSPARENT: Readonly<Rgba> = [0, 0, 0, 0];

const HEX_RE = /^#[0-9a-f]{6}$/i;

const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);

/** 色の変換・比較を扱う値オブジェクト的ユーティリティ */
export class Color {
  static isHex(value: unknown): value is string {
    return typeof value === 'string' && HEX_RE.test(value);
  }

  /** "#abc123" / "abc123" を受け付け、小文字の "#rrggbb" に正規化する */
  static normalizeHex(input: string): string | null {
    let v = input.trim();
    if (!v.startsWith('#')) v = '#' + v;
    return HEX_RE.test(v) ? v.toLowerCase() : null;
  }

  static hexToRgba(hex: string): Rgba {
    if (!HEX_RE.test(hex)) return [0, 0, 0, 255];
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
      255
    ];
  }

  static rgbToHex(r: number, g: number, b: number): string {
    const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return '#' + h(r) + h(g) + h(b);
  }

  static rgbToHsl(r: number, g: number, b: number): Rgb {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [h * 360, s * 100, l * 100];
  }

  static hslToRgb(h: number, s: number, l: number): Rgb {
    const hh = (((h % 360) + 360) % 360) / 360;
    const ss = clamp(s, 0, 100) / 100;
    const ll = clamp(l, 0, 100) / 100;
    if (ss === 0) {
      const v = Math.round(ll * 255);
      return [v, v, v];
    }
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const hue2rgb = (t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [
      Math.round(hue2rgb(hh + 1 / 3) * 255),
      Math.round(hue2rgb(hh) * 255),
      Math.round(hue2rgb(hh - 1 / 3) * 255)
    ];
  }

  /** HSV: h 0-360, s 0-100, v 0-100 */
  static rgbToHsv(r: number, g: number, b: number): Rgb {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [h, max === 0 ? 0 : (d / max) * 100, max * 100];
  }

  static hsvToRgb(h: number, s: number, v: number): Rgb {
    const hh = (((h % 360) + 360) % 360) / 60;
    const ss = clamp(s, 0, 100) / 100;
    const vv = clamp(v, 0, 100) / 100;
    const c = vv * ss;
    const x = c * (1 - Math.abs((hh % 2) - 1));
    const m = vv - c;
    const [r, g, b] =
      hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] :
      hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  static equals(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
    return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  }

  /** 両方が不透明で、RGB のマンハッタン距離が tolerance 未満なら「同系色」 */
  static similar(a: ArrayLike<number>, b: ArrayLike<number>, tolerance = 36): boolean {
    return a[3] > 0 && b[3] > 0 &&
      Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < tolerance;
  }

  static clamp = clamp;
}
