// Tests: typed EventBus dispatch, once, off, listener count, isolation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/events.ts';

type E = { ping: { n: number } };

test('emit delivers typed payload to subscribers', () => {
  const b = new EventBus<E>();
  let got = 0;
  b.on('ping', (p) => { got = p.n; });
  b.emit('ping', { n: 42 });
  assert.equal(got, 42);
});

test('unsubscribe stops delivery', () => {
  const b = new EventBus<E>();
  let calls = 0;
  const off = b.on('ping', () => { calls++; });
  off();
  b.emit('ping', { n: 1 });
  assert.equal(calls, 0);
});

test('once fires exactly once', () => {
  const b = new EventBus<E>();
  let calls = 0;
  b.once('ping', () => { calls++; });
  b.emit('ping', { n: 1 });
  b.emit('ping', { n: 2 });
  assert.equal(calls, 1);
  assert.equal(b.listenerCount('ping'), 0);
});

test('handler isolation: one throwing handler does not stop others', () => {
  const b = new EventBus<E>();
  let calls = 0;
  b.on('ping', () => { throw new Error('boom'); });
  b.on('ping', () => { calls++; });
  b.emit('ping', { n: 1 });
  assert.equal(calls, 1);
});
