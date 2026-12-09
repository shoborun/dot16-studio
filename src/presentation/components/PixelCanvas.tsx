import { useEffect, useRef } from 'react';
import type { PixelBuffer } from '../../domain/pixel/PixelBuffer';
import { PixelPainter } from '../rendering/PixelPainter';

let shared: PixelPainter | null = null;
const painter = () => (shared ??= new PixelPainter());

interface Props {
  buffer: PixelBuffer;
  /** 内部解像度(px) */
  resolution: number;
  /** 表示サイズ。省略時は resolution と同じ */
  size?: number | string;
  tile?: boolean;
  className?: string;
}

/** PixelBuffer を表示するだけの小さなキャンバス（プレビュー・サムネイル用） */
export function PixelCanvas({ buffer, resolution, size, tile = false, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, resolution, resolution);
    if (tile) {
      const t = resolution / 3;
      for (let ty = 0; ty < 3; ty++) {
        for (let tx = 0; tx < 3; tx++) painter().draw(ctx, buffer, tx * t, ty * t, t, t);
      }
    } else {
      painter().draw(ctx, buffer, 0, 0, resolution, resolution);
    }
  });

  const css = size ?? resolution;
  return (
    <canvas
      ref={ref}
      className={['pixel-canvas', className].filter(Boolean).join(' ')}
      width={resolution}
      height={resolution}
      style={{ width: css, height: css }}
    />
  );
}
