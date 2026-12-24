# Workflow: Render Final Master

Reference: [../RENDERING_GUIDE.md](../RENDERING_GUIDE.md) and [../references/ffmpeg-rendering.md](../references/ffmpeg-rendering.md).

## Steps
1. Confirm preview QC passed with zero open blocking defects.
2. Render target resolution **1440x2560** (or fallback to 1080x1920 if host memory caps out, documenting the reason in `render-report.json`) at 30 FPS (or 60 FPS if requested).
3. Render in resumable chunks (150–300 frames) for longer Shorts.
4. Encode H.264 High Profile (`crf 18`, `yuv420p`, `+faststart`) with AAC 256k / 48 kHz stereo audio.
5. Run `npx tsx scripts/validate-render.ts renders/final.mp4`.
6. Run `npx tsx scripts/validate-audio.ts audio/master.wav`.
7. Save clean un-captioned master (`renders/clean.mp4`) alongside captioned `renders/final.mp4`.
