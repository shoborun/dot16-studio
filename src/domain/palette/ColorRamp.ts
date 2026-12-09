import { Color } from '../color/Color';

export interface RampParams {
  /** 段数（奇数: 中間色を中央に置く） */
  steps: 3 | 5 | 7;
  /** 1 段ごとの色相のずれ（度） */
  hueShift: number;
  /** 1 段ごとの明度の差（%） */
  valueStep: number;
  /** 1 段ごとの彩度の差（%） */
  saturationStep: number;
}

export const DEFAULT_RAMP: RampParams = { steps: 5, hueShift: 8, valueStep: 13, saturationStep: 5 };

const SHADOW_HUE = 240; // 影は寒色（青）側へ
const LIGHT_HUE = 60;   // ハイライトは暖色（黄）側へ

/**
 * 中間色からカラーランプ（影 → 中間色 → ハイライト）を作る。
 * 明度だけでなく、色相と彩度も段ごとにずらす（hue shifting）。
 */
export class ColorRamp {
  static generate(midHex: string, p: RampParams): string[] {
    const [r, g, b] = Color.hexToRgba(midHex);
    const [h, s, l] = Color.rgbToHsl(r, g, b);
    const half = (p.steps - 1) / 2;
    const out: string[] = [];
    for (let i = -half; i <= half; i++) {
      if (i === 0) {
        out.push(midHex.toLowerCase());
        continue;
      }
      const n = Math.abs(i);
      const hue = s < 3 ? h : ColorRamp.rotateToward(h, i < 0 ? SHADOW_HUE : LIGHT_HUE, p.hueShift * n);
      // 影は彩度を上げ、ハイライトは彩度を下げる
      const sat = s < 3 ? s : s + (i < 0 ? p.saturationStep : -p.saturationStep) * n;
      const light = l + p.valueStep * i;
      const [nr, ng, nb] = Color.hslToRgb(hue, Color.clamp(sat, 0, 100), Color.clamp(light, 2, 98));
      out.push(Color.rgbToHex(nr, ng, nb));
    }
    return out;
  }

  /** 色相 from を target へ最大 amount 度だけ近い向きに回す（行き過ぎない） */
  static rotateToward(from: number, target: number, amount: number): number {
    let d = target - from;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    const step = Math.sign(d) * Math.min(Math.abs(d), amount);
    return (from + step + 360) % 360;
  }
}
