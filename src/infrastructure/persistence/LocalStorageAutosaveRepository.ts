import type { AutosaveData, AutosaveRepository } from '../../application/ports';
import { Base64 } from './Base64';

const STORAGE_KEY = 'dot16_studio_v1';

interface StoredLayer {
  name: string;
  visible: boolean;
  opacity: number;
  b64: string;
}

type StoredData = Omit<AutosaveData, 'project'> & {
  v: 1;
  project: Omit<AutosaveData['project'], 'layers'> & { layers: StoredLayer[] };
};

/** localStorage へ作業状態を自動保存（失敗は握りつぶす） */
export class LocalStorageAutosaveRepository implements AutosaveRepository {
  load(): AutosaveData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as StoredData;
      if (!d || d.v !== 1 || !d.project || !Array.isArray(d.project.layers)) return null;
      return {
        ...d,
        project: {
          ...d.project,
          layers: d.project.layers
            .filter(l => l && typeof l.b64 === 'string')
            .map(l => ({ name: l.name, visible: l.visible, opacity: l.opacity, pixels: Base64.decode(l.b64) }))
        }
      };
    } catch {
      return null;
    }
  }

  save(data: AutosaveData): void {
    try {
      const stored: StoredData = {
        ...data,
        v: 1,
        project: {
          ...data.project,
          layers: data.project.layers.map(l => ({
            name: l.name, visible: l.visible, opacity: l.opacity, b64: Base64.encode(l.pixels)
          }))
        }
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // 容量超過・プライベートモードなどは無視
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
