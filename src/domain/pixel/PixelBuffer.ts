import { GRID } from '../constants';
import type { Rgba } from '../color/Color';
import type { PixelMask, Rect } from '../geometry/Geometry';

/** RGBA ピクセル配列をラップするクラス */
export class PixelBuffer {
  readonly data: Uint8ClampedArray;

  constructor(readonly width: number = GRID, readonly height: number = GRID, data?: Uint8ClampedArray) {
    const len = width * height * 4;
    if (data && data.length !== len) {
      throw new Error(`PixelBuffer: data length ${data.length} != ${len}`);
    }
    this.data = data ?? new Uint8ClampedArray(len);
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  offset(x: number, y: number): number {
    return (y * this.width + x) * 4;
  }

  get(x: number, y: number): Rgba {
    if (!this.inBounds(x, y)) return [0, 0, 0, 0];
    const o = this.offset(x, y);
    const d = this.data;
    return [d[o], d[o + 1], d[o + 2], d[o + 3]];
  }

  alpha(x: number, y: number): number {
    return this.inBounds(x, y) ? this.data[this.offset(x, y) + 3] : 0;
  }

  set(x: number, y: number, c: ArrayLike<number>): void {
    if (!this.inBounds(x, y)) return;
    const o = this.offset(x, y);
    this.data[o] = c[0];
    this.data[o + 1] = c[1];
    this.data[o + 2] = c[2];
    this.data[o + 3] = c[3];
  }

  /** マスク内のピクセルのみ透明にする */
  clear(mask?: PixelMask): void {
    if (!mask) {
      this.data.fill(0);
      return;
    }
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (mask(x, y)) this.set(x, y, [0, 0, 0, 0]);
      }
    }
  }

  clone(): PixelBuffer {
    return new PixelBuffer(this.width, this.height, new Uint8ClampedArray(this.data));
  }

  crop(r: Rect): PixelBuffer {
    const out = new PixelBuffer(r.w, r.h);
    for (let y = 0; y < r.h; y++) {
      for (let x = 0; x < r.w; x++) out.set(x, y, this.get(r.x + x, r.y + y));
    }
    return out;
  }

  /** src の不透明ピクセルを (ox, oy) を起点に上書きする */
  stamp(src: PixelBuffer, ox: number, oy: number): void {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const c = src.get(x, y);
        if (c[3] === 0) continue;
        this.set(ox + x, oy + y, c);
      }
    }
  }

  isEmpty(): boolean {
    for (let i = 3; i < this.data.length; i += 4) if (this.data[i] !== 0) return false;
    return true;
  }
}
