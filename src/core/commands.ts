// NOVA Core - CommandStack: THE undo/redo mechanism for the whole app.
import { EventBus } from './events.ts';
import { CompositeCommand, type Command, type HistoryEvent } from './command-types.ts';

type HistoryEvents = { history: HistoryEvent };

export class CommandStack {
  private done: Command[] = [];
  private undone: Command[] = [];
  readonly events = new EventBus<HistoryEvents>();
  private readonly limit: number;
  private tx: Command[] | null = null;

  constructor(limit = 200) { this.limit = limit; }

  execute(cmd: Command): void {
    if (this.tx) { this.tx.push(cmd); cmd.execute(); return; }
    const prev = this.done[this.done.length - 1];
    if (prev && prev.mergeKey && prev.mergeKey === cmd.mergeKey && prev.mergeInto) {
      prev.mergeInto(cmd);
    } else {
      cmd.execute();
      this.done.push(cmd);
    }
    this.undone = [];
    if (this.done.length > this.limit) this.done.shift();
    this.emit();
  }

  // Run a batch of commands as ONE atomic undo step. If `build` throws, all
  // partially-applied commands are rolled back and the error is rethrown.
  run(label: string, build: (execute: (cmd: Command) => void) => void): void {
    if (this.tx) throw new Error('NOVA_E_NESTED_TX');
    const collected: Command[] = [];
    this.tx = collected;
    try {
      build((cmd) => { collected.push(cmd); cmd.execute(); });
    } catch (e) {
      for (let i = collected.length - 1; i >= 0; i--) { try { collected[i].undo(); } catch { /* best effort */ } }
      this.tx = null;
      throw e;
    }
    this.tx = null;
    if (collected.length === 0) return;
    const merged = collected.length === 1 ? collected[0] : new CompositeCommand(collected, label);
    this.done.push(merged);
    this.undone = [];
    if (this.done.length > this.limit) this.done.shift();
    this.emit();
  }
  undo(): void {
    const c = this.done.pop();
    if (!c) return;
    c.undo();
    this.undone.push(c);
    this.emit();
  }
  redo(): void {
    const c = this.undone.pop();
    if (!c) return;
    c.execute();
    this.done.push(c);
    this.emit();
  }
  clear(): void { this.done = []; this.undone = []; this.emit(); }

  get canUndo() { return this.done.length > 0; }
  get canRedo() { return this.undone.length > 0; }
  get depth() { return this.done.length; }
  get redoDepth() { return this.undone.length; }

  private emit(): void {
    this.events.emit('history', {
      canUndo: this.canUndo, canRedo: this.canRedo, depth: this.done.length,
    });
  }
}
