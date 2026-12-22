// NOVA Core - CommandStack.
import { EventBus } from './events.ts';
import { CompositeCommand, type Command, type HistoryEvent } from './command-types.ts';
type HistoryEvents = { history: HistoryEvent };
export class CommandStack {
  private done: Command[] = [];
  private undone: Command[] = [];
  readonly events = new EventBus<HistoryEvents>();
  private readonly limit: number;
  private tx: Command[] | null = null;
  constructor(limit = 200) { if (!Number.isInteger(limit) || limit < 1) throw new Error('NOVA_E_INVALID_HISTORY_LIMIT'); this.limit = limit; }
  execute(cmd: Command): void {
    if (this.tx) { this.tx.push(cmd); cmd.execute(); return; }
    const prev = this.done[this.done.length - 1];
    if (prev && prev.mergeKey && prev.mergeKey === cmd.mergeKey && prev.mergeInto) prev.mergeInto(cmd);
    else { cmd.execute(); this.done.push(cmd); }
    this.undone = []; if (this.done.length > this.limit) this.done.shift(); this.emit();
  }
  run(label: string, build: (execute: (cmd: Command) => void) => void): void {
    if (this.tx) throw new Error('NOVA_E_NESTED_TX');
    const collected: Command[] = []; this.tx = collected;
    try { build(cmd => { collected.push(cmd); cmd.execute(); }); }
    catch (error) { for (let i=collected.length-1;i>=0;i--) { try { collected[i].undo(); } catch { /* best effort */ } } this.tx=null; throw error; }
    this.tx=null; if (!collected.length) return;
    this.done.push(collected.length===1?collected[0]:new CompositeCommand(collected,label));
    this.undone=[]; if(this.done.length>this.limit)this.done.shift(); this.emit();
  }
  undo(): void { const c=this.done[this.done.length-1]; if(!c)return; c.undo(); this.done.pop(); this.undone.push(c); this.emit(); }
  redo(): void { const c=this.undone[this.undone.length-1]; if(!c)return; c.execute(); this.undone.pop(); this.done.push(c); if(this.done.length>this.limit)this.done.shift(); this.emit(); }
  clear(): void { this.done=[];this.undone=[];this.emit(); }
  get canUndo(): boolean{return this.done.length>0}
  get canRedo(): boolean{return this.undone.length>0}
  get depth(): number{return this.done.length}
  get redoDepth(): number{return this.undone.length}
  private emit():void{this.events.emit('history',{canUndo:this.canUndo,canRedo:this.canRedo,depth:this.done.length})}
}
