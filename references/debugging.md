# Debugging Playbook

Systematic isolation steps for hard rendering and pipeline bugs.

## Step 1: Isolate Frame 0

Render a single PNG still of frame 0 before running a multi-minute MP4 render. If frame 0 fails or is black, debug only frame 0.

## Common Root Causes & Diagnostics

1. **Blank / Black WebGL Canvas**
   - Confirm `preserveDrawingBuffer: true` on WebGL context.
   - Check `camera.position` is outside solid wall boxes and pointing at a lit subject.
   - Inspect console for `GL_INVALID_OPERATION`, WebGL context loss, or shader compile errors.
   - In headless Linux, test SwiftShader flags (`--use-gl=angle --use-angle=swiftshader`).
2. **NaN Transforms / Invisible Characters**
   - Validate all scene JSON arrays have finite numbers.
   - Guard `smoothStep` and normalization divisions against zero-length vectors (`len < 1e-6`).
3. **Detached Accessories or Floating Props**
   - Confirm accessories are parented to `headMesh` / `handSocket`, not world root.
   - Print world bounding boxes (`new THREE.Box3().setFromObject(rig).min.y`) and assert feet sit near `y = 0`.
4. **Audio Sync Drift**
   - Print `ffprobe` stream durations of `video_only.mp4` vs `audio/master.wav`; confirm delta `< 0.05s`.
   - Confirm sample rate is `48000 Hz` everywhere.
5. **Hanging Render Worker**
   - Lower concurrency to `1`.
   - Disable infinite CSS animations or unresolved asset promises.
