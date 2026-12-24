# Rendering Guide

This guide covers deterministic frame rendering and final encoding for `roblox-cinematic-studio`.

## Resolution & Frame Rate Targets

| Pass | Resolution | Aspect | FPS | Video Codec | Audio Codec |
| --- | --- | --- | --- | --- | --- |
| Quick Blocking | 540x960 | 9:16 | 30 | H.264 (`crf 26`) | AAC 128k |
| Standard Preview | 1080x1920 | 9:16 | 30 | H.264 (`crf 21`) | AAC 192k |
| Final Master | 1440x2560 | 9:16 | 30 (or 60) | H.264 High (`crf 18`) | AAC 256k / 48 kHz |

> If the host environment cannot allocate a 1440x2560 WebGL2 buffer (memory or GPU limits), drop cleanly to 1080x1920 and note the actual output dimensions inside `reports/render-report.json`.

## Renderer Options

1. **Primary — Remotion (`@remotion/three`):** Drives Three.js frames directly from `useCurrentFrame()`. Best for reusable compositions, audio mixing tracks, caption overlays, and batch chunk rendering. See [references/remotion-integration.md](./references/remotion-integration.md).
2. **Optional — HyperFrames / Headless Chromium:** Useful if you want a lightweight HTML/Canvas/WebGL capture loop driven by Playwright or CDP without full Remotion scaffolding. See [references/hyperframes-integration.md](./references/hyperframes-integration.md).
3. **Final Assembly — FFmpeg:** Handles concatenation, color space (`yuv420p`), loudnorm, ducking, subtitle mux/burn-in, and faststart MP4 packaging. See [references/ffmpeg-rendering.md](./references/ffmpeg-rendering.md).

## Headless WebGL2 Notes

In Linux containers without a hardware GPU, Chromium falls back to SwiftShader:

- Use `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` only when hardware GL fails.
- Reduce shadow map resolution from `2048` to `1024` during preview passes.
- Disable expensive multi-sample screen-space post effects unless verified on the target host.
- Render in chunks (e.g., 150–300 frames per batch) so interruptions can recover via [workflows/resume-render.md](./workflows/resume-render.md).

## Mandatory Verification Sequence

1. Run [workflows/render-preview.md](./workflows/render-preview.md).
2. Run `npx tsx scripts/generate-contact-sheet.ts renders/preview.mp4 reports/contact-sheet.png`.
3. Inspect the tiled sheet using [workflows/inspect-contact-sheet.md](./workflows/inspect-contact-sheet.md).
4. Repair any framing, lighting, clipping, or black-frame defects.
5. Run [workflows/render-final.md](./workflows/render-final.md).
6. Run `npx tsx scripts/validate-render.ts renders/final.mp4 1440x2560 30` (or matching preview resolution if capped).
7. Run `npx tsx scripts/validate-audio.ts audio/master.wav`.
