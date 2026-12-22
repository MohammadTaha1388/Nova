# NOVA 0.3 roadmap

This pack establishes a low-dependency browser editor prototype.

- Keep one shared document engine and separate applications loaded on demand.
- NOVA Photo: raster editing.
- NOVA Vector: vector illustration.
- NOVA Motion: animation.
- NOVA Audio: audio editing.
- Use TypeScript for the core and UI logic; consider Rust only for measured performance bottlenecks.
- Keep the initial UI dependency-light; do not load every suite application at startup.
- Add asset storage, thumbnails, proxy rendering, bounded caches, and dirty-region rendering before large-project support.
- Adobe compatibility must be delivered as independently tested import/export adapters. PSD, AI, INDD, AEP and PRPROJ are not supported by this preview.
