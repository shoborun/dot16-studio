import { Color, type Rgb } from '../color/Color';
import type { PixelBuffer } from '../pixel/PixelBuffer';

/** メディアンカット法による減色・パレット抽出 */
export class ColorReduction {
  static medianCut(colors: Rgb[], maxCount: number): string[] {
    if (colors.length === 0) return [];
    let buckets: Rgb[][] = [colors];
    while (buckets.length < maxCount) {
      let bestIdx = -1;
      let bestRange = -1;
      let bestChan = 0;
      buckets.forEach((b, i) => {
        if (b.length <= 1) return;
        for (let c = 0; c < 3; c++) {
          let mn = 255;
          let mx = 0;
          for (const p of b) {
            if (p[c] < mn) mn = p[c];
            if (p[c] > mx) mx = p[c];
          }
          if (mx - mn > bestRange) {
            bestRange = mx - mn;
            bestIdx = i;
            bestChan = c;
          }
        }
      });
      if (bestIdx === -1 || bestRange === 0) break;
      const target = buckets[bestIdx];
      buckets = buckets.filter((_, i) => i !== bestIdx);
      const sorted = [...target].sort((a, b) => a[bestChan] - b[bestChan]);
      const mid = Math.floor(sorted.length / 2);
      buckets.push(sorted.slice(0, mid), sorted.slice(mid));
    }
    return buckets.map(b => {
      let r = 0, g = 0, bl = 0;
      for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; }
      return Color.rgbToHex(r / b.length, g / b.length, bl / b.length);
    });
  }

  static binarizeAlpha(src: PixelBuffer, threshold: number): PixelBuffer {
    const out = src.clone();
    const d = out.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] >= threshold) d[i + 3] = 255;
      else d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0;
    }
    return out;
  }

  static quantize(src: PixelBuffer, count: number): PixelBuffer {
    const out = src.clone();
    const d = out.data;
    const visible: Rgb[] = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) visible.push([d[i], d[i + 1], d[i + 2]]);
    if (visible.length === 0) return out;
    const pal = ColorReduction.medianCut(visible, count).map(h => Color.hexToRgba(h));
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let best = pal[0];
      let bd = Infinity;
      for (const c of pal) {
        const dist = (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2;
        if (dist < bd) { bd = dist; best = c; }
      }
      d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2];
    }
    return out;
  }

  static uniqueColors(src: PixelBuffer, minAlpha = 1): string[] {
    const set = new Set<string>();
    const d = src.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] >= minAlpha) set.add(Color.rgbToHex(d[i], d[i + 1], d[i + 2]));
    }
    return Array.from(set);
  }

  /** 画像からパレットを抽出: 32 色以下ならそのまま、超えたら 16 色に減色 */
  static extractPalette(src: PixelBuffer): string[] {
    const uniq = ColorReduction.uniqueColors(src, 128);
    if (uniq.length <= 32) return uniq;
    const all: Rgb[] = [];
    const d = src.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 128) all.push([d[i], d[i + 1], d[i + 2]]);
    return ColorReduction.medianCut(all, 16);
  }
}
