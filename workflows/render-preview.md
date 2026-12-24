# Workflow: Render Preview

Reference: [../RENDERING_GUIDE.md](../RENDERING_GUIDE.md).

## Steps
1. Run `npx tsx scripts/validate-project.ts projects/<slug>/project.json`.
2. Smoke-test frame 0 still image to verify WebGL lights, camera sightline, and textures.
3. Render preview MP4 at **1080x1920** @ **30 FPS** (`crf 21`, `yuv420p`) using Remotion (or optional HyperFrames).
4. Mux `audio/master.wav` if not already embedded by Remotion.
5. Proceed immediately to [inspect-contact-sheet.md](./inspect-contact-sheet.md).
