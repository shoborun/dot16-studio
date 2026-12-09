import { Color } from '../color/Color';
import type { PixelMask } from '../geometry/Geometry';
import type { PixelBuffer } from '../pixel/PixelBuffer';

export type AntiAliasMode = 'outer' | 'inner' | 'both';

/** L 字の角に中間色を置いて段差をなめらかにする */
export class AutoAntiAlias {
  static apply(src: PixelBuffer, mode: AntiAliasMode, strength: number, mask: PixelMask): PixelBuffer {
    const out = src.clone();
    const outer = mode === 'outer' || mode === 'both';
    const inner = mode === 'inner' || mode === 'both';

    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        if (!mask(x, y)) continue;
        const c = src.get(x, y);
        const up = src.get(x, y - 1);
        const dn = src.get(x, y + 1);
        const lt = src.get(x - 1, y);
        const rt = src.get(x + 1, y);
        const pairs = [[up, lt], [up, rt], [dn, lt], [dn, rt]] as const;

        if (outer && c[3] === 0) {
          for (const [a, b] of pairs) {
            if (a[3] > 180 && b[3] > 180 && Color.similar(a, b)) {
              out.set(x, y, [
                Math.round((a[0] + b[0]) / 2),
                Math.round((a[1] + b[1]) / 2),
                Math.round((a[2] + b[2]) / 2),
                Math.round(255 * strength)
              ]);
              break;
            }
          }
        }
        if (inner && c[3] > 180) {
          for (const [a, b] of pairs) {
            if (a[3] > 180 && b[3] > 180 && Color.similar(a, b) && !Color.similar(c, a)) {
              const mr = (a[0] + b[0]) / 2;
              const mg = (a[1] + b[1]) / 2;
              const mb = (a[2] + b[2]) / 2;
              out.set(x, y, [
                Math.round(c[0] * (1 - strength) + mr * strength),
                Math.round(c[1] * (1 - strength) + mg * strength),
                Math.round(c[2] * (1 - strength) + mb * strength),
                c[3]
              ]);
              break;
            }
          }
        }
      }
    }
    return out;
  }
}
