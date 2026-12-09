import type { ProjectCodec, ProjectSnapshot } from '../../application/ports';
import { PIXELS_LEN } from '../../domain/constants';

const MAGIC_COMPRESSED = 'D16Z';
const MAGIC_RAW = 'D16R';
const FORMAT_VERSION = 1;

interface Meta {
  format: 'dot16';
  version: number;
  name: string;
  activeLayer: number;
  layers: Array<{ name: string; visible: boolean; opacity: number }>;
  palette: { key: string; colors: string[] };
  recentColors: string[];
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/**
 * .d16 形式:
 *   [4byte magic "D16Z"|"D16R"] + (deflate 圧縮された) payload
 *   payload = [uint32 BE メタ長] [メタ JSON(UTF-8)] [レイヤー数 × 1024byte の RGBA]
 * レイヤー名・表示状態・不透明度・パレットをメタに保持します。
 */
export class BinaryProjectCodec implements ProjectCodec {
  readonly extension = 'd16';

  async encode(s: ProjectSnapshot): Promise<Uint8Array> {
    const meta: Meta = {
      format: 'dot16',
      version: FORMAT_VERSION,
      name: s.name,
      activeLayer: s.activeLayer,
      layers: s.layers.map(l => ({ name: l.name, visible: l.visible, opacity: l.opacity })),
      palette: s.palette,
      recentColors: s.recentColors
    };
    const metaBytes = new TextEncoder().encode(JSON.stringify(meta));
    const payload = new Uint8Array(4 + metaBytes.length + s.layers.length * PIXELS_LEN);
    new DataView(payload.buffer).setUint32(0, metaBytes.length, false);
    payload.set(metaBytes, 4);
    let offset = 4 + metaBytes.length;
    for (const l of s.layers) {
      payload.set(l.pixels, offset);
      offset += PIXELS_LEN;
    }

    const compressed = typeof CompressionStream !== 'undefined';
    const body = compressed ? await pipe(payload, new CompressionStream('deflate')) : payload;
    const out = new Uint8Array(4 + body.length);
    out.set(new TextEncoder().encode(compressed ? MAGIC_COMPRESSED : MAGIC_RAW), 0);
    out.set(body, 4);
    return out;
  }

  async decode(bytes: Uint8Array): Promise<ProjectSnapshot> {
    if (bytes.length < 8) throw new Error('ファイルが短すぎます');
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    let payload: Uint8Array;
    if (magic === MAGIC_COMPRESSED) payload = await pipe(bytes.subarray(4), new DecompressionStream('deflate'));
    else if (magic === MAGIC_RAW) payload = bytes.subarray(4);
    else throw new Error('Dot16 プロジェクトではありません');

    const dv = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
    const metaLen = dv.getUint32(0, false);
    const meta = JSON.parse(new TextDecoder().decode(payload.subarray(4, 4 + metaLen))) as Meta;
    if (meta.format !== 'dot16' || !Array.isArray(meta.layers)) throw new Error('メタ情報が不正です');

    let offset = 4 + metaLen;
    const layers = meta.layers.map(m => {
      const pixels = new Uint8ClampedArray(payload.subarray(offset, offset + PIXELS_LEN));
      offset += PIXELS_LEN;
      return { name: String(m.name ?? ''), visible: m.visible !== false, opacity: Number(m.opacity ?? 100), pixels };
    });
    return {
      name: typeof meta.name === 'string' ? meta.name : '',
      activeLayer: Number(meta.activeLayer ?? 0),
      layers,
      palette: meta.palette ?? { key: 'pico8', colors: [] },
      recentColors: Array.isArray(meta.recentColors) ? meta.recentColors : []
    };
  }
}
