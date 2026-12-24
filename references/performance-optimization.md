# Performance Optimization

Keep render times predictable on both GPU workstations and CPU/SwiftShader containers.

## High-Impact Wins

1. **`InstancedMesh` for Repetition:** Render rows of lockers, desks, fence posts, trees, streetlights, and sidewalk tiles with instancing instead of hundreds of separate draw calls.
2. **Material & Geometry Caching:** Deduplicate identical box sizes and classic plastic materials inside `materials.ts`.
3. **Shadow Frustum Tightening:** Only cast shadows from hero characters, primary furniture, and architectural walls—turn `castShadow = false` on tiny decals, grass tufts, and far skyline boxes.
4. **Adaptive Preview Settings:** Use 1024px shadow maps and 540×960 or 1080×1920 for preview passes; bump to 2048px shadows and 1440x2560 only for the final master.
5. **Chunked Parallelism:** Keep headless Chromium concurrency modest (`1–2` workers in containers with <8 GB RAM) to avoid OOM thrashing.
6. **Zero Runtime Texture Baking Inside Frame Loop:** Generate all `CanvasTexture` face decals and stud maps once during scene initialization, never inside `evaluateFrame()`.
