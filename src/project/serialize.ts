// NOVA .nova format - deterministic serialization and accidental-corruption checksum.
import { SCHEMA_VERSION } from './types.ts';
import type { NovaEnvelope, NovaProject } from './types.ts';

export function canonicalStringify(value: unknown): string {
  const walk = (item: any): any => {
    if (item === null || typeof item !== 'object') return item;
    if (Array.isArray(item)) return item.map(walk);
    const output: Record<string, any> = {};
    for (const key of Object.keys(item).sort()) output[key] = walk(item[key]);
    return output;
  };
  return JSON.stringify(walk(value));
}

// FNV-1a is a lightweight corruption check, not a cryptographic signature.
export function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index++) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function serialize(project: NovaProject): string {
  const payload = JSON.parse(canonicalStringify(project)) as NovaProject;
  const envelope: NovaEnvelope = {
    format: 'nova', schemaVersion: SCHEMA_VERSION,
    checksum: fnv1a(canonicalStringify(payload)), payload,
  };
  return JSON.stringify(envelope, null, 2);
}
