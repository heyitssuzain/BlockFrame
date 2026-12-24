# Troubleshooting Manual

Quick symptom-to-fix table for common failures in code-rendered 3D Shorts.

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Black video frames | WebGL context lost, uninitialized renderer, camera inside solid wall, or zero-intensity lights | Check browser console logs; confirm `AmbientLight` + `DirectionalLight` exist; test single frame 0 PNG; enable SwiftShader flags if no GPU. See [references/debugging.md](./references/debugging.md). |
| Characters floating or sinking | Foot Y-offset mismatch vs floor plane or R6 pivot error | Align floor top at `Y = 0`; place R6 hip/leg bottom exactly at `Y = 0` (root torso center at `Y = 3.0` studs). See [references/r6-character-system.md](./references/r6-character-system.md). |
| Flickering surfaces (Z-fighting) | Coplanar decals, windows, or road stripes sharing identical Y/Z depth | Offset decals by `0.01–0.03` studs along surface normal and set `polygonOffset: true`. |
| Unplayable MP4 on mobile | Pixel format `yuv444p` or missing `+faststart` moov atom | Encode with `-pix_fmt yuv420p -movflags +faststart`. See [references/ffmpeg-rendering.md](./references/ffmpeg-rendering.md). |
| Audio drifts from captions | Sample rate mismatch (44.1 kHz vs 48 kHz) or VFR concat | Resample every stem to `48000 Hz` WAV before mixing and keep constant frame rate (`CFR`). See [workflows/fix-audio-sync.md](./workflows/fix-audio-sync.md). |
| Harsh clipping / loud music | Unnormalized SFX spikes or missing sidechain ducking | Apply high-pass at 80 Hz on speech, duck music -10 dB to -14 dB under speech, run `loudnorm=I=-15:TP=-1.0:LRA=9`. |
| Captions cut off by Shorts UI | Subtitle margin too low or too wide on 9:16 screen | Keep captions inside vertical safe zone: bottom margin `>= 20%` of height, side margins `>= 10%`. |
| Render OOM crash | Too many un-disposed textures or high concurrency | Call `dispose()` per scene change, lower Chromium concurrency to 1–2, render in 150-frame chunks. See [workflows/resume-render.md](./workflows/resume-render.md). |
| Missing TTS audio | API key absent or provider rate limit hit | Never fabricate audio silently. Switch to user recordings ([workflows/import-recorded-audio.md](./workflows/import-recorded-audio.md)) or mark preview as `GUIDE_ONLY`. |
| Broken character continuity | Wardrobe colors or accessory IDs regenerated randomly per scene | Load character definitions exclusively from `characters/<id>.json` using seeded specs. |
