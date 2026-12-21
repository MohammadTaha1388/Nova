// NOVA Core - typed synchronous event bus. Zero dependencies.
export type Handler<T> = (payload: T) => void;

export class EventBus {
  private readonly handlers = new Map<string, Set<Handler<unknown>>>();

  on<T>(type: string, handler: Handler<T>): () => void {
    let listeners = this.handlers.get(type);
    if (!listeners) {
      listeners = new Set();
      this.handlers.set(type, listeners);
    }
    listeners.add(handler as Handler<unknown>);
    return () => this.off(type, handler);
  }

  off<T>(type: string, handler: Handler<T>): void {
    const listeners = this.handlers.get(type);
    if (!listeners) return;
    listeners.delete(handler as Handler<unknown>);
    if (listeners.size === 0) this.handlers.delete(type);
  }

  once<T>(type: string, handler: Handler<T>): void {
    const wrapped: Handler<T> = (payload) => {
      this.off(type, wrapped);
      handler(payload);
    };
    this.on(type, wrapped);
  }

  emit<T>(type: string, payload: T): void {
    const listeners = this.handlers.get(type);
    if (!listeners) return;
    for (const handler of [...listeners]) {
      try {
        (handler as Handler<T>)(payload);
      } catch (error) {
        console.error('[NOVA events]', type, error);
      }
    }
  }
}
