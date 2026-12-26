# BLOCKFRAME — Camera Language Guide

## Core Principle
A camera in BLOCKFRAME is a **storytelling instrument**, not a tripod parked in front of actors. Every camera decision answers three questions:
1. **What must the audience notice right now?**
2. **What should the audience feel about it?**
3. **What connects this shot to the next?**

## Shot Size Hierarchy (Calibrated for 9:16 Blocky Rigs ~5.0–5.3 studs tall)

| Shot Size | Vertical FOV | Typical Distance (studs) | Target Height | Narrative Purpose |
| --- | --- | --- | --- | --- |
| `extreme-wide` | 52–58° | 22–32 | 3.2 | Scale, loneliness, town/environment rule reveal |
| `establishing-wide` | 48–52° | 14–20 | 3.2 | Spatial orientation, entrances, layout clarity |
| `full-body` | 44–48° | 11–14 | 2.6 | Whole silhouette, physical comedy, posture/walk |
| `medium-wide` | 42–46° | 8.5–11.5 | 2.9 | Action + prop context, two-character blocking |
| `medium` | 40–44° | 6.5–8.5 | 3.3 | Default narrative action, waist-up clarity |
| `medium-dialogue` | 40–44° | 7.0–9.5 | 3.5 | Balanced dialogue two-shot |
| `medium-close-up` | 36–40° | 5.0–6.4 | 4.0 | Emotion + hand gesture, shoulder-up |
| `close-up` | 32–36° | 3.8–4.8 | 4.45 | Expression beat, reveal realization, punchline |
| `extreme-close-up` | 28–32° | 2.4–3.2 | 4.6 | Eyes, panic, micro-reaction, tension spike |
| `insert` | 30–36° | 2.8–4.5 | Prop Y | Clue object, door handle, note, rolling pencil |
| `reaction` | 34–38° | 4.2–5.2 | 4.4 | Immediate emotional response cut after event |
| `two-shot` | 42–46° | 7.5–10.0 | 3.5 | Relationship framing, shared discovery, power balance |
| `over-the-shoulder` | 38–42° | 5.6–7.4 | 4.1 | Anchored dialogue perspective, depth layering |
| `pov` | 48–56° | Eye offset | Gaze target | Subjective discovery or approach tension |

> **Vertical 9:16 Note:** Three.js `PerspectiveCamera.fov` is the **vertical** FOV. Because a 9:16 frame has `aspect = 0.5625`, the horizontal FOV is much narrower than vertical! For example, `vFOV = 44°` yields `hFOV ≈ 25.9°`. Always verify both vertical framing and horizontal bounds when staging two characters side-by-side.

## Camera Angles & Emotional Meaning
- **Eye-level:** Neutral empathy, natural conversation.
- **Low angle:** Dominance, confidence, reveal grandeur, heroic or looming threat.
- **High angle:** Vulnerability, isolation, comedy misfortune, spatial overview.
- **Ground-level:** Floor clues (rolling pencil, footsteps), frantic speed, suspense creep.
- **Bird's-eye / Overhead:** Map-like clarity, town pattern, comedic symmetry.
- **Dutch angle (3°–8° roll max):** Unease, disorientation, suspicion — used sparingly and never on consecutive normal shots.
- **Profile / Three-quarter:** Natural cinematic depth for blocky avatars; avoids flat "mugshot" frontal symmetry.
- **Rear / Front tracking:** Momentum, pursuit, entering the unknown.

## Composition Strategies
- **Rule of thirds** (`rule-of-thirds-left` / `rule-of-thirds-right`): Offset target on screen X so character gets looking room into negative space.
- **Center framing** (`center`): Reserved for iconic reveals, deadpan comedy buttons, and corridor symmetry.
- **Foreground framing** (`foreground-frame`): Place doorframe, locker edge, railing, or tree slightly off-axis near lens to create instant depth.
- **Leading lines** (`leading-lines`): Hallway baseboards, locker rows, sidewalk curbs pointing directly toward the focal subject.
- **Negative space** (`negative-space`): Isolate a worried character against an empty wall/night sky.
- **Depth layering** (`layered`): Foreground prop/shoulder → midground hero → background practical light/architecture.

## Movement Vocabulary & Restraint
- **Move only when motivated:** Reveal information, track character momentum, intensify realization (slow dolly-in), or broaden context (pull-back reveal).
- **Hold still for impact:** Deadpan comedy beats, eerie silent pauses, and shocked reaction cuts hit harder on a locked-off static camera.
- **Avoid robotic linear interpolation:** Use cubic ease-in-out, ease-out, custom cubic Bézier, smooth-damp, or damped spring curves.
- **Single-axis clarity:** Combine at most one primary move (e.g., dolly-in) with one subtle secondary drift (e.g., slight pan/pedestal), never chaotic multi-axis tumbling.
