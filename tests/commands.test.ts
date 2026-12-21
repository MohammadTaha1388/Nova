// Tests: command history, failure safety and merge behavior.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CommandStack } from '../src/core/commands.ts';

const mk = (name: string, log: string[], key?: string, shouldThrow = false) => ({
  id: name, label: name, mergeKey: key,
  execute: () => { if (shouldThrow) throw new Error('execute failed'); log.push('+' + name); },
  undo: () => { if (shouldThrow) throw new Error('undo failed'); log.push('-' + name); },
  mergeInto: (next: any) => { next.execute(); },
});

test('execute and undo/redo restore state', () => {
  const log: string[] = [];
  const stack = new CommandStack();
  stack.execute(mk('a', log)); stack.execute(mk('b', log));
  stack.undo(); stack.undo(); stack.redo();
  assert.deepEqual(log, ['+a', '+b', '-b', '-a', '+a']);
});

test('new action clears redo branch', () => {
  const log: string[] = []; const stack = new CommandStack();
  stack.execute(mk('a', log)); stack.undo(); stack.execute(mk('b', log));
  assert.equal(stack.canRedo, false);
});

test('same mergeKey coalesces into one step', () => {
  const log: string[] = []; const stack = new CommandStack();
  stack.execute(mk('op', log, 'drag')); stack.execute(mk('op', log, 'drag')); stack.execute(mk('op', log, 'drag'));
  stack.undo();
  assert.deepEqual(log, ['+op', '+op', '+op', '-op']);
  assert.equal(stack.depth, 0);
});

test('failed undo keeps command in undo history', () => {
  const stack = new CommandStack();
  stack.execute({ id: 'bad-undo', label: 'bad undo', execute() {}, undo() { throw new Error('undo failed'); } });
  assert.throws(() => stack.undo(), /undo failed/);
  assert.equal(stack.canUndo, true);
});

test('failed redo keeps command in redo history', () => {
  const log: string[] = []; const stack = new CommandStack();
  const command = { id: 'flaky', label: 'flaky', attempts: 0,
    execute() { this.attempts++; if (this.attempts === 2) throw new Error('redo failed'); },
    undo() {} };
  stack.execute(command); stack.undo();
  assert.throws(() => stack.redo(), /redo failed/);
  assert.equal(stack.canRedo, true);
});

test('invalid history limit is rejected', () => {
  assert.throws(() => new CommandStack(0), /NOVA_E_INVALID_HISTORY_LIMIT/);
});

test('clear resets both history directions', () => {
  const log: string[] = []; const stack = new CommandStack();
  stack.execute(mk('a', log)); stack.undo(); stack.clear();
  assert.equal(stack.canUndo, false); assert.equal(stack.canRedo, false);
});
