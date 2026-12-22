// Tests: ordered layer-id selection model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Selection } from '../src/selection/selection.ts';

test('add/remove/toggle maintain order and dedupe', () => {
  const s = new Selection();
  s.add('a'); s.add('b'); s.add('a');
  assert.deepEqual(s.toArray(), ['a', 'b']);
  s.remove('a');
  assert.deepEqual(s.toArray(), ['b']);
  s.toggle('b');
  assert.deepEqual(s.toArray(), []);
  s.toggle('c');
  assert.deepEqual(s.toArray(), ['c']);
});

test('set replaces, clear empties', () => {
  const s = new Selection();
  s.set(['x', 'y', 'x']);
  assert.deepEqual(s.toArray(), ['x', 'y']);
  assert.equal(s.size, 2);
  s.clear();
  assert.equal(s.isEmpty, true);
  assert.equal(s.size, 0);
});

test('change event fires with snapshot payload', () => {
  const s = new Selection();
  let payload: { ids: string[] } | undefined;
  s.events.on('change', (p) => { payload = p; });
  s.add('a');
  assert.deepEqual(payload, { ids: ['a'] });
});

test('selection is iterable', () => {
  const s = new Selection();
  s.set(['a', 'b']);
  assert.deepEqual([...s], ['a', 'b']);
});
