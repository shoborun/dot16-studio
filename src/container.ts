/**
 * コンポジションルート: infrastructure の実装を application の EditorApp に注入する。
 */
import { EditorApp } from './application/EditorApp';
import { BrowserFilePicker, BrowserFileSaver } from './infrastructure/io/BrowserFileIO';
import { BrowserImageClipboard } from './infrastructure/io/BrowserImageClipboard';
import { BrowserProjectFiles } from './infrastructure/io/BrowserProjectFiles';
import { CanvasImageRasterizer } from './infrastructure/io/CanvasImageRasterizer';
import { BinaryProjectCodec } from './infrastructure/persistence/BinaryProjectCodec';
import { LocalStorageAutosaveRepository } from './infrastructure/persistence/LocalStorageAutosaveRepository';

export function createEditorApp(): EditorApp {
  const saver = new BrowserFileSaver();
  const picker = new BrowserFilePicker();
  return new EditorApp({
    codec: new BinaryProjectCodec(),
    saver,
    picker,
    files: new BrowserProjectFiles(saver, picker),
    imageClipboard: new BrowserImageClipboard(),
    rasterizer: new CanvasImageRasterizer(),
    autosave: new LocalStorageAutosaveRepository()
  });
}
