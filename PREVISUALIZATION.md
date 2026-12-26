# BLOCKFRAME — Previsualization & Camera Iteration

## Previz Workflow
Before committing to a slow full-resolution render:
1. Plan shots and blocking (`node dist/cli/index.js direct <project.json> --genre <genre> --write`).
2. Run deterministic camera critique (`node dist/cli/index.js critique <project.json>`).
3. Inspect normalized 9:16 screen-space bounding-box projections for every actor and hero prop.
4. Optionally auto-refine detectable defects (`node dist/cli/index.js critique <project.json> --refine`).
5. Render a fast `draft`/`preview` MP4 and generate a 4×4 contact sheet (`scripts/generate-contact-sheet.ts`).
6. Visually inspect the contact sheet for framing, occlusion, door swings, subtitle clearance, and lighting contrast.
7. Iterate camera/blocking coordinates before running `high`/`final` output.

## What Previz Checks Automatically (Zero Paid Vision API Required)
- `CAMERA_INSIDE_GEOMETRY` (error)
- `SUBJECT_BEHIND_CAMERA` (error)
- `HEAD_CLIPPED_TOP` (warning)
- `EXCESSIVE_HEADROOM` (warning)
- `SUBJECT_TOO_SMALL` (warning)
- `SUBTITLE_ZONE_OVERLAP` (warning)
- `ROBOTIC_LINEAR_MOTION` (warning)
- `ABRUPT_CAMERA_MOTION` (warning)
- `REPEATED_IDENTICAL_FRAMING` (warning)
- `ACTOR_FLOATING`, `ACTOR_OVERLAP`, `ACTOR_PROP_INTERSECTION`, `ACTORS_FACING_AWAY`, `AXIS_180_CROSSING`
