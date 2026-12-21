// NOVA document operations - undoable layer commands and document helpers.
import type { Command } from '../core/command-types.ts';
import { createId } from '../core/ids.ts';
import type { NovaDocument, Layer, LayerKind, Transform, Adjustments } from '../project/types.ts';

export const baseTransform = (): Transform => ({
  x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, flipH: false, flipV: false,
});

export const baseAdjust = (): Adjustments => ({
  brightness: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, opacity: 1,
});

export function createDocument(name: string, width: number, height: number, dpi = 96): NovaDocument {
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 256) throw new Error('NOVA_E_INVALID_DOCUMENT_NAME');
  if (!Number.isInteger(width) || width < 1 || width > 32768) throw new Error('NOVA_E_INVALID_DOCUMENT_WIDTH');
  if (!Number.isInteger(height) || height < 1 || height > 32768) throw new Error('NOVA_E_INVALID_DOCUMENT_HEIGHT');
  if (!Number.isFinite(dpi) || dpi < 1 || dpi > 2400) throw new Error('NOVA_E_INVALID_DOCUMENT_DPI');
  return {
    id: createId('doc'), name: normalizedName, width, height, dpi,
    background: '#ffffff', layers: [],
  };
}

export function newLayer(kind: LayerKind, name: string): Layer {
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 256) throw new Error('NOVA_E_INVALID_LAYER_NAME');
  return {
    id: createId('ly'), kind, name: normalizedName, visible: true, locked: false,
    transform: baseTransform(), adjustments: baseAdjust(),
  };
}

export function findLayer(doc: NovaDocument, id: string): Layer | undefined {
  return doc.layers.find((layer) => layer.id === id);
}

export function makeAddLayer(doc: NovaDocument, layer: Layer): Command {
  let inserted = false;
  return {
    id: `add:${layer.id}`,
    label: `Add ${layer.kind}`,
    execute: () => {
      if (doc.layers.some((item) => item.id === layer.id)) throw new Error('NOVA_E_DUPLICATE_LAYER_ID');
      doc.layers.push(layer);
      inserted = true;
    },
    undo: () => {
      if (!inserted) return;
      const index = doc.layers.indexOf(layer);
      if (index < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      doc.layers.splice(index, 1);
      inserted = false;
    },
  };
}

export function makeDeleteLayer(doc: NovaDocument, id: string): Command {
  let index = -1;
  let removed: Layer | undefined;
  return {
    id: `del:${id}`,
    label: 'Delete layer',
    execute: () => {
      index = doc.layers.findIndex((layer) => layer.id === id);
      if (index < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      removed = doc.layers[index];
      doc.layers.splice(index, 1);
    },
    undo: () => {
      if (!removed) throw new Error('NOVA_E_COMMAND_NOT_EXECUTED');
      if (doc.layers.some((layer) => layer.id === removed?.id)) throw new Error('NOVA_E_DUPLICATE_LAYER_ID');
      doc.layers.splice(Math.min(index, doc.layers.length), 0, removed);
    },
  };
}

export function makeReorderLayer(doc: NovaDocument, id: string, toIndex: number): Command {
  let fromIndex = -1;
  const move = (target: number): void => {
    const current = doc.layers.findIndex((layer) => layer.id === id);
    if (current < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
    const [layer] = doc.layers.splice(current, 1);
    doc.layers.splice(target, 0, layer);
  };
  return {
    id: `reorder:${id}:${toIndex}`,
    label: 'Reorder layer',
    execute: () => {
      fromIndex = doc.layers.findIndex((layer) => layer.id === id);
      if (fromIndex < 0) throw new Error('NOVA_E_LAYER_NOT_FOUND');
      if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex >= doc.layers.length) throw new Error('NOVA_E_INVALID_LAYER_INDEX');
      move(toIndex);
    },
    undo: () => {
      if (fromIndex < 0) throw new Error('NOVA_E_COMMAND_NOT_EXECUTED');
      move(fromIndex);
    },
  };
}

export function makeDuplicateLayer(doc: NovaDocument, id: string): Command {
  const source = findLayer(doc, id);
  if (!source) throw new Error('NOVA_E_LAYER_NOT_FOUND');
  const duplicate = structuredClone(source);
  duplicate.id = createId('ly');
  duplicate.name = `${source.name} copy`;
  return makeAddLayer(doc, duplicate);
}
