# Workflow: Add Sound Design & Music

References: [../references/sound-design.md](../references/sound-design.md), [../references/audio-mixing.md](../references/audio-mixing.md).

## Steps
1. Copy [../templates/audio-template.json](../templates/audio-template.json) to `projects/<slug>/audio/mix.json`.
2. Place frame-locked footsteps, prop impacts, doors, and comedic stings against exact animation event timestamps.
3. Add subtle continuous ambience bed (`-32` to `-26 dB`).
4. Add background music cue with ducking envelope (`-10` to `-14 dB` under speech) and brief silence cutout before key punchlines.
5. Mix down via FFmpeg sidechain compression + `loudnorm` into `audio/master.wav` (48 kHz stereo PCM).
6. Run `npx tsx scripts/validate-audio.ts projects/<slug>/audio/master.wav`.
7. Confirm every external SFX/music asset has a valid license entry in `asset-manifest.json`.
