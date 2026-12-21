# Changelog

## 0.2.0 - NOVA core hardening milestone

- Fixed merged property commands so redo restores the final merged value.
- Made undo/redo history transitions failure-safe.
- Added history limit validation and a clear-history operation.
- Added document/layer name and canvas dimension validation.
- Prevented duplicate layer IDs and made layer deletion undo restore the original position.
- Added undoable layer duplication and reordering.
- Replaced unrestricted `any` property edits with typed layer fields and locked-layer checks.
- Added runtime project validation, envelope/payload version consistency checks and safer legacy migration.
- Expanded automated tests and added a basic GitHub Actions verification workflow.
