# NOVA Studio Core

NOVA is an offline-first creative application project. This repository currently contains the TypeScript document model and editing core; it is **not yet a complete graphical design application**. A desktop/mobile UI, rendering pipeline, import/export system and AI features are future work.

## Included in this development snapshot

- Undo/redo command history with failure-safe state transitions and bounded history.
- Coalesced layer-property changes whose redo operation preserves the final drag value.
- Document and layer input validation, duplicate-ID protection and locked-layer edit protection.
- Undoable layer duplication and reordering.
- `.nova` project serialization, checksum verification, legacy v0 migration and runtime schema validation.
- Automated tests for the core behaviors.

## Requirements

- Node.js 22.6 or newer (the test command uses Node's built-in TypeScript stripping).
- npm.

## Setup and checks

```bash
npm install
npm test
npm run typecheck
```

## Project status

This is a core-engine development milestone, not a V1 release. The checksum uses FNV-1a to detect accidental corruption; it is not a cryptographic authenticity mechanism. Do not treat `.nova` files from untrusted sources as authenticated.

## Next milestones

1. Add complete schemas for optional text, shape and asset fields.
2. Add document-level operations and tests for asset lifecycle and group hierarchy.
3. Build a rendering layer and user interface.
4. Add safe import/export pipelines and accessibility checks.
5. Add AI assistance only after the offline editing workflow is stable.
