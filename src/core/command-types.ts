// NOVA Core - command contract. ALL edits flow through this.
import { createId } from './ids.ts';

export interface Command {
  readonly id: string;
  readonly label: string;
  execute(): void;
  undo(): void;
  mergeKey?: string;
  mergeInto?(next: Command): void;
}

export interface HistoryEvent {
  canUndo: boolean;
  canRedo: boolean;
  depth: number;
}

// A group of commands that executes/undoes atomically. Used for multi-action
// transactions such as "group layers" or a batch apply.
export class CompositeCommand implements Command {
  readonly id: string;
  readonly label: string;
  private readonly commands: readonly Command[];

  constructor(commands: readonly Command[], label = 'Composite', id = createId('tx')) {
    this.commands = commands;
    this.label = label;
    this.id = id;
  }

  execute(): void { for (const c of this.commands) c.execute(); }
  undo(): void { for (let i = this.commands.length - 1; i >= 0; i--) this.commands[i].undo(); }
  get size(): number { return this.commands.length; }
}
