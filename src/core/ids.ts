// NOVA Core - compact IDs with collision-resistant random input where available.
let sequence = 0;

export function createId(prefix = 'id'): string {
  const randomPart = typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 12)
    : `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
  sequence = (sequence + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}_${randomPart}_${sequence.toString(36)}`;
}
