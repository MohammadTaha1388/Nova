// NOVA Core - command contract. All document edits flow through commands.
export interface Command {
  readonly id: string;
  readonly label: string;
  execute(): void;
  undo(): void;
  readonly mergeKey?: string;
  mergeInto?(next: Command): void;
}

export interface HistoryEvent {
  canUndo: boolean;
  canRedo: boolean;
  depth: number;
}
