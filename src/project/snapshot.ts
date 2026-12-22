// NOVA snapshots - named, immutable save points captured via serialization.
import { createId } from '../core/ids.ts';
import { serialize } from './serialize.ts';
import { deserialize } from './load.ts';
import type { NovaProject } from './types.ts';

export interface Snapshot {
  id: string;
  createdAt: string;
  data: string;
}

export function takeSnapshot(project: NovaProject, id = createId('snap')): Snapshot {
  return { id, createdAt: new Date().toISOString(), data: serialize(project, { pretty: false }) };
}

export function restoreSnapshot(snap: Snapshot): NovaProject {
  return deserialize(snap.data);
}
