// Tests: .nova serialization, checksum, migrations and runtime validation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serialize, fnv1a, canonicalStringify } from '../src/project/serialize.ts';
import { deserialize } from '../src/project/load.ts';
import { SCHEMA_VERSION } from '../src/project/types.ts';

const project = () => ({
  schemaVersion: SCHEMA_VERSION, appVersion: '0.2.0',
  document: { id: 'doc1', name: 'T', width: 100, height: 80, dpi: 96, background: '#fff', layers: [] },
  assets: {}, metadata: { createdAt: 't', modifiedAt: 't' },
});

test('roundtrip preserves payload', () => {
  const value = project(); const back = deserialize(serialize(value));
  assert.equal(back.document.name, 'T'); assert.equal(back.document.width, 100);
});

test('checksum detects corruption', () => {
  const raw = serialize(project()); const broken = raw.replace('100', '999');
  assert.throws(() => deserialize(broken), /NOVA_E_CHECKSUM_MISMATCH/);
});

test('migrates minimal legacy v0 project with defaults', () => {
  const value = deserialize(JSON.stringify({ document: { name: 'old' } }));
  assert.equal(value.schemaVersion, 1); assert.equal(value.document.name, 'old');
  assert.equal(value.document.width, 1000);
});

test('rejects future versions', () => {
  const envelope = JSON.parse(serialize(project())); envelope.schemaVersion = 99;
  assert.throws(() => deserialize(JSON.stringify(envelope)), /NOVA_E_FUTURE_VERSION/);
});

test('rejects envelope and payload version mismatch', () => {
  const envelope = JSON.parse(serialize(project())); envelope.payload.schemaVersion = 2;
  envelope.checksum = fnv1a(canonicalStringify(envelope.payload));
  assert.throws(() => deserialize(JSON.stringify(envelope)), /NOVA_E_VERSION_MISMATCH/);
});

test('rejects malformed payload even when checksum is valid', () => {
  const envelope = JSON.parse(serialize(project())); envelope.payload.document.layers = 'not-an-array';
  envelope.checksum = fnv1a(canonicalStringify(envelope.payload));
  assert.throws(() => deserialize(JSON.stringify(envelope)), /NOVA_E_INVALID_DOCUMENT_CONTENT/);
});

test('rejects duplicate layer IDs', () => {
  const envelope = JSON.parse(serialize(project()));
  const baseLayer = { id: 'same', kind: 'shape', name: 'A', visible: true, locked: false,
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, flipH: false, flipV: false },
    adjustments: { brightness: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, opacity: 1 } };
  envelope.payload.document.layers = [baseLayer, { ...baseLayer }];
  envelope.checksum = fnv1a(canonicalStringify(envelope.payload));
  assert.throws(() => deserialize(JSON.stringify(envelope)), /NOVA_E_DUPLICATE_LAYER_ID/);
});

test('rejects missing envelope payload', () => {
  assert.throws(() => deserialize(JSON.stringify({ format: 'nova', schemaVersion: 1, checksum: '123' })), /NOVA_E_INVALID_ENVELOPE/);
});

test('fnv1a deterministic', () => {
  assert.equal(fnv1a('nova'), fnv1a('nova')); assert.notEqual(fnv1a('nova'), fnv1a('nova '));
});

test('canonicalStringify sorts keys', () => {
  assert.equal(canonicalStringify({ b: 1, a: 2 }), '{"a":2,"b":1}');
});
