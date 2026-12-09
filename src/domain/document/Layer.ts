import { PixelBuffer } from '../pixel/PixelBuffer';

export interface LayerInit {
  name: string;
  visible?: boolean;
  opacity?: number;
  pixels?: PixelBuffer;
}

export class Layer {
  constructor(
    readonly id: number,
    public name: string,
    public pixels: PixelBuffer = new PixelBuffer(),
    public visible = true,
    public opacity = 100
  ) {}

  static from(id: number, init: LayerInit): Layer {
    const opacity = Math.max(0, Math.min(100, Math.round(init.opacity ?? 100)));
    return new Layer(id, init.name, init.pixels ?? new PixelBuffer(), init.visible !== false, opacity);
  }

  clone(): Layer {
    return new Layer(this.id, this.name, this.pixels.clone(), this.visible, this.opacity);
  }
}
