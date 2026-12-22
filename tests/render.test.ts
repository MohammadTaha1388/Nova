// Tests: SVG renderer output correctness.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderSvg } from '../src/render/svg.ts';
import { createDocument, newLayer } from '../src/document/ops.ts';

test('renders empty document with background and viewBox', () => {
  const doc = createDocument('d', 200, 100);
  const svg = renderSvg(doc);
  assert.match(svg, /<svg [^>]*viewBox="0 0 200 100"/);
  assert.match(svg, /fill="#ffffff"/);
});

test('renders a rect shape layer with transform', () => {
  const doc = createDocument('d', 200, 200);
  const l = newLayer('shape', 'box');
  l.shape = { type: 'rect', fill: '#ff0000', stroke: '#000', strokeWidth: 2, width: 50, height: 30 };
  l.transform = { x: 10, y: 20, scaleX: 1, scaleY: 1, rotation: 0, flipH: false, flipV: false };
  doc.layers.push(l);
  const svg = renderSvg(doc);
  assert.match(svg, /<rect width="50" height="30" fill="#ff0000"/);
  assert.match(svg, /translate\(10 20\)/);
});

test('hides invisible layers and applies opacity', () => {
  const doc = createDocument('d', 100, 100);
  const a = newLayer('shape', 'a');
  a.shape = { type: 'rect', fill: '#0f0', stroke: 'none', strokeWidth: 0, width: 10, height: 10 };
  const b = newLayer('shape', 'b');
  b.shape = { type: 'rect', fill: '#00f', stroke: 'none', strokeWidth: 0, width: 10, height: 10 };
  b.visible = false;
  const c = newLayer('shape', 'c');
  c.shape = { type: 'rect', fill: '#f00', stroke: 'none', strokeWidth: 0, width: 10, height: 10 };
  c.adjustments.opacity = 0.5;
  doc.layers.push(a, b, c);
  const svg = renderSvg(doc);
  assert.match(svg, /#0f0/);
  assert.doesNotMatch(svg, /#00f/);
  assert.match(svg, /opacity="0.5"/);
});

test('renders nested group children recursively', () => {
  const doc = createDocument('d', 100, 100);
  const child = newLayer('shape', 'kid');
  child.shape = { type: 'ellipse', fill: '#abc', stroke: 'none', strokeWidth: 0, width: 20, height: 20 };
  const group = newLayer('group', 'g');
  group.children = [child.id];
  doc.layers.push(child, group);
  const svg = renderSvg(doc);
  assert.match(svg, /<ellipse/);
});

test('escapes user text content', () => {
  const doc = createDocument('d', 100, 100);
  const l = newLayer('text', 't');
  l.text = { content: '<script>alert(1)</script>', fontFamily: 'Arial', fontSize: 12, weight: 400, align: 'left', color: '#000' };
  doc.layers.push(l);
  const svg = renderSvg(doc);
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /&lt;script&gt;/);
});

test('renders project input (not just document)', () => {
  const doc = createDocument('d', 50, 50);
  const proj = { schemaVersion: 2, appVersion: 'x', document: doc, assets: {}, metadata: { createdAt: '', modifiedAt: '' } } as any;
  const svg = renderSvg(proj);
  assert.match(svg, /viewBox="0 0 50 50"/);
});
