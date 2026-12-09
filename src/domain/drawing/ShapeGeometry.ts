import { GRID } from '../constants';
import type { Point } from '../geometry/Geometry';

export interface LineResult {
  points: Point[];
  info: string;
}

export interface Symmetry {
  horizontal: boolean;
  vertical: boolean;
}

export class ShapeGeometry {
  /**
   * 均等直線: 斜め線の各段のピクセル数を必ず揃える（3,2,3,2 のようなガタつきを出さない）
   */
  static equalStepLine(x0: number, y0: number, x1: number, y1: number): LineResult {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;

    if (adx === 0 && ady === 0) return { points: [[x0, y0]], info: '1px' };

    if (ady === 0) {
      const pts: Point[] = [];
      for (let i = 0; i <= adx; i++) pts.push([x0 + i * sx, y0]);
      return { points: pts, info: `水平 ${pts.length}px` };
    }
    if (adx === 0) {
      const pts: Point[] = [];
      for (let i = 0; i <= ady; i++) pts.push([x0, y0 + i * sy]);
      return { points: pts, info: `垂直 ${pts.length}px` };
    }
    if (adx === ady) {
      const pts: Point[] = [];
      for (let i = 0; i <= adx; i++) pts.push([x0 + i * sx, y0 + i * sy]);
      return { points: pts, info: `1px × ${pts.length}段` };
    }

    const xMajor = adx >= ady;
    const major = xMajor ? adx : ady;
    const minor = xMajor ? ady : adx;
    const segments = minor + 1;
    const stepLen = Math.max(1, Math.round((major + 1) / segments));

    const pts: Point[] = [];
    for (let seg = 0; seg < segments; seg++) {
      for (let s = 0; s < stepLen; s++) {
        const m = seg * stepLen + s;
        const px = xMajor ? x0 + m * sx : x0 + seg * sx;
        const py = xMajor ? y0 + seg * sy : y0 + m * sy;
        if (px >= 0 && px < GRID && py >= 0 && py < GRID) pts.push([px, py]);
      }
    }
    return { points: pts, info: `${stepLen}px × ${segments}段` };
  }

  static rectangle(a: Point, b: Point, filled: boolean): Point[] {
    const minX = Math.min(a[0], b[0]);
    const maxX = Math.max(a[0], b[0]);
    const minY = Math.min(a[1], b[1]);
    const maxY = Math.max(a[1], b[1]);
    const pts: Point[] = [];
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (filled || x === minX || x === maxX || y === minY || y === maxY) pts.push([x, y]);
      }
    }
    return pts;
  }

  /** フリーハンド補間用のブレゼンハム直線 */
  static bresenham(a: Point, b: Point): Point[] {
    let [x0, y0] = a;
    const [x1, y1] = b;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    const pts: Point[] = [];
    for (;;) {
      pts.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
    return pts;
  }

  /** 太さ size の正方形ブラシが覆う座標（中心はやや左上寄り） */
  static brush(p: Point, size: number): Point[] {
    if (size <= 1) return [p];
    const off = Math.floor((size - 1) / 2);
    const out: Point[] = [];
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const x = p[0] - off + dx;
        const y = p[1] - off + dy;
        if (x >= 0 && x < GRID && y >= 0 && y < GRID) out.push([x, y]);
      }
    }
    return out;
  }

  /** ミラー設定に応じて対称点を含めた座標群を返す */
  static mirror(p: Point, sym: Symmetry): Point[] {
    const [x, y] = p;
    const out: Point[] = [p];
    if (sym.horizontal) out.push([GRID - 1 - x, y]);
    if (sym.vertical) out.push([x, GRID - 1 - y]);
    if (sym.horizontal && sym.vertical) out.push([GRID - 1 - x, GRID - 1 - y]);
    return out;
  }
}
