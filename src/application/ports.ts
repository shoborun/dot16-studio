/**
 * application 層が外部（ブラウザ API・ストレージ・ファイル）に求める契約。
 * 実装は infrastructure 層が提供する。
 */
import type { Symmetry } from '../domain/drawing/ShapeGeometry';
import type { PixelBuffer } from '../domain/pixel/PixelBuffer';
import type { ToolId, ViewSettings } from './types';

export interface LayerSnapshot {
  name: string;
  visible: boolean;
  opacity: number;
  pixels: Uint8ClampedArray;
}

export interface ProjectSnapshot {
  name: string;
  activeLayer: number;
  layers: LayerSnapshot[];
  palette: { key: string; colors: string[] };
  recentColors: string[];
}

export interface ProjectCodec {
  readonly extension: string;
  encode(snapshot: ProjectSnapshot): Promise<Uint8Array>;
  decode(bytes: Uint8Array): Promise<ProjectSnapshot>;
}

/** 上書き保存先のファイル（中身はインフラ層の実装に依存） */
export interface ProjectFileRef {
  readonly name: string;
}

/** 保存するファイルの種類 */
export type SaveKind = 'project' | 'image';

export interface OpenedProjectFile {
  bytes: Uint8Array;
  name: string;
  /** 上書きできないファイル（非対応ブラウザなど）は null */
  ref: ProjectFileRef | null;
}

export type SaveResult =
  | { kind: 'saved'; ref: ProjectFileRef }
  | { kind: 'downloaded'; name: string }
  | { kind: 'cancelled' }
  /** 保存先の選択にはもう一度クリックが必要（ブラウザの制限） */
  | { kind: 'needsGesture' };

/** プロジェクト・画像ファイルの読み書き（上書き保存に対応） */
export interface ProjectFiles {
  /** 同じファイルへの上書き保存ができる環境か */
  readonly canOverwrite: boolean;
  open(): Promise<OpenedProjectFile | null>;
  saveAs(kind: SaveKind, bytes: Uint8Array, suggestedName: string): Promise<SaveResult>;
  /** 書き込み許可が必要なら確認してから上書き */
  overwrite(ref: ProjectFileRef, bytes: Uint8Array): Promise<void>;
  /** 再起動後も保存先を覚えておく */
  remember(kind: SaveKind, ref: ProjectFileRef | null): Promise<void>;
  restore(kind: SaveKind): Promise<ProjectFileRef | null>;
}

/** システムのクリップボードへ画像をコピー */
export interface ImageClipboard {
  writePng(png: Blob): Promise<void>;
}

export interface AutosaveData {
  project: ProjectSnapshot;
  tool: ToolId;
  color: string;
  penSize: number;
  symmetry: Symmetry;
  view: ViewSettings;
  shortcuts: Record<string, string>;
  dirty: boolean;
}

export interface AutosaveRepository {
  load(): AutosaveData | null;
  save(data: AutosaveData): void;
  clear(): void;
}

export interface FileSaver {
  save(blob: Blob, filename: string): void;
}

export interface FilePicker {
  pick(accept: string): Promise<File | null>;
}

export type FitMode = 'contain' | 'cover' | 'stretch';
export type InterpolationMode = 'nearest' | 'bilinear';

export interface LoadedImage {
  readonly width: number;
  readonly height: number;
  /** モーダルで元画像を表示するための URL */
  readonly url: string;
  dispose(): void;
}

export interface ImageRasterizer {
  load(file: Blob): Promise<LoadedImage>;
  /** 画像を size×size のピクセルに変換 */
  rasterize(image: LoadedImage, size: number, fit: FitMode, interpolation: InterpolationMode): PixelBuffer;
  /** パレット抽出用に最大 maxDim の解像度でサンプリング */
  sample(image: LoadedImage, maxDim: number): PixelBuffer;
  /** 正方形 size×size に拡大した PNG */
  encodePng(buffer: PixelBuffer, size: number): Promise<Blob>;
  /** バッファの大きさそのままの PNG */
  encodePngNative(buffer: PixelBuffer): Promise<Blob>;
}
