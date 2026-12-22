# NOVA Studio

Lightweight, offline-first, AI-native creative suite core. A zero-dependency
TypeScript library providing the document model, undo/redo engine, and `.nova`
project serialization format.

## Requirements

- Node.js >= 20 (tested on 22)

## Install

```bash
npm install
```

## Scripts

```bash
npm run typecheck   # strict TypeScript check (tsc --noEmit)
npm test           # unit tests via node --test
npm run check      # typecheck + test together
```

## Architecture

- `src/core/` — undo/redo `CommandStack`, `Command`/`CompositeCommand` contract,
  typed `EventBus`, collision-resistant ID generator.
- `src/document/` — undoable layer command factories (add/delete/duplicate/move/
  group/ungroup, property sets with drag coalescing).
- `src/project/` — `.nova` serialization (canonical JSON + FNV-1a checksum),
  safe deserialization with a versioned migration chain, and named snapshots.
- `src/selection/` — ordered, deduplicated layer-id selection model.

## Data format

Projects are saved as a `nova` envelope:

```json
{
  "format": "nova",
  "schemaVersion": 2,
  "checksum": "<fnv1a of canonical payload>",
  "payload": { "schemaVersion": 2, "document": { ... }, ... }
}
```

Future schema versions are rejected on load; older versions migrate forward
through a versioned chain (`MIGRATIONS` in `src/project/load.ts`).

## Error codes

| Code | Meaning |
| --- | --- |
| `NOVA_E_PARSE` | Invalid JSON |
| `NOVA_E_INVALID_VERSION` | Non-integer / negative schema version |
| `NOVA_E_FUTURE_VERSION` | Schema newer than this build supports |
| `NOVA_E_CHECKSUM_MISMATCH` | Payload failed integrity check |
| `NOVA_E_NO_MIGRATION_<v>` | Missing migration step for version `v` |
| `NOVA_E_LAYER_NOT_FOUND` | Layer id not found in document |
| `NOVA_E_NESTED_TX` | Nested `CommandStack.run()` transaction |
