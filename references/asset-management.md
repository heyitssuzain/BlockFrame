# Asset Management

Clean asset hygiene prevents missing textures, bloated repos, and broken cross-machine renders.

## Recommended Project Asset Layout

```text
projects/<slug>/assets/
  models/       // Optional external GLB/glTF props (compressed, meter/stud scaled)
  textures/     // Custom PNG/WebP decals (prefer procedural CanvasTexture first)
  audio/
    raw/        // Original untouched user recordings (never overwrite)
    tts/        // Synthesized per-line WAVs
    sfx/        // Licensed or procedural foley
    music/      // Licensed background cues
    processed/  // Normalized 48 kHz WAV stems & master.wav
```

## GLB/glTF Hygiene

- Prefer embedded textures or co-located relative paths.
- Keep prop triangle counts modest (under ~5,000 tris for hero props, ~500 for background clutter) so software WebGL stays responsive.
- Apply scale/rotation transforms cleanly before export and verify forward axis (`-Z`) matches [engine-architecture.md](./engine-architecture.md).

## Checksum Integrity

Compute SHA-256 hashes for every external file via [../scripts/inspect-assets.ts](../scripts/inspect-assets.ts) and persist them inside `asset-manifest.json`.
