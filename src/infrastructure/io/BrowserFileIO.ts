import type { FilePicker, FileSaver } from '../../application/ports';

/** <a download> によるダウンロード保存 */
export class BrowserFileSaver implements FileSaver {
  save(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** 非表示の <input type="file"> でファイルを選ばせる */
export class BrowserFilePicker implements FilePicker {
  pick(accept: string): Promise<File | null> {
    return new Promise(resolve => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.style.display = 'none';
      let settled = false;
      const done = (f: File | null) => {
        if (settled) return;
        settled = true;
        input.remove();
        resolve(f);
      };
      input.addEventListener('change', () => done(input.files?.[0] ?? null));
      input.addEventListener('cancel', () => done(null));
      document.body.appendChild(input);
      input.click();
    });
  }
}
