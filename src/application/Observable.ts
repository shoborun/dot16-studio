export type Listener = () => void;

/** React の useSyncExternalStore から購読できる軽量な変更通知 */
export class Observable {
  private readonly listeners = new Set<Listener>();
  private versionCounter = 0;

  get version(): number {
    return this.versionCounter;
  }

  readonly subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getVersion = (): number => this.versionCounter;

  notify(): void {
    this.versionCounter++;
    this.listeners.forEach(l => l());
  }
}
