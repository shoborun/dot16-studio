import { PixelBuffer } from './PixelBuffer';

export class PixelTransform {
  /** 端を折り返して平行移動 */
  static shift(src: PixelBuffer, dx: number, dy: number): PixelBuffer {
    const out = new PixelBuffer(src.width, src.height);
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const nx = (x + dx + src.width) % src.width;
        const ny = (y + dy + src.height) % src.height;
        out.set(nx, ny, src.get(x, y));
      }
    }
    return out;
  }

  /** 90° 回転（clockwise=true で時計回り）。幅と高さが入れ替わる */
  static rotate90(src: PixelBuffer, clockwise: boolean): PixelBuffer {
    const out = new PixelBuffer(src.height, src.width);
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const nx = clockwise ? src.height - 1 - y : y;
        const ny = clockwise ? x : src.width - 1 - x;
        out.set(nx, ny, src.get(x, y));
      }
    }
    return out;
  }

  static flip(src: PixelBuffer, horizontal: boolean): PixelBuffer {
    const out = new PixelBuffer(src.width, src.height);
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const nx = horizontal ? src.width - 1 - x : x;
        const ny = horizontal ? y : src.height - 1 - y;
        out.set(nx, ny, src.get(x, y));
      }
    }
    return out;
  }
}
