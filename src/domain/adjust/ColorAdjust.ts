import { Color, type Rgb } from '../color/Color';
import type { PixelMask } from '../geometry/Geometry';
import type { PixelBuffer } from '../pixel/PixelBuffer';

export interface HslParams {
  hue: number;        // -180 .. 180
  saturation: number; // -100 .. 100
  lightness: number;  // -100 .. 100
}

export const NEUTRAL_HSL: HslParams = { hue: 0, saturation: 0, lightness: 0 };

/** 色調補正（不透明ピクセルのみ対象） */
export class ColorAdjust {
  static map(src: PixelBuffer, mask: PixelMask, fn: (r: number, g: number, b: number) => Rgb): PixelBuffer {
    const out = src.clone();
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        if (!mask(x, y)) continue;
        const o = src.offset(x, y);
        if (src.data[o + 3] === 0) continue;
        const [r, g, b] = fn(src.data[o], src.data[o + 1], src.data[o + 2]);
        out.data[o] = r;
        out.data[o + 1] = g;
        out.data[o + 2] = b;
      }
    }
    return out;
  }

  static hsl(src: PixelBuffer, p: HslParams, mask: PixelMask): PixelBuffer {
    if (p.hue === 0 && p.saturation === 0 && p.lightness === 0) return src.clone();
    return ColorAdjust.map(src, mask, (r, g, b) => {
      const [h, s, l] = Color.rgbToHsl(r, g, b);
      return Color.hslToRgb(h + p.hue, s + p.saturation, l + p.lightness);
    });
  }

  static grayscale(src: PixelBuffer, mask: PixelMask): PixelBuffer {
    return ColorAdjust.map(src, mask, (r, g, b) => {
      const v = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      return [v, v, v];
    });
  }

  static invert(src: PixelBuffer, mask: PixelMask): PixelBuffer {
    return ColorAdjust.map(src, mask, (r, g, b) => [255 - r, 255 - g, 255 - b]);
  }
}
