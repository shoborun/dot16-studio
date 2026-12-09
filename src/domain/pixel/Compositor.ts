import { PixelBuffer } from './PixelBuffer';

export interface CompositeSource {
  readonly pixels: PixelBuffer;
  readonly visible: boolean;
  readonly opacity: number; // 0-100
}

export interface CompositeOverlay {
  readonly buffer: PixelBuffer;
  readonly x: number;
  readonly y: number;
}

/** source-over 合成を純粋な計算で行う */
export class Compositor {
  static blend(dst: PixelBuffer, src: PixelBuffer, opacity: number, ox = 0, oy = 0): void {
    const op = Math.max(0, Math.min(1, opacity));
    if (op <= 0) return;
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const tx = ox + x;
        const ty = oy + y;
        if (!dst.inBounds(tx, ty)) continue;
        const so = src.offset(x, y);
        const sa = (src.data[so + 3] / 255) * op;
        if (sa <= 0) continue;
        const d = dst.data;
        const dOff = dst.offset(tx, ty);
        const da = d[dOff + 3] / 255;
        const outA = sa + da * (1 - sa);
        for (let c = 0; c < 3; c++) {
          d[dOff + c] = Math.round((src.data[so + c] * sa + d[dOff + c] * da * (1 - sa)) / outA);
        }
        d[dOff + 3] = Math.round(outA * 255);
      }
    }
  }

  static flatten(layers: readonly CompositeSource[], overlay?: CompositeOverlay | null): PixelBuffer {
    const out = new PixelBuffer();
    for (const l of layers) {
      if (!l.visible || l.opacity <= 0) continue;
      Compositor.blend(out, l.pixels, l.opacity / 100);
    }
    if (overlay) Compositor.blend(out, overlay.buffer, 1, overlay.x, overlay.y);
    return out;
  }
}
