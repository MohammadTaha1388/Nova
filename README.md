# NOVA Studio

Lightweight, offline-first, AI-native creative suite engine. A zero-dependency
TypeScript library providing the document model, undo/redo engine, `.nova`
project serialization, and an SVG renderer — now usable end-to-end via a CLI.

## Requirements

- Node.js >= 20 (tested on 22)

## Quick start (CLI)

```bash
npm install

# Generate a sample .nova project file
npm run demo > sample.nova

# Render that project to SVG
node --experimental-strip-types src/cli.ts svg sample.nova > sample.svg

# Or render a built-in demo directly to SVG
npm run demo-svg > demo.svg
```

The SVG opens in any browser or editor and reflects the layer model:
transforms, opacity, blend modes, shapes, text, and nested groups.

## Scripts

```bash
npm run typecheck   # strict TypeScript check (tsc --noEmit)
npm test           # unit tests via node --test
npm run check      # typecheck + test together
npm run demo       # sample .nova to stdout
npm run demo-svg   # sample SVG to stdout
```

## Architecture

- `src/core/` — undo/redo `CommandStack`, `Command`/`CompositeCommand` contract,
  typed `EventBus`, collision-resistant ID generator.
- `src/document/` — undoable layer command factories (add/delete/duplicate/move/
  group/ungroup, property sets with drag coalescing).
- `src/project/` — `.nova` serialization (canonical JSON + FNV-1a checksum),
  safe deserialization with a versioned migration chain, and named snapshots.
- `src/selection/` — ordered, deduplicated layer-id selection model.
- `src/render/` — SVG renderer (`renderSvg`) for documents and projects.
- `src/index.ts` — public API barrel. `src/cli.ts` — command-line entry point.

## Library usage

```ts
import { createDocument, newLayer, renderSvg } from './src/index.ts';

const doc = createDocument('poster', 800, 600);
const box = newLayer('shape', 'box');
box.shape = { type: 'rect', fill: '#3498db', stroke: 'none', strokeWidth: 0, width: 200, height: 100 };
doc.layers.push(box);

const svg = renderSvg(doc);
```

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
