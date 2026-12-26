# Contributing to BLOCKFRAME

Thank you for helping improve BLOCKFRAME's procedural 3D Roblox-inspired cinematography engine!

## Prerequisites
- Node.js `>= 20.0.0`
- FFmpeg & `ffprobe` on `PATH`
- Google Chrome or Microsoft Edge (for headless WebGL2 frame capture)

## Local Setup
```bash
npm install
npm run typecheck
npm run build
npm test
node dist/cli/index.js doctor
```

## Engineering Guidelines
1. **Preserve compatibility:** Keep existing scene JSON schemas, scripts, and CLI commands working. Add new schema fields as optional with safe defaults.
2. **Stay deterministic:** Frame evaluation must remain seek-safe and deterministic — never use `Math.random()` or `Date.now()` inside scene, animation, or camera evaluation.
3. **Verify real output:** When changing camera, blocking, lighting, world, or rendering code, run both unit tests and a real render + contact-sheet inspection.
4. **Honest status & QA:** Keep technical pass/fail checks separate from heuristic diagnostic scores. Never claim features work without test or render evidence.
5. **Respect Roblox-authentic aesthetics:** Preserve R6 (6-part) and R15 (15-part) blocky silhouettes and clean expressive faces.

## Adding a Shot Preset
Add an executable preset to `SHOT_LIBRARY` in `src/engine/camera/shotLibrary.ts`, include unit test coverage in `tests/cinematic-director.test.ts`, and update `SHOT_LIBRARY.md`.
