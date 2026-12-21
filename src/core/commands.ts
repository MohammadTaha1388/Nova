// NOVA Core - failure-safe undo/redo history.
import { EventBus } from './events.ts';
import type { Command, HistoryEvent } from './command-types.ts';

export class CommandStack {
  private done: Command[] = [];
  private undone: Command[] = [];
  readonly events = new EventBus();
  private readonly limit: number;

  constructor(limit = 200) {
    this.limit = limit;
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error('NOVA_E_INVALID_HISTORY_LIMIT');
    }
  }

  execute(cmd: Command): void {
    const prev = this.done[this.done.length - 1];
    if (prev?.mergeKey && prev.mergeKey === cmd.mergeKey && prev.mergeInto) {
      // mergeInto must apply the incoming command before changing the history.
      prev.mergeInto(cmd);
    } else {
      cmd.execute();
      this.done.push(cmd);
      if (this.done.length > this.limit) this.done.shift();
    }
    this.undone = [];
    this.emit();
  }

  undo(): void {
    const command = this.done[this.done.length - 1];
    if (!command) return;
    command.undo();
    this.done.pop();
    this.undone.push(command);
    this.emit();
  }

  redo(): void {
    const command = this.undone[this.undone.length - 1];
    if (!command) return;
    command.execute();
    this.undone.pop();
    this.done.push(command);
    if (this.done.length > this.limit) this.done.shift();
    this.emit();
  }

  clear(): void {
    this.done = [];
    this.undone = [];
    this.emit();
  }

  get canUndo(): boolean { return this.done.length > 0; }
  get canRedo(): boolean { return this.undone.length > 0; }
  get depth(): number { return this.done.length; }

  private emit(): void {
    this.events.emit<HistoryEvent>('history', {
      canUndo: this.canUndo,
      canRedo: this.canRedo,
      depth: this.done.length,
    });
  }
}
