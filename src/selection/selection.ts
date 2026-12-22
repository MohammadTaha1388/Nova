// NOVA selection model - ordered, deduplicated set of selected layer ids.
import { EventBus } from '../core/events.ts';

type SelectionEvents = { change: { ids: string[] } };

export class Selection {
  private ids: string[] = [];
  private index = new Set<string>();
  readonly events = new EventBus<SelectionEvents>();

  add(id: string): void {
    if (this.index.has(id)) return;
    this.ids.push(id);
    this.index.add(id);
    this.emit();
  }

  remove(id: string): void {
    if (!this.index.delete(id)) return;
    this.ids = this.ids.filter((x) => x !== id);
    this.emit();
  }

  toggle(id: string): void { this.has(id) ? this.remove(id) : this.add(id); }

  set(ids: Iterable<string>): void {
    this.ids = [...new Set(ids)];
    this.index = new Set(this.ids);
    this.emit();
  }

  has(id: string): boolean { return this.index.has(id); }

  clear(): void {
    if (this.ids.length === 0) return;
    this.ids = [];
    this.index.clear();
    this.emit();
  }

  get size(): number { return this.ids.length; }
  get isEmpty(): boolean { return this.ids.length === 0; }

  toArray(): string[] { return [...this.ids]; }
  [Symbol.iterator](): IterableIterator<string> { return this.ids[Symbol.iterator](); }

  private emit(): void { this.events.emit('change', { ids: this.toArray() }); }
}
