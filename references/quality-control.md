# Visual & Audio Quality Control

Never report a video as finished until every gate below passes with real inspected evidence.

## Pre-Render Gates

1. **Schema Validation:** `npx tsx scripts/validate-project.ts project.json` exits `0`.
2. **Asset Integrity:** `npx tsx scripts/inspect-assets.ts project.json` confirms zero missing files and zero `UNKNOWN` licenses.
3. **Single-Frame Smoke Test:** Render frames `0`, midpoint, and final frame before committing to a full batch.

## Visual Inspection Gates (Contact Sheet)

Generate a contact sheet via [../scripts/generate-contact-sheet.ts](../scripts/generate-contact-sheet.ts) and inspect every tile for:

- **Framing:** Heads/faces not clipped; eyes positioned around upper-middle third; safe caption clearance below.
- **Continuity:** Outfits, hair, props, and lighting stay consistent across consecutive shots.
- **Grounding:** Feet touch floors; seated characters align cleanly with chairs.
- **Geometry:** No Z-fighting flicker, inside-out faces, or camera clipping through walls.
- **Exposure:** Faces readable even in night/interior moods; zero unintended black frames.

## Audio & Subtitle Gates

- `npx tsx scripts/validate-audio.ts audio/master.wav` confirms `-14` to `-16 LUFS`, true peak `<= -1.0 dBTP`, 48 kHz.
- Captions stay inside 9:16 safe zones with zero typos and tight start/end lock.
- Music clearly ducks under dialogue.

## Final Video Gate

- `npx tsx scripts/validate-render.ts renders/final.mp4` records exact `ffprobe` metrics into `reports/render-report.json`.
