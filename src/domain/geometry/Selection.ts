import { GRID } from '../constants';
import type { PixelMask, Rect } from './Geometry';

/** 選択範囲の輪郭を描くための線分（セル単位の座標） */
export type OutlineSegment = readonly [x0: number, y0: number, x1: number, y1: number];

/**
 * ピクセル単位の選択範囲（16×16）。複数の四角や任意の形を表せる不変オブジェクト。
 * 変更操作は新しいインスタンスを返す。
 */
export class Selection {
  private constructor(private readonly bits: Uint8Array) {}

  static rect(r: Rect): Selection {
    const bits = new Uint8Array(GRID * GRID);
    for (let y = Math.max(0, r.y); y < Math.min(GRID, r.y + r.h); y++) {
      for (let x = Math.max(0, r.x); x < Math.min(GRID, r.x + r.w); x++) bits[y * GRID + x] = 1;
    }
    return new Selection(bits);
  }

  static full(): Selection {
    return new Selection(new Uint8Array(GRID * GRID).fill(1));
  }

  /** 判定関数から作る（範囲外は無視） */
  static fromPredicate(fn: (x: number, y: number) => boolean): Selection {
    const bits = new Uint8Array(GRID * GRID);
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (fn(x, y)) bits[y * GRID + x] = 1;
    return new Selection(bits);
  }

  has(x: number, y: number): boolean {
    return x >= 0 && x < GRID && y >= 0 && y < GRID && this.bits[y * GRID + x] === 1;
  }

  get isEmpty(): boolean {
    return !this.bits.includes(1);
  }

  get count(): number {
    let n = 0;
    for (const b of this.bits) n += b;
    return n;
  }

  /** 選択範囲を囲む矩形（空なら null） */
  bounds(): Rect | null {
    let minX = GRID, minY = GRID, maxX = -1, maxY = -1;
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!this.bits[y * GRID + x]) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  union(other: Selection): Selection {
    return new Selection(this.bits.map((b, i) => (b | other.bits[i]) as number));
  }

  subtract(other: Selection): Selection {
    return new Selection(this.bits.map((b, i) => (b & (other.bits[i] ^ 1)) as number));
  }

  /** 空になったら null を返す（「選択なし」と同じ扱いにするため） */
  orNull(): Selection | null {
    return this.isEmpty ? null : this;
  }

  toMask(): PixelMask {
    return (x, y) => this.has(x, y);
  }

  /** 輪郭の線分。隣り合う同じ向きの辺はつないで返す */
  outline(): OutlineSegment[] {
    return Selection.outlineOf((x, y) => this.has(x, y), 0, 0, GRID, GRID);
  }

  /** 任意の大きさのマスクの輪郭（ox, oy だけずらした位置で返す） */
  static outlineOf(
    inside: (x: number, y: number) => boolean,
    ox: number, oy: number, w: number, h: number
  ): OutlineSegment[] {
    const segs: OutlineSegment[] = [];
    // 横の辺: y 行の上側
    for (let y = 0; y <= h; y++) {
      let start = -1;
      for (let x = 0; x <= w; x++) {
        const edge = x < w && inside(x, y) !== inside(x, y - 1);
        if (edge && start < 0) start = x;
        if (!edge && start >= 0) {
          segs.push([ox + start, oy + y, ox + x, oy + y]);
          start = -1;
        }
      }
    }
    // 縦の辺: x 列の左側
    for (let x = 0; x <= w; x++) {
      let start = -1;
      for (let y = 0; y <= h; y++) {
        const edge = y < h && inside(x, y) !== inside(x - 1, y);
        if (edge && start < 0) start = y;
        if (!edge && start >= 0) {
          segs.push([ox + x, oy + start, ox + x, oy + y]);
          start = -1;
        }
      }
    }
    return segs;
  }
}
