/**
 * IndexedDB に 1 つの値を保存する小さなキー・バリューストア。
 * FileSystemFileHandle は localStorage に入れられないため、こちらを使う。
 */
export class HandleStore {
  private static readonly DB = 'dot16_studio';
  private static readonly STORE = 'handles';

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(HandleStore.DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(HandleStore.STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    try {
      return await new Promise<T>((resolve, reject) => {
        const req = fn(db.transaction(HandleStore.STORE, mode).objectStore(HandleStore.STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      return await this.run('readonly', s => s.get(key) as IDBRequest<T | undefined>);
    } catch {
      return undefined;
    }
  }

  async set(key: string, value: unknown): Promise<void> {
    try {
      await this.run('readwrite', s => s.put(value, key));
    } catch {
      // 保存できなくても動作は継続
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.run('readwrite', s => s.delete(key));
    } catch {
      // ignore
    }
  }
}
