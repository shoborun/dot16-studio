import { Color, type Rgba } from '../color/Color';
import type { PixelMask, Rect } from '../geometry/Geometry';
import type { PixelBuffer } from '../pixel/PixelBuffer';

export class FloodFill {
  /** (sx, sy) とつながった同じ色の領域を囲む矩形 */
  static regionBounds(buf: PixelBuffer, sx: number, sy: number): Rect | null {
    if (!buf.inBounds(sx, sy)) return null;
    const target = buf.get(sx, sy);
    const visited = new Uint8Array(buf.width * buf.height);
    const stack: Array<[number, number]> = [[sx, sy]];
    let minX = sx, minY = sy, maxX = sx, maxY = sy;
    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      if (!buf.inBounds(x, y)) continue;
      const vi = y * buf.width + x;
      if (visited[vi] || !Color.equals(buf.get(x, y), target)) continue;
      visited[vi] = 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  /** 4 近傍の同色領域を塗りつぶす。変化があれば true */
  static fill(buf: PixelBuffer, sx: number, sy: number, color: Rgba, mask: PixelMask): boolean {
    if (!buf.inBounds(sx, sy) || !mask(sx, sy)) return false;
    const target = buf.get(sx, sy);
    if (Color.equals(target, color)) return false;

    const visited = new Uint8Array(buf.width * buf.height);
    const stack: Array<[number, number]> = [[sx, sy]];
    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      if (!buf.inBounds(x, y) || !mask(x, y)) continue;
      const vi = y * buf.width + x;
      if (visited[vi]) continue;
      if (!Color.equals(buf.get(x, y), target)) continue;
      visited[vi] = 1;
      buf.set(x, y, color);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return true;
  }
}
