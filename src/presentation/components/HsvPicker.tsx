import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Color } from '../../domain/color/Color';

type Hsv = [number, number, number];

const toHsv = (hex: string): Hsv => {
  const [r, g, b] = Color.hexToRgba(hex);
  return Color.rgbToHsv(r, g, b);
};

/**
 * 彩度×明度の四角 ＋ 色相バー。
 * 無彩色でも色相が飛ばないよう、HSV はこのコンポーネント内で保持する。
 */
export function HsvPicker({ color, onChange, side }: { color: string; onChange: (hex: string) => void; side?: ReactNode }) {
  const [hsv, setHsv] = useState<Hsv>(() => toHsv(color));
  const emitted = useRef(color);

  // 外部（パレット・スポイトなど）から色が変わったときだけ同期
  useEffect(() => {
    if (color !== emitted.current) {
      emitted.current = color;
      setHsv(toHsv(color));
    }
  }, [color]);

  const emit = (next: Hsv) => {
    setHsv(next);
    const hex = Color.rgbToHex(...Color.hsvToRgb(next[0], next[1], next[2]));
    emitted.current = hex;
    onChange(hex);
  };

  const track = (e: RPointerEvent<HTMLDivElement>, fn: (fx: number, fy: number) => void) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const fx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const fy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    fn(fx, fy);
  };

  const onSv = (e: RPointerEvent<HTMLDivElement>) =>
    track(e, (fx, fy) => emit([hsv[0], Math.round(fx * 100), Math.round((1 - fy) * 100)]));
  const onHue = (e: RPointerEvent<HTMLDivElement>) =>
    track(e, (_fx, fy) => emit([Math.round(fy * 359), hsv[1], hsv[2]]));

  const bind = (handler: (e: RPointerEvent<HTMLDivElement>) => void) => ({
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      handler(e);
    },
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) handler(e);
    }
  });

  const hueColor = Color.rgbToHex(...Color.hsvToRgb(hsv[0], 100, 100));

  return (
    <div className="hsv-picker">
      <div className="sv-area" style={{ backgroundColor: hueColor }} {...bind(onSv)} title="彩度（横）・明度（縦）">
        <div className="sv-white" />
        <div className="sv-black" />
        <div className="sv-handle" style={{ left: `${hsv[1]}%`, top: `${100 - hsv[2]}%` }} />
      </div>
      <div className="hue-bar" {...bind(onHue)} title="色相">
        <div className="hue-handle" style={{ top: `${(hsv[0] / 359) * 100}%` }} />
      </div>
      <div className="hsv-side">
        {side}
        <div className="hsv-values mono">
          <span>H</span><span>{Math.round(hsv[0])}</span>
          <span>S</span><span>{Math.round(hsv[1])}</span>
          <span>V</span><span>{Math.round(hsv[2])}</span>
        </div>
      </div>
    </div>
  );
}
