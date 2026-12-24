# Changelog

All notable changes to **BLOCKFRAME Ultimate** (`roblox-cinematic-studio`) are documented here.

## [2.0.0] - 2026-12-23

### Added
- Full modular TypeScript production engine under `src/`:
  - `src/core/`: strict Zod schemas, seeded PRNG (`mulberry32`), path-traversal guards, secret-redacting logger, env config loader.
  - `src/engine/story/`: deterministic story generator, retention scoring, storyboard converter, continuity validator.
  - `src/engine/characters/`: canonical **R6 (6-part)** and **R15 (15-part)** Three.js rigs, joint limits, 12 face SVG/CanvasTexture decals, hair, accessories, presets, and automated integrity checks.
  - `src/engine/world/`: 6 procedural environments (`school-hallway`, `classroom`, `house-room`, `street`, `shop`, `park-outdoor`), deterministic seeding, collision boxes, procedural textures, glTF 2.0 export.
  - `src/engine/animation/`: 15 clips on R6/R15, quaternion slerp blending, seeded blinking, timeline validation.
  - `src/engine/camera/`: shot presets, easing, follow actor, deterministic shake, fade-black, overlap validation.
  - `src/engine/lighting/`: 10 cinematic lighting presets and Draft/Preview/High/Final quality tiers.
  - `src/engine/voiceover/`: provider-independent adapters (`imported`, `local-guide`, `local-sapi`, `openai`, `elevenlabs`), pronunciation dict, retry/timeout, SHA-256 disk cache.
  - `src/engine/audio/`: original procedural foley & music WAV synthesis, FFmpeg timeline mix, sidechain ducking, EBU R128 loudnorm, clipping detection.
  - `src/engine/subtitles/`: SRT & WebVTT export, word-level timing, safe-zone wrapping, overlap validation.
  - `src/engine/render/`: built-in headless Chrome WebGL2 CDP + FFmpeg H.264/AAC TV-range `yuv420p` MP4 renderer with resume support, plus optional Remotion bridge (`src/remotion/`).
  - `src/engine/qa/`: automated QC report runner across all pipeline layers.
  - `src/engine/ai/`: env-gated OpenAI/Gemini adapters + deterministic local fallback.
  - `src/orchestrator/`: project creation, loading, audio/subtitle build, render pipeline.
  - `src/preview/`: local 3D Preview & Project Editing web server.
  - `src/cli/`: unified `blockframe` CLI (`doctor`, `create`, `validate`, `build-audio`, `build-subtitles`, `render`, `qa`, `preview`).
- 7 Vitest test suites (19 passing tests).
- Complete playable `examples/locker-mystery/` project plus verified 6s `540x960` `sample-preview.mp4`, contact sheet, and QC/render reports.
- Hardened and corrected starter scripts, verified end-to-end pipeline, and added comprehensive public documentation in `README.md`.

### Fixed
- `scripts/generate-contact-sheet.ts`: fixed unterminated regex literal syntax error on line 54.
- `scripts/build-scene.ts`: fixed R6/R15 discrepancy; now outputs true 6-part R6 or 15-part R15 hierarchy and resolves character palettes.
- `scripts/inspect-assets.ts`: fixed silent 0-asset false pass when given `project.json`; added SHA-256 verification and path-traversal protection.
- `scripts/validate-project.ts`, `validate-audio.ts`, `validate-render.ts`: hardened with `--strict`, clipping/black-frame detection, and JSON report output.
- Fixed JPEG full-range `yuvj420p` -> universal TV-range `yuv420p` encoding.
- Fixed locker door hinge swing direction and Devon cap/hair Z-fighting discovered during visual contact-sheet inspection.

## [1.0.0] - 2026-12-23
- Initial documentation/specification package with 28 references, 20 workflows, 9 templates, and 6 starter scripts.
