// Tests: layer reorder, duplicate, group/ungroup, rename, visibility, lock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CommandStack } from '../src/core/commands.ts';
import { createDocument, newLayer, makeAddLayer, makeDuplicateLayer, makeMoveLayer, makeGroupLayers, makeUngroupLayer } from '../src/document/ops.ts';
import { makeRenameLayer, makeSetVisible, makeSetLocked } from '../src/document/setprop.ts';

function threeLayers() {
  const doc = createDocument('d', 100, 100);
  const s = new CommandStack();
  const a = newLayer('shape', 'a');
  const b = newLayer('shape', 'b');
  const c = newLayer('shape', 'c');
  for (const l of [a, b, c]) s.execute(makeAddLayer(doc, l));
  return { doc, s, a, b, c };
}

test('move layer down and undo', () => {
  const { doc, s, a } = threeLayers();
  assert.deepEqual(doc.layers.map((l) => l.name), ['a', 'b', 'c']);
  s.execute(makeMoveLayer(doc, a.id, 1));
  assert.deepEqual(doc.layers.map((l) => l.name), ['b', 'a', 'c']);
  s.undo();
  assert.deepEqual(doc.layers.map((l) => l.name), ['a', 'b', 'c']);
});

test('move layer clamps at boundaries', () => {
  const { doc, s, a } = threeLayers();
  s.execute(makeMoveLayer(doc, a.id, -5));
  assert.deepEqual(doc.layers.map((l) => l.name), ['a', 'b', 'c']);
  s.execute(makeMoveLayer(doc, a.id, 99));
  assert.deepEqual(doc.layers.map((l) => l.name), ['b', 'c', 'a']);
});

test('duplicate clones with a fresh id', () => {
  const { doc, s, a } = threeLayers();
  s.execute(makeDuplicateLayer(doc, a.id));
  assert.equal(doc.layers.length, 4);
  const copy = doc.layers[1];
  assert.notEqual(copy.id, a.id);
  assert.equal(copy.name, a.name);
  s.undo();
  assert.equal(doc.layers.length, 3);
});

test('group records children and ungroup restores', () => {
  const { doc, s, a, b } = threeLayers();
  s.execute(makeGroupLayers(doc, [a.id, b.id], 'g'));
  const g = doc.layers[3];
  assert.equal(g.kind, 'group');
  assert.deepEqual(g.children, [a.id, b.id]);
  s.execute(makeUngroupLayer(doc, g.id));
  assert.equal(doc.layers.length, 3);
  s.undo();
  assert.equal(doc.layers.length, 4);
});

test('rename, visibility, lock round-trip through undo', () => {
  const { doc, s, a } = threeLayers();
  s.execute(makeRenameLayer(doc, a.id, 'renamed'));
  s.execute(makeSetVisible(doc, a.id, false));
  s.execute(makeSetLocked(doc, a.id, true));
  assert.equal(doc.layers[0].name, 'renamed');
  assert.equal(doc.layers[0].visible, false);
  assert.equal(doc.layers[0].locked, true);
  s.undo(); s.undo(); s.undo();
  assert.equal(doc.layers[0].name, 'a');
  assert.equal(doc.layers[0].visible, true);
  assert.equal(doc.layers[0].locked, false);
});
