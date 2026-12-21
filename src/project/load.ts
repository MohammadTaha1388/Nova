// NOVA .nova format - parsing, migration and runtime validation.
import { SCHEMA_VERSION } from './types.ts';
import type { NovaProject, Layer, LayerKind } from './types.ts';
import { canonicalStringify, fnv1a } from './serialize.ts';

const LAYER_KINDS: readonly LayerKind[] = ['image', 'text', 'shape', 'group'];
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function migrateV0(old: any): NovaProject {
  const oldDocument = isRecord(old?.document) ? old.document : (isRecord(old) ? old : {});
  const now = new Date().toISOString();
  const layers = Array.isArray(oldDocument.layers) ? oldDocument.layers : [];
  return {
    schemaVersion: 1,
    appVersion: typeof old?.appVersion === 'string' ? old.appVersion : '0.1.0',
    document: {
      id: typeof oldDocument.id === 'string' ? oldDocument.id : 'legacy-document',
      name: typeof oldDocument.name === 'string' && oldDocument.name.trim() ? oldDocument.name : 'Imported project',
      width: isFiniteNumber(oldDocument.width) && oldDocument.width > 0 ? oldDocument.width : 1000,
      height: isFiniteNumber(oldDocument.height) && oldDocument.height > 0 ? oldDocument.height : 1000,
      dpi: isFiniteNumber(oldDocument.dpi) && oldDocument.dpi > 0 ? oldDocument.dpi : 96,
      background: typeof oldDocument.background === 'string' ? oldDocument.background : '#ffffff',
      layers,
    },
    assets: isRecord(old?.assets) ? old.assets as NovaProject['assets'] : {},
    metadata: isRecord(old?.metadata)
      ? {
          createdAt: typeof old.metadata.createdAt === 'string' ? old.metadata.createdAt : now,
          modifiedAt: typeof old.metadata.modifiedAt === 'string' ? old.metadata.modifiedAt : now,
        }
      : { createdAt: now, modifiedAt: now },
  };
}

function validateLayer(value: unknown, index: number): asserts value is Layer {
  if (!isRecord(value)) throw new Error(`NOVA_E_INVALID_LAYER_${index}`);
  if (typeof value.id !== 'string' || !value.id.trim()) throw new Error(`NOVA_E_INVALID_LAYER_ID_${index}`);
  if (typeof value.name !== 'string' || !value.name.trim()) throw new Error(`NOVA_E_INVALID_LAYER_NAME_${index}`);
  if (!LAYER_KINDS.includes(value.kind as LayerKind)) throw new Error(`NOVA_E_INVALID_LAYER_KIND_${index}`);
  if (typeof value.visible !== 'boolean' || typeof value.locked !== 'boolean') throw new Error(`NOVA_E_INVALID_LAYER_FLAGS_${index}`);
  if (!isRecord(value.transform) || !isRecord(value.adjustments)) throw new Error(`NOVA_E_INVALID_LAYER_DATA_${index}`);
  for (const key of ['x', 'y', 'scaleX', 'scaleY', 'rotation'] as const) {
    if (!isFiniteNumber(value.transform[key])) throw new Error(`NOVA_E_INVALID_TRANSFORM_${index}`);
  }
  if (typeof value.transform.flipH !== 'boolean' || typeof value.transform.flipV !== 'boolean') throw new Error(`NOVA_E_INVALID_TRANSFORM_${index}`);
  for (const key of ['brightness', 'contrast', 'saturation', 'temperature', 'tint', 'opacity'] as const) {
    if (!isFiniteNumber(value.adjustments[key])) throw new Error(`NOVA_E_INVALID_ADJUSTMENTS_${index}`);
  }
  if (value.children !== undefined && (!Array.isArray(value.children) || !value.children.every((item) => typeof item === 'string'))) {
    throw new Error(`NOVA_E_INVALID_LAYER_CHILDREN_${index}`);
  }
}

