import { DEFAULT_SHORTCUTS, type ActionId } from '../actions';
import type { EditorStore } from '../EditorStore';
import { Observable } from '../Observable';

/** ショートカットの割り当てと照合 */
export class ShortcutService extends Observable {
  capturing: ActionId | null = null;

  constructor(private readonly store: EditorStore) {
    super();
    this.store.shortcuts = { ...DEFAULT_SHORTCUTS };
  }

  bindingOf(id: ActionId): string {
    return this.store.shortcuts[id] ?? '';
  }

  toggleCapture(id: ActionId): void {
    this.capturing = this.capturing === id ? null : id;
    this.notify();
  }

  stopCapture(): void {
    if (this.capturing === null) return;
    this.capturing = null;
    this.notify();
  }

  /** combo が null なら割り当て解除。同じキーの既存割り当ては外す */
  assign(combo: string | null): void {
    const id = this.capturing;
    if (!id) return;
    const next = { ...this.store.shortcuts };
    if (combo === null) {
      delete next[id];
    } else {
      for (const k of Object.keys(next)) if (next[k] === combo) delete next[k];
      next[id] = combo;
    }
    this.store.shortcuts = next;
    this.capturing = null;
    this.notify();
    this.store.notify();
  }

  resetDefaults(): void {
    this.store.shortcuts = { ...DEFAULT_SHORTCUTS };
    this.capturing = null;
    this.notify();
    this.store.notify();
  }

  match(combo: string): ActionId | null {
    for (const [id, bind] of Object.entries(this.store.shortcuts)) {
      if (bind === combo) return id as ActionId;
    }
    return null;
  }
}
