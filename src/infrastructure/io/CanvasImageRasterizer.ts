import type { FitMode, ImageRasterizer, InterpolationMode, LoadedImage } from '../../application/ports';
import { PixelBuffer } from '../../domain/pixel/PixelBuffer';

class BrowserImage implements LoadedImage {
  constructor(readonly element: HTMLImageElement, readonly url: string) {}

  get width(): number {
    return this.element.naturalWidth || this.element.width;
  }

  get height(): number {
    return this.element.naturalHeight || this.element.height;
  }

  dispose(): void {
    URL.revokeObjectURL(this.url);
  }
}

const toElement = (img: LoadedImage): HTMLImageElement => {
  if (!(img instanceof BrowserImage)) throw new Error('unsupported image handle');
  return img.element;
};

function context2d(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D context unavailable');
  return ctx;
}

/** Canvas 2D を使った画像の読み込み・縮小・PNG 化 */
export class CanvasImageRasterizer implements ImageRasterizer {
  load(file: Blob): Promise<LoadedImage> {
    const url = URL.createObjectURL(file);
    return new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(new BrowserImage(el, url));
      el.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('image load failed'));
      };
      el.src = url;
    });
  }

  rasterize(image: LoadedImage, size: number, fit: FitMode, interpolation: InterpolationMode): PixelBuffer {
    const el = toElement(image);
    const sw = image.width;
    const sh = image.height;
    const ctx = context2d(size, size);
    ctx.imageSmoothingEnabled = interpolation === 'bilinear';
    ctx.imageSmoothingQuality = 'high';

    if (fit === 'stretch') {
      ctx.drawImage(el, 0, 0, sw, sh, 0, 0, size, size);
    } else if (fit === 'contain') {
      const sc = Math.min(size / sw, size / sh);
      const dw = Math.max(1, Math.round(sw * sc));
      const dh = Math.max(1, Math.round(sh * sc));
      ctx.drawImage(el, 0, 0, sw, sh, Math.floor((size - dw) / 2), Math.floor((size - dh) / 2), dw, dh);
    } else {
      const sc = Math.max(size / sw, size / sh);
      const cw = size / sc;
      const ch = size / sc;
      ctx.drawImage(el, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, size, size);
    }
    return new PixelBuffer(size, size, new Uint8ClampedArray(ctx.getImageData(0, 0, size, size).data));
  }

  sample(image: LoadedImage, maxDim: number): PixelBuffer {
    const w = Math.max(1, Math.min(maxDim, image.width));
    const h = Math.max(1, Math.min(maxDim, image.height));
    const ctx = context2d(w, h);
    ctx.drawImage(toElement(image), 0, 0, w, h);
    return new PixelBuffer(w, h, new Uint8ClampedArray(ctx.getImageData(0, 0, w, h).data));
  }

  encodePng(buffer: PixelBuffer, size: number): Promise<Blob> {
    return this.toPng(buffer, size, size);
  }

  encodePngNative(buffer: PixelBuffer): Promise<Blob> {
    return this.toPng(buffer, buffer.width, buffer.height);
  }

  private toPng(buffer: PixelBuffer, w: number, h: number): Promise<Blob> {
    const src = context2d(buffer.width, buffer.height);
    src.putImageData(new ImageData(new Uint8ClampedArray(buffer.data), buffer.width, buffer.height), 0, 0);
    const out = context2d(w, h);
    out.imageSmoothingEnabled = false;
    out.drawImage(src.canvas, 0, 0, w, h);
    return new Promise((resolve, reject) => {
      out.canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    });
  }
}