export function validateProject(value: unknown): asserts value is NovaProject {
  if (!isRecord(value)) throw new Error('NOVA_E_INVALID_PROJECT');
  if (value.schemaVersion !== SCHEMA_VERSION) throw new Error('NOVA_E_INVALID_PROJECT_VERSION');
  if (typeof value.appVersion !== 'string' || !value.appVersion.trim()) throw new Error('NOVA_E_INVALID_APP_VERSION');
  const doc = value.document;
  if (!isRecord(doc)) throw new Error('NOVA_E_INVALID_DOCUMENT');
  if (typeof doc.id !== 'string' || !doc.id.trim() || typeof doc.name !== 'string' || !doc.name.trim()) throw new Error('NOVA_E_INVALID_DOCUMENT_IDENTITY');
  if (!isFiniteNumber(doc.width) || doc.width <= 0 || !Number.isInteger(doc.width) || doc.width > 32768) throw new Error('NOVA_E_INVALID_DOCUMENT_WIDTH');
  if (!isFiniteNumber(doc.height) || doc.height <= 0 || !Number.isInteger(doc.height) || doc.height > 32768) throw new Error('NOVA_E_INVALID_DOCUMENT_HEIGHT');
  if (!isFiniteNumber(doc.dpi) || doc.dpi < 1 || doc.dpi > 2400) throw new Error('NOVA_E_INVALID_DOCUMENT_DPI');
  if (typeof doc.background !== 'string' || !Array.isArray(doc.layers)) throw new Error('NOVA_E_INVALID_DOCUMENT_CONTENT');
  const ids = new Set<string>();
  doc.layers.forEach((layer, index) => {
    validateLayer(layer, index);
    if (ids.has(layer.id)) throw new Error('NOVA_E_DUPLICATE_LAYER_ID');
    ids.add(layer.id);
  });
  if (!isRecord(value.assets)) throw new Error('NOVA_E_INVALID_ASSETS');
  for (const [key, asset] of Object.entries(value.assets)) {
    if (!isRecord(asset) || typeof asset.id !== 'string' || asset.id !== key ||
      typeof asset.hash !== 'string' || typeof asset.relPath !== 'string' || typeof asset.mime !== 'string') {
      throw new Error('NOVA_E_INVALID_ASSET');
    }
  }
  if (!isRecord(value.metadata) || typeof value.metadata.createdAt !== 'string' || typeof value.metadata.modifiedAt !== 'string') {
    throw new Error('NOVA_E_INVALID_METADATA');
  }
}

export function deserialize(raw: string): NovaProject {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error('NOVA_E_PARSE'); }

  const envelope = isRecord(parsed) ? parsed : undefined;
  const isEnvelope = envelope?.format === 'nova';
  const version = isEnvelope ? envelope.schemaVersion : 0;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) throw new Error('NOVA_E_INVALID_VERSION');
  if (version > SCHEMA_VERSION) throw new Error('NOVA_E_FUTURE_VERSION');

  let current: unknown;
  if (isEnvelope) {
    if (!Object.prototype.hasOwnProperty.call(envelope, 'payload') || typeof envelope.checksum !== 'string') {
      throw new Error('NOVA_E_INVALID_ENVELOPE');
    }
    if (isRecord(envelope.payload) && envelope.payload.schemaVersion !== version) throw new Error('NOVA_E_VERSION_MISMATCH');
    if (fnv1a(canonicalStringify(envelope.payload)) !== envelope.checksum) throw new Error('NOVA_E_CHECKSUM_MISMATCH');
    current = envelope.payload;
  } else {
    current = parsed;
  }

  for (let currentVersion = version; currentVersion < SCHEMA_VERSION; currentVersion++) {
    if (currentVersion === 0) current = migrateV0(current);
    else throw new Error(`NOVA_E_NO_MIGRATION_${currentVersion}`);
  }
  validateProject(current);
  return current;
}
