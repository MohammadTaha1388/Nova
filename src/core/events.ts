// NOVA Core - typed synchronous event bus. Zero dependencies.
export type Handler<T> = (p: T) => void;
export type EventMap = Record<string, unknown>;

export class EventBus<E extends EventMap = Record<string, unknown>> {
  private m = new Map<string, Set<Handler<unknown>>>();

  on<K extends string & keyof E>(t: K, h: Handler<E[K]>): () => void {
    let s = this.m.get(t);
    if (!s) { s = new Set(); this.m.set(t, s); }
    s.add(h as Handler<unknown>);
    let active = true;
    return () => { if (active) { s.delete(h as Handler<unknown>); active = false; } };
  }

  off<K extends string & keyof E>(t: K, h: Handler<E[K]>): boolean {
    return this.m.get(t)?.delete(h as Handler<unknown>) ?? false;
  }

  once<K extends string & keyof E>(t: K, h: Handler<E[K]>): () => void {
    const w = (p: E[K]) => { this.off(t, w); h(p); };
    return this.on(t, w);
  }

  emit<K extends string & keyof E>(t: K, p: E[K]): void {
    const s = this.m.get(t);
    if (!s) return;
    for (const h of [...s]) {
      try { (h as Handler<E[K]>)(p); } catch (e) { console.error('[events]', t, e); }
    }
  }

  listenerCount<K extends string & keyof E>(t: K): number {
    return this.m.get(t)?.size ?? 0;
  }

  clear(): void { this.m.clear(); }
}
