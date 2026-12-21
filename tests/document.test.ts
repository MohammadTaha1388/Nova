// Tests: document validation, layer commands, duplication and ordering.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CommandStack } from '../src/core/commands.ts';
import { createDocument, newLayer, makeAddLayer, makeDeleteLayer, makeDuplicateLayer, makeReorderLayer } from '../src/document/ops.ts';
import { makeSetProp } from '../src/document/setprop.ts';

test('add layer undo redo', () => {
  const doc = createDocument('d', 100, 100); const stack = new CommandStack(); const layer = newLayer('shape', 'bg');
  stack.execute(makeAddLayer(doc, layer)); stack.undo(); assert.equal(doc.layers.length, 0);
  stack.redo(); assert.equal(doc.layers[0].id, layer.id);
});

test('delete layer restores original position on undo', () => {
  const doc = createDocument('d', 100, 100); const stack = new CommandStack();
  const a = newLayer('shape', 'a'); const b = newLayer('shape', 'b');
  stack.execute(makeAddLayer(doc, a)); stack.execute(makeAddLayer(doc, b));
  stack.execute(makeDeleteLayer(doc, b.id)); stack.undo();
  assert.deepEqual(doc.layers.map((layer) => layer.id), [a.id, b.id]);
});

test('duplicate layer creates a deep independent copy', () => {
  const doc = createDocument('d', 100, 100); const stack = new CommandStack();
  const layer = newLayer('shape', 'original'); stack.execute(makeAddLayer(doc, layer));
  stack.execute(makeDuplicateLayer(doc, layer.id));
  assert.equal(doc.layers.length, 2); assert.notEqual(doc.layers[0].id, doc.layers[1].id);
  assert.equal(doc.layers[1].name, 'original copy');
  assert.notEqual(doc.layers[0].transform, doc.layers[1].transform);
});

test('reorder layer is undoable and redoable', () => {
  const doc = createDocument('d', 100, 100); const stack = new CommandStack();
  const a = newLayer('shape', 'a'); const b = newLayer('shape', 'b');
  stack.execute(makeAddLayer(doc, a)); stack.execute(makeAddLayer(doc, b));
  stack.execute(makeReorderLayer(doc, b.id, 0)); assert.equal(doc.layers[0].id, b.id);
  stack.undo(); assert.equal(doc.layers[0].id, a.id);
  stack.redo(); assert.equal(doc.layers[0].id, b.id);
});

test('duplicate layer IDs are rejected without mutating document', () => {
  const doc = createDocument('d', 100, 100); const layer = newLayer('shape', 'a');
  doc.layers.push(layer);
  assert.throws(() => makeAddLayer(doc, layer).execute(), /NOVA_E_DUPLICATE_LAYER_ID/);
  assert.equal(doc.layers.length, 1);
});

test('setprop merge undo and redo use the final value', () => {
  const doc = createDocument('d', 100, 100); const stack = new CommandStack();
  const layer = newLayer('shape', 'a'); stack.execute(makeAddLayer(doc, layer));
  stack.execute(makeSetProp(doc, layer.id, 'name', 'x'));
  stack.execute(makeSetProp(doc, layer.id, 'name', 'y'));
  assert.equal(layer.name, 'y'); stack.undo(); assert.equal(layer.name, 'a');
  stack.redo(); assert.equal(layer.name, 'y');
});

test('locked layer rejects ordinary edits', () => {
  const doc = createDocument('d', 100, 100); const layer = newLayer('shape', 'a');
  layer.locked = true; doc.layers.push(layer);
  assert.throws(() => makeSetProp(doc, layer.id, 'name', 'b'), /NOVA_E_LAYER_LOCKED/);
});

test('invalid document dimensions and names are rejected', () => {
  assert.throws(() => createDocument(' ', 100, 100), /NOVA_E_INVALID_DOCUMENT_NAME/);
  assert.throws(() => createDocument('x', 0, 100), /NOVA_E_INVALID_DOCUMENT_WIDTH/);
  assert.throws(() => createDocument('x', 100, 100, 0), /NOVA_E_INVALID_DOCUMENT_DPI/);
});
