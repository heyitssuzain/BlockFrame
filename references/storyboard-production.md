# Storyboard Production

A storyboard turns script prose into concrete camera, timing, audio, and animation tasks before a single Three.js scene is rendered. Use [../templates/storyboard-template.json](../templates/storyboard-template.json).

## Required Fields Per Shot

- `shotId`: sequential slug (`S01`, `S02`, ...).
- `startSec` / `endSec`: derived from actual audio stem durations plus intentional pause buffers (`0.15–0.45s`).
- `location`: environment module name.
- `framing`: shot preset from [cinematic-camera.md](./cinematic-camera.md).
- `cameraMotion`: static, dolly-in, pan, track, orbit, snap-zoom.
- `action`: exact visible blocking, props, and expression changes.
- `audio`: speaker ID + line ID + SFX/sting triggers.
- `transitionOut`: hard-cut, match-cut, whip-pan, quick-fade.

## Pacing Budget

- Aim for **10–18 shots** per 40-second Short (~2.2–3.5 seconds average shot length).
- Alternate shot sizes: Wide → Medium → OTS → Close-Up reaction → Reveal.
- Include at least one silent visual beat (0.4–0.8s) right before a punchline or twist.

## Continuity Audit Checklist

1. Does every actor exit the previous shot facing a believable direction for the next shot?
2. Are held props carried consistently between cuts?
3. Does the time-of-day lighting preset stay identical inside the same continuous scene?
4. Do camera positions respect the 180-degree line during dialogue?
