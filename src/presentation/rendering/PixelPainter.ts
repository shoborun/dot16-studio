import type { PixelBuffer } from '../../domain/pixel/PixelBuffer';

/** PixelBuffer を Canvas へニアレストネイバーで描画する補助クラス */
export class PixelPainter {
  private readonly source = document.createElement('canvas');
  private readonly sourceCtx: CanvasRenderingContext2D;

  constructor() {
    const ctx = this.source.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.sourceCtx = ctx;
  }

  /** バッファを内部キャンバスへ転写し、そのキャンバスを返す */
  load(buf: PixelBuffer): HTMLCanvasElement {
    if (this.source.width !== buf.width || this.source.height !== buf.height) {
      this.source.width = buf.width;
      this.source.height = buf.height;
    }
    this.sourceCtx.putImageData(new ImageData(new Uint8ClampedArray(buf.data), buf.width, buf.height), 0, 0);
    return this.source;
  }

  draw(ctx: CanvasRenderingContext2D, buf: PixelBuffer, dx: number, dy: number, dw: number, dh: number): void {
    const src = this.load(buf);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, dx, dy, dw, dh);
  }
}
