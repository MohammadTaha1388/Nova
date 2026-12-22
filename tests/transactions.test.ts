// Tests: CommandStack transactions (atomic group + rollback).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CommandStack } from '../src/core/commands.ts';
import { createDocument, newLayer, makeAddLayer } from '../src/document/ops.ts';
import { makeSetProp } from '../src/document/setprop.ts';

test('run() groups multiple commands into one undo step', () => {
  const doc = createDocument('d', 10, 10);
  const s = new CommandStack();
  const l = newLayer('shape', 'bg');
  s.run('Add + rename', (ex) => {
    ex(makeAddLayer(doc, l));
    ex(makeSetProp(doc, l.id, 'name', 'renamed'));
  });
  assert.equal(doc.layers.length, 1);
  assert.equal(doc.layers[0].name, 'renamed');
  s.undo(); // one undo reverts BOTH
  assert.equal(doc.layers.length, 0);
  assert.equal(s.canUndo, false);
});

test('run() rolls back partially-applied commands on error', () => {
  const doc = createDocument('d', 10, 10);
  const s = new CommandStack();
  const l = newLayer('shape', 'bg');
  assert.throws(() => s.run('boom', (ex) => {
    ex(makeAddLayer(doc, l));
    throw new Error('fail');
  }));
  assert.equal(doc.layers.length, 0);
  assert.equal(s.canUndo, false);
});

test('single-command run() records as one atomic step', () => {
  const doc = createDocument('d', 10, 10);
  const s = new CommandStack();
  const l = newLayer('shape', 'bg');
  s.run('add', (ex) => ex(makeAddLayer(doc, l)));
  assert.equal(s.depth, 1);
  s.undo();
  assert.equal(doc.layers.length, 0);
});

test('clear() empties undo/redo history', () => {
  const doc = createDocument('d', 10, 10);
  const s = new CommandStack();
  s.execute(makeAddLayer(doc, newLayer('shape', 'a')));
  s.clear();
  assert.equal(s.canUndo, false);
  assert.equal(s.canRedo, false);
  assert.equal(s.depth, 0);
});
