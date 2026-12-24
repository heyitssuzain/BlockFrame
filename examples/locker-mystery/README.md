# Worked Example: The Locker That Kept Returning My Pencil

This 34-second, 8-shot school mystery/comedy Short illustrates how `roblox-cinematic-studio` connects story structure, R6 character continuity, audio-first timing, vertical camera grammar, and QC validation.

## Files Included
- [project.json](./project.json) — Top-level manifest defining target 9:16 resolution, FPS, cast, and deliverables.
- [storyboard.json](./storyboard.json) — 8-shot vertical pacing plan with audio locks, camera motions, and SFX triggers.

## How a Coding Agent Executes This Example
1. Run `npx tsx ../../scripts/validate-project.ts project.json` to confirm JSON validity.
2. Generate R6 definitions for `maya` and `devon` using [../../workflows/create-r6-character.md](../../workflows/create-r6-character.md).
3. Record or synthesize `VO_01..VO_03` and `DLG_01..DLG_04` ([../../VOICEOVER_GUIDE.md](../../VOICEOVER_GUIDE.md)).
4. Build the modular school hallway ([../../workflows/build-environment.md](../../workflows/build-environment.md)).
5. Animate both actors and direct shots S01–S08 ([../../workflows/create-cinematic-scene.md](../../workflows/create-cinematic-scene.md)).
6. Render preview, inspect contact sheet, fix defects, render final, and validate with `validate-render.ts`.
