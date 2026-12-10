/** スナップショット方式の Undo/Redo 履歴 */
export class History<T> {
  private stack: T[] = [];
  private index = -1;

  constructor(private readonly limit: number, private readonly cloneFn: (value: T) => T) {}

  reset(initial: T): void {
    this.stack = [this.cloneFn(initial)];
    this.index = 0;
  }

  push(value: T): void {
    this.stack = this.stack.slice(0, this.index + 1);
    this.stack.push(this.cloneFn(value));
    if (this.stack.length > this.limit) this.stack.shift();
    this.index = this.stack.length - 1;
  }

  /** 現在の位置のスナップショット（描きかけを取り消すときに使う） */
  current(): T | null {
    return this.index >= 0 ? this.cloneFn(this.stack[this.index]) : null;
  }

  get canUndo(): boolean {
    return this.index > 0;
  }

  get canRedo(): boolean {
    return this.index < this.stack.length - 1;
  }

  undo(): T | null {
    if (!this.canUndo) return null;
    this.index--;
    return this.cloneFn(this.stack[this.index]);
  }

  redo(): T | null {
    if (!this.canRedo) return null;
    this.index++;
    return this.cloneFn(this.stack[this.index]);
  }
}
