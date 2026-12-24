# Workflow: Create Cinematic Scene

Reference: [../references/scene-schema.md](../references/scene-schema.md).

## Steps
1. Copy [../templates/scene-template.json](../templates/scene-template.json) to `projects/<slug>/scenes/<sceneId>.json`.
2. Set `seed`, `fps: 30`, and exact `durationSec` from audio timing.
3. Attach environment builder config, lighting preset ([../references/lighting-and-atmosphere.md](../references/lighting-and-atmosphere.md)), and hero props.
4. Reference all cast via relative `characters/<id>.json` paths and populate clip/expression/look tracks.
5. Author non-overlapping camera shots covering `[0, durationSec]`.
6. Optional: attach baked physics prop tracks per [../references/physics-and-interactions.md](../references/physics-and-interactions.md).
7. Run `npx tsx scripts/validate-project.ts projects/<slug>/project.json`.
