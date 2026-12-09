import type {
  FilePicker, FileSaver, OpenedProjectFile, ProjectFileRef, ProjectFiles, SaveKind, SaveResult
} from '../../application/ports';
import { HandleStore } from '../persistence/HandleStore';

/* File System Access API の最小限の型（Chrome / Edge で利用可能） */
interface WritableStream {
  write(data: BlobPart): Promise<void>;
  close(): Promise<void>;
}
interface FsFileHandle {
  readonly kind: 'file';
  readonly name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<WritableStream>;
  queryPermission?(opts: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission?(opts: { mode: 'readwrite' }): Promise<PermissionState>;
}
interface PickerType {
  description: string;
  accept: Record<string, string[]>;
}
interface FsWindow {
  showOpenFilePicker?(opts: { types: PickerType[]; multiple?: boolean; id?: string }): Promise<FsFileHandle[]>;
  showSaveFilePicker?(opts: { types: PickerType[]; suggestedName?: string; id?: string }): Promise<FsFileHandle>;
}

const TYPES: Record<SaveKind, PickerType[]> = {
  project: [{ description: 'Dot16 プロジェクト', accept: { 'application/octet-stream': ['.d16'] } }],
  image: [{ description: 'PNG 画像', accept: { 'image/png': ['.png'] } }]
};
const MIME: Record<SaveKind, string> = { project: 'application/octet-stream', image: 'image/png' };
const handleKey = (kind: SaveKind) => `target:${kind}`;

class HandleRef implements ProjectFileRef {
  constructor(readonly handle: FsFileHandle) {}
  get name(): string {
    return this.handle.name;
  }
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';
/** ユーザー操作の直後でないため、ダイアログを出せなかった */
const isGestureError = (e: unknown) =>
  e instanceof DOMException && (e.name === 'SecurityError' || e.name === 'NotAllowedError');

/**
 * プロジェクトファイルの読み書き。
 * 対応ブラウザでは開いた/保存したファイルへ直接上書きし、非対応ならダウンロードで保存する。
 */
export class BrowserProjectFiles implements ProjectFiles {
  private readonly win = window as unknown as FsWindow;
  private readonly handles = new HandleStore();

  constructor(private readonly saver: FileSaver, private readonly picker: FilePicker) {}

  get canOverwrite(): boolean {
    return typeof this.win.showSaveFilePicker === 'function' && typeof this.win.showOpenFilePicker === 'function';
  }

  async open(): Promise<OpenedProjectFile | null> {
    if (!this.canOverwrite) {
      const f = await this.picker.pick('.d16');
      return f ? { bytes: new Uint8Array(await f.arrayBuffer()), name: f.name, ref: null } : null;
    }
    try {
      const [handle] = await this.win.showOpenFilePicker!({ types: TYPES.project, multiple: false, id: 'dot16-project' });
      const file = await handle.getFile();
      return { bytes: new Uint8Array(await file.arrayBuffer()), name: file.name, ref: new HandleRef(handle) };
    } catch (e) {
      if (isAbort(e)) return null;
      throw e;
    }
  }

  async saveAs(kind: SaveKind, bytes: Uint8Array, suggestedName: string): Promise<SaveResult> {
    if (!this.canOverwrite) {
      this.saver.save(new Blob([bytes as BlobPart], { type: MIME[kind] }), suggestedName);
      return { kind: 'downloaded', name: suggestedName };
    }
    try {
      const handle = await this.win.showSaveFilePicker!({ types: TYPES[kind], suggestedName, id: `dot16-${kind}` });
      await this.write(handle, bytes);
      return { kind: 'saved', ref: new HandleRef(handle) };
    } catch (e) {
      if (isAbort(e)) return { kind: 'cancelled' };
      if (isGestureError(e)) return { kind: 'needsGesture' };
      throw e;
    }
  }

  async overwrite(ref: ProjectFileRef, bytes: Uint8Array): Promise<void> {
    if (!(ref instanceof HandleRef)) throw new Error('上書きできないファイルです');
    const h = ref.handle;
    // 再起動後などは書き込み許可を確認する（Ctrl+S の操作中なので許可ダイアログを出せる）
    if (h.queryPermission && h.requestPermission) {
      let state = await h.queryPermission({ mode: 'readwrite' });
      if (state !== 'granted') state = await h.requestPermission({ mode: 'readwrite' });
      if (state !== 'granted') throw new Error('書き込みが許可されませんでした');
    }
    await this.write(h, bytes);
  }

  async remember(kind: SaveKind, ref: ProjectFileRef | null): Promise<void> {
    if (ref instanceof HandleRef) await this.handles.set(handleKey(kind), ref.handle);
    else await this.handles.delete(handleKey(kind));
  }

  async restore(kind: SaveKind): Promise<ProjectFileRef | null> {
    if (!this.canOverwrite) return null;
    const h = await this.handles.get<FsFileHandle>(handleKey(kind));
    return h && h.kind === 'file' ? new HandleRef(h) : null;
  }

  private async write(handle: FsFileHandle, bytes: Uint8Array): Promise<void> {
    const w = await handle.createWritable();
    await w.write(bytes as BlobPart);
    await w.close();
  }
}
