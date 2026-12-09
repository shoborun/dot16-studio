import { Color } from '../color/Color';
import type { PixelMask, Point } from '../geometry/Geometry';
import type { PixelBuffer } from '../pixel/PixelBuffer';

/**
 * points    : キャンバス上に置いた色の点の間を滑らかに補間
 * linear    : 始点→終点の方向に色を並べる
 * luminance : 元の明るさに応じて色を割り当てる（グラデーションマップ）
 */
export type GradientMode = 'points' | 'linear' | 'luminance';

export interface GradientStop {
  id: number;
  color: string;
  /** points モードでの位置（ピクセル座標） */
  x: number;
  y: number;
}

export interface GradientParams {
  mode: GradientMode;
  stops: readonly GradientStop[];
  start: Point;
  end: Point;
  /** 0-1: 元の色との混ぜ具合 */
  strength: number;
}

interface HueSat {
  h: number; // 0-360
  s: number; // 0-100
}

const GRAY_THRESHOLD = 2;

/**
 * グラデーションによる色彩変更。
 * 元ピクセルの明度(L)はそのまま残し、色相(H)と彩度(S)だけをグラデーションの値に置き換える。
 */
export class GradientRecolor {
  static apply(src: PixelBuffer, p: GradientParams, mask: PixelMask): PixelBuffer {
    const out = src.clone();
    if (p.stops.length === 0) return out;
    const stops = p.stops.map(s => GradientRecolor.toHueSat(s.color));

    // luminance モード用: 対象ピクセルの明度範囲
    let minL = 100;
    let maxL = 0;
    if (p.mode === 'luminance') {
      GradientRecolor.forTargets(src, mask, (_x, _y, r, g, b) => {
        const l = Color.rgbToHsl(r, g, b)[2];
        if (l < minL) minL = l;
        if (l > maxL) maxL = l;
      });
    }

    GradientRecolor.forTargets(src, mask, (x, y, r, g, b, o) => {
      const [, , l] = Color.rgbToHsl(r, g, b);
      let target: HueSat;
      if (p.mode === 'points') {
        target = GradientRecolor.samplePoints(p.stops, stops, x, y);
      } else {
        const t = p.mode === 'linear'
          ? GradientRecolor.project(p.start, p.end, x, y)
          : (maxL > minL ? (l - minL) / (maxL - minL) : 0.5);
        target = GradientRecolor.sampleStops(stops, t);
      }
      const [nr, ng, nb] = Color.hslToRgb(target.h, target.s, l);
      const k = p.strength;
      out.data[o] = Math.round(r + (nr - r) * k);
      out.data[o + 1] = Math.round(g + (ng - g) * k);
      out.data[o + 2] = Math.round(b + (nb - b) * k);
    });
    return out;
  }

  /** 均等に並んだ stops から位置 t(0-1) の色相・彩度を求める */
  static sampleStops(stops: readonly HueSat[], t: number): HueSat {
    if (stops.length === 1) return stops[0];
    const pos = Math.max(0, Math.min(1, t)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(pos));
    return GradientRecolor.mix(stops[i], stops[i + 1], pos - i);
  }

  /** 逆距離加重で点の色を補間（色相は円周上で平均） */
  static samplePoints(points: readonly GradientStop[], hs: readonly HueSat[], x: number, y: number): HueSat {
    let sx = 0, sy = 0, ss = 0, sw = 0;
    for (let i = 0; i < points.length; i++) {
      const d2 = (points[i].x - x) ** 2 + (points[i].y - y) ** 2;
      if (d2 === 0) return hs[i];
      const w = 1 / (d2 * d2); // 距離の 4 乗で、点の近くは点の色がはっきり出る
      const rad = (hs[i].h * Math.PI) / 180;
      const chroma = hs[i].s > GRAY_THRESHOLD ? 1 : 0;
      sx += Math.cos(rad) * w * chroma;
      sy += Math.sin(rad) * w * chroma;
      ss += hs[i].s * w;
      sw += w;
    }
    const h = ((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360;
    return { h, s: ss / sw };
  }

  /** 線分 start→end 上への射影位置（0-1） */
  static project(start: Point, end: Point, x: number, y: number): number {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return 0;
    return ((x - start[0]) * dx + (y - start[1]) * dy) / len2;
  }

  /** 色相は近い方向に回して補間。無彩色側は相手の色相を使う */
  private static mix(a: HueSat, b: HueSat, t: number): HueSat {
    let ha = a.h;
    let hb = b.h;
    if (a.s <= GRAY_THRESHOLD) ha = hb;
    if (b.s <= GRAY_THRESHOLD) hb = ha;
    let d = hb - ha;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return { h: (ha + d * t + 360) % 360, s: a.s + (b.s - a.s) * t };
  }

  private static toHueSat(hex: string): HueSat {
    const [r, g, b] = Color.hexToRgba(hex);
    const [h, s] = Color.rgbToHsl(r, g, b);
    return { h, s };
  }

  private static forTargets(
    src: PixelBuffer,
    mask: PixelMask,
    fn: (x: number, y: number, r: number, g: number, b: number, offset: number) => void
  ): void {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        if (!mask(x, y)) continue;
        const o = src.offset(x, y);
        if (src.data[o + 3] === 0) continue;
        fn(x, y, src.data[o], src.data[o + 1], src.data[o + 2], o);
      }
    }
  }
}
