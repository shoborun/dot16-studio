import { Color } from '../color/Color';
import type { PixelMask, Point } from '../geometry/Geometry';
import { Triangulation, type Segment, type Triangle } from '../geometry/Triangulation';
import type { PixelBuffer } from '../pixel/PixelBuffer';

/**
 * points    : キャンバス上に置いた点どうしを直線で結んだ面（三角形）の中で補間（エリア型）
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

/** エリア型の補間に使う下準備（点の重複を除き、三角形分割しておく） */
interface AreaModel {
  points: Point[];
  /** 色相は番号順に「近い向き」でつないだ連続値（360 を超えることがある） */
  colors: HueSat[];
  triangles: Triangle[];
  /** 三角形の外側で使う辺（外周、または一直線に並んだ点をつなぐ線） */
  outline: Segment[];
}

/**
 * グラデーションによる色彩変更。
 * 元ピクセルの明度(L)はそのまま残し、色相(H)と彩度(S)だけをグラデーションの値に置き換える。
 */
export class GradientRecolor {
  static apply(src: PixelBuffer, p: GradientParams, mask: PixelMask): PixelBuffer {
    const out = src.clone();
    if (p.stops.length === 0) return out;
    const stops = p.stops.map(s => GradientRecolor.toHueSat(s.color));
    const area = p.mode === 'points' ? GradientRecolor.buildArea(p.stops) : null;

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
      if (area) {
        target = GradientRecolor.sampleArea(area, [x, y]);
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

  /** オーバーレイ表示用: エリア型で点どうしを結ぶ線（ストップ番号の組） */
  static areaLinks(stops: readonly GradientStop[]): Segment[] {
    const m = GradientRecolor.buildArea(stops);
    const links = m.triangles.length > 0 ? Triangulation.edges(m.triangles) : m.outline;
    // 重複を除いた点の番号 → 元のストップの番号に戻す
    const index = m.points.map(pt => stops.findIndex(s => s.x === pt[0] && s.y === pt[1]));
    return links.map(([a, b]) => [index[a], index[b]] as const);
  }

  private static buildArea(stops: readonly GradientStop[]): AreaModel {
    // 色相を番号順に連続値へ展開（1→2→3… と近い向きに回る）。無彩色は隣の色の色相を借りる
    const hs = stops.map(s => GradientRecolor.toHueSat(s.color));
    const chromatic = hs.map(c => c.s > GRAY_THRESHOLD);
    const firstChroma = chromatic.indexOf(true);
    let prev = firstChroma >= 0 ? hs[firstChroma].h : 0;
    const unwrapped = hs.map((c, i) => {
      if (!chromatic[i]) return prev;
      let d = c.h - (((prev % 360) + 360) % 360);
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      prev = prev + d;
      return prev;
    });
    // 同じ位置に置かれた点は先に置いたものを使う
    const points: Point[] = [];
    const colors: HueSat[] = [];
    stops.forEach((s, i) => {
      if (points.some(p => p[0] === s.x && p[1] === s.y)) return;
      points.push([s.x, s.y]);
      colors.push({ h: unwrapped[i], s: hs[i].s });
    });
    const triangles = Triangulation.delaunay(points);
    let outline: Segment[];
    if (triangles.length > 0) {
      outline = Triangulation.boundary(triangles);
    } else {
      // 2 点、または一直線に並んだ点: 並び順につないだ折れ線
      const [a, b] = GradientRecolor.farthestPair(points);
      const dx = points[b][0] - points[a][0];
      const dy = points[b][1] - points[a][1];
      const order = points.map((_, i) => i)
        .sort((i, j) => (points[i][0] * dx + points[i][1] * dy) - (points[j][0] * dx + points[j][1] * dy));
      outline = order.slice(1).map((v, i) => [order[i], v] as const);
    }
    return { points, colors, triangles, outline };
  }

  /** 三角形の中は重心座標で、外側は最も近い辺の上で補間する */
  private static sampleArea(m: AreaModel, p: Point): HueSat {
    if (m.points.length === 1) return GradientRecolor.normalize(m.colors[0]);
    for (const t of m.triangles) {
      const w = Triangulation.barycentric(p, m.points[t.a], m.points[t.b], m.points[t.c]);
      if (w && w[0] >= -1e-9 && w[1] >= -1e-9 && w[2] >= -1e-9) {
        return GradientRecolor.blend([m.colors[t.a], m.colors[t.b], m.colors[t.c]], w);
      }
    }
    let best: { seg: Segment; t: number; d2: number } | null = null;
    for (const seg of m.outline) {
      const r = Triangulation.closestOnSegment(p, m.points[seg[0]], m.points[seg[1]]);
      if (!best || r.d2 < best.d2) best = { seg, ...r };
    }
    return best
      ? GradientRecolor.blend([m.colors[best.seg[0]], m.colors[best.seg[1]]], [1 - best.t, best.t])
      : GradientRecolor.normalize(m.colors[0]);
  }

  /** 展開済みの色相・彩度を重みで線形に混ぜる（三角形の中・辺の上で連続） */
  private static blend(cs: readonly HueSat[], w: readonly number[]): HueSat {
    let h = 0, sat = 0;
    cs.forEach((c, i) => {
      h += c.h * w[i];
      sat += c.s * w[i];
    });
    return GradientRecolor.normalize({ h, s: sat });
  }

  private static normalize(c: HueSat): HueSat {
    return { h: ((c.h % 360) + 360) % 360, s: Math.max(0, Math.min(100, c.s)) };
  }

  private static farthestPair(points: readonly Point[]): [number, number] {
    let best: [number, number] = [0, points.length - 1];
    let bd = -1;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const d = (points[i][0] - points[j][0]) ** 2 + (points[i][1] - points[j][1]) ** 2;
        if (d > bd) { bd = d; best = [i, j]; }
      }
    }
    return best;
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
