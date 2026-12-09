import { GRID } from '../constants';

export type Point = readonly [number, number];

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** ピクセル単位で描画可否を判定する関数（選択範囲など） */
export type PixelMask = (x: number, y: number) => boolean;

export const ALL_PIXELS: PixelMask = () => true;

export class Rects {
  static fromCorners(a: Point, b: Point): Rect {
    const minX = Math.min(a[0], b[0]);
    const minY = Math.min(a[1], b[1]);
    return { x: minX, y: minY, w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1 };
  }

  static full(): Rect {
    return { x: 0, y: 0, w: GRID, h: GRID };
  }

  static contains(r: Rect, x: number, y: number): boolean {
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }

  static toMask(r: Rect | null): PixelMask {
    return r ? (x, y) => Rects.contains(r, x, y) : ALL_PIXELS;
  }
}
