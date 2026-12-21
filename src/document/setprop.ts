// NOVA document - typed property commands with safe drag coalescing.
import type { Command } from '../core/command-types.ts';
import type { Layer, NovaDocument } from '../project/types.ts';
import { findLayer } from './ops.ts';

type EditableLayerKey = Exclude<keyof Layer, 'id' | 'kind'>;

export function makeSetProp<K extends EditableLayerKey>(
  doc: NovaDocument,
  id: string,
  key: K,
  value: Layer[K],
): Command {
  const layer = findLayer(doc, id);
  if (!layer) throw new Error('NOVA_E_LAYER_NOT_FOUND');
  if (layer.locked && key !== 'locked') throw new Error('NOVA_E_LAYER_LOCKED');
  const before = structuredClone(layer[key]);
  const assertEditable = (): void => {
    if (layer.locked && key !== 'locked') throw new Error('NOVA_E_LAYER_LOCKED');
  };
  let applyLatest = (): void => { assertEditable(); layer[key] = value; };

  return {
    id: `set:${id}:${String(key)}`,
    label: `Set ${String(key)}`,
    mergeKey: `set:${id}:${String(key)}`,
    execute: () => applyLatest(),
    undo: () => { layer[key] = structuredClone(before) as Layer[K]; },
    mergeInto: (next: Command) => {
      // Apply first. Only after success does redo behavior advance to the latest value.
      next.execute();
      applyLatest = () => next.execute();
    },
  };
}
