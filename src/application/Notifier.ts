import { Observable } from './Observable';

/** トースト通知 */
export class Notifier extends Observable {
  message = '';
  seq = 0;

  show(message: string): void {
    this.message = message;
    this.seq++;
    this.notify();
  }
}
