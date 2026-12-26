# BLOCKFRAME — Cinematic QA & Quality Gate

> **Honesty Note:** Technical pass/fail defects are separated cleanly from heuristic diagnostic scores. A numerical score is **never** presented as objective proof of artistic mastery.

## Technical Pass/Fail Gates
- Camera timeline valid (no overlaps, no shots past scene duration).
- Zero `CAMERA_INSIDE_GEOMETRY` errors.
- Zero `SUBJECT_BEHIND_CAMERA` errors.
- Zero `ACTOR_FLOATING` errors.
- R6/R15 rig integrity passed.
- Asset manifest licenses & voice consent passed.
- Output MP4 verified strictly as H.264 **`yuv420p` TV-range BT.709** + 48 kHz stereo AAC (fixed prior `yuvj420p` issue).

## 10 Heuristic Diagnostic Categories (0–100)
1. **Composition** (thirds, leading lines, foreground frame, negative space)
2. **Subject Visibility** (front of lens, inside frame)
3. **Camera Framing** (headroom, subject height fraction, top-edge safety)
4. **Movement Smoothness** (cubic/smoothDamp/spring vs robotic linear, max speed)
5. **Character Blocking** (grounding, spacing, facing, 180° continuity)
6. **Visual Depth** (foreground/midground/background layer count)
7. **Lighting** (key/fill contrast ratio, practical pools, rim separation)
8. **Continuity** (axis consistency, non-repeated framing)
9. **Story Clarity** (director note presence, hero prop/subject visibility)
10. **Vertical 9:16 Readability** (eye-band alignment, lower 22% caption clearance)

## CLI Commands
```bash
node dist/cli/index.js critique examples/blockframe-cinematic-showreel/project.json
node dist/cli/index.js critique examples/blockframe-cinematic-showreel/project.json --refine
node dist/cli/index.js qa examples/blockframe-cinematic-showreel/project.json --mp4 examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4
```
