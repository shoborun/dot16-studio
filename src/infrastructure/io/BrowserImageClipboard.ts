import type { ImageClipboard } from '../../application/ports';

/** Async Clipboard API で PNG をクリップボードへ書き込む */
export class BrowserImageClipboard implements ImageClipboard {
  async writePng(png: Blob): Promise<void> {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      throw new Error('クリップボードに画像を書き込めない環境です');
    }
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  }
}
