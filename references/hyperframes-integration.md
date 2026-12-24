# HyperFrames Integration (Optional)

When Remotion is unavailable or you prefer a minimal headless Chromium capture loop, HyperFrames provides an optional alternative renderer honoring the exact same deterministic scene contract.

## Capture Contract

Expose one deterministic global hook on the standalone HTML/Three.js viewer page:

```ts
declare global {
  interface Window {
    __BLOCKFRAME_READY__: boolean;
    __BLOCKFRAME_RENDER_FRAME__: (frameIndex: number, fps: number) => Promise<void>;
  }
}
```

## Frame Capture Loop

1. Launch headless Chromium at exact target viewport (`1080x1920` or `1440x2560`).
2. Wait until `window.__BLOCKFRAME_READY__ === true` (all procedural textures & GLB models loaded).
3. For `frame = 0` to `totalFrames - 1`:
   - Invoke `await window.__BLOCKFRAME_RENDER_FRAME__(frame, fps)`.
   - Wait one animation frame + `gl.finish()`.
   - Capture PNG to `frames/frame_000001.png`.
4. Assemble PNG sequence + `audio/master.wav` via [ffmpeg-rendering.md](./ffmpeg-rendering.md).

## When to Prefer HyperFrames vs Remotion

- **Remotion:** Default choice—rich React caption overlays, audio tracks, composition reuse, and built-in batch retries.
- **HyperFrames:** Minimal dependency footprint, custom shader/post-FX pipelines, or direct frame-buffer control.
