// NOVA document ops - factories for undoable layer commands.
import type { Command } from '../core/command-types.ts';
import { createId } from '../core/ids.ts';
import type { NovaDocument, Layer, LayerKind, Transform, Adjustments } from '../project/types.ts';

export const baseTransform = (): Transform =>
  ({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, flipH: false, flipV: false });
export const baseAdjust = (): Adjustments =>
  ({ brightness: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, opacity: 1 });

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export function createDocument(name: string, w: number, h: number, dpi = 96): NovaDocument {
  return { id: createId('doc'), name, width: w, height: h, dpi, background: '#ffffff', layers: [] };
}

export function newLayer(kind: LayerKind, name: string): Layer {
  return { id: createId('ly'), kind, name, visible: true, locked: false,
    blend: 'normal', transform: baseTransform(), adjustments: baseAdjust() };
}

export function findLayer(doc: NovaDocument, id: string): Layer | undefined {
  return doc.layers.find((l) => l.id === id);
}

// Deep-clone a layer with a fresh id so duplicated layers are independent.
export function cloneLayer(layer: Layer): Layer {
  return {
    ...layer,
    id: createId('ly'),
    transform: { ...layer.transform },
    adjustments: { ...layer.adjustments },
    text: layer.text ? { ...layer.text } : undefined,
    shape: layer.shape ? { ...layer.shape, points: layer.shape.points ? [...layer.shape.points] : undefined } : undefined,
    children: layer.children ? [...layer.children] : undefined,
    effects: layer.effects ? layer.effects.map((e) => ({ ...e, params: { ...e.params } })) : undefined,
  };
}

export function makeAddLayer(doc: NovaDocument, layer: Layer): Command {
  return { id: 'add:' + layer.id, label: 'Add ' + layer.kind,
    execute: () => { doc.layers.push(layer); },
    undo: () => { doc.layers = doc.layers.filter((l) => l.id !== layer.id); } };
}

export function makeDeleteLayer(doc: NovaDocument, id: string): Command {
  let idx = -1; let removed: Layer | undefined;
  return { id: 'del:' + id, label: 'Delete layer',
    execute: () => {
      idx = doc.layers.findIndex((l) => l.id === id);
      if (idx < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      removed = doc.layers[idx];
      doc.layers.splice(idx, 1);
    },
    undo: () => { if (removed) doc.layers.splice(idx, 0, removed); } };
}

export function makeDuplicateLayer(doc: NovaDocument, id: string): Command {
  let copy: Layer | undefined;
  return { id: 'dup:' + id, label: 'Duplicate layer',
    execute: () => {
      const idx = doc.layers.findIndex((l) => l.id === id);
      if (idx < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      copy = cloneLayer(doc.layers[idx]);
      doc.layers.splice(idx + 1, 0, copy);
    },
    undo: () => { if (copy) doc.layers = doc.layers.filter((l) => l.id !== copy!.id); } };
}

export function makeMoveLayer(doc: NovaDocument, id: string, delta: number): Command {
  let from = -1; let to = -1;
  return { id: 'move:' + id + ':' + delta, label: delta < 0 ? 'Move layer up' : 'Move layer down',
    execute: () => {
      from = doc.layers.findIndex((l) => l.id === id);
      if (from < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      to = clamp(from + delta, 0, doc.layers.length - 1);
      if (to !== from) { const [l] = doc.layers.splice(from, 1); doc.layers.splice(to, 0, l); }
    },
    undo: () => { if (to !== from) { const [l] = doc.layers.splice(to, 1); doc.layers.splice(from, 0, l); } } };
}

export function makeGroupLayers(doc: NovaDocument, childIds: string[], name = 'Group'): Command {
  const group = newLayer('group', name);
  group.children = [...childIds];
  return { id: 'group:' + group.id, label: 'Group layers',
    execute: () => { doc.layers.push(group); },
    undo: () => { doc.layers = doc.layers.filter((l) => l.id !== group.id); } };
}

export function makeUngroupLayer(doc: NovaDocument, groupId: string): Command {
  let idx = -1; let removed: Layer | undefined;
  return { id: 'ungroup:' + groupId, label: 'Ungroup',
    execute: () => {
      idx = doc.layers.findIndex((l) => l.id === groupId);
      if (idx < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      removed = doc.layers[idx];
      doc.layers.splice(idx, 1);
    },
    undo: () => { if (removed) doc.layers.splice(idx, 0, removed); } };
}
