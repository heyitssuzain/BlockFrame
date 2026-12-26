# BLOCKFRAME_CINEMATIC_SHOWREEL — Locker 14

Acceptance test project demonstrating BLOCKFRAME v2.5's upgraded **Cinematic Director**, shot coverage, character blocking, live `lookTargets`, mood lighting with practical light pools, enriched school-hallway props, clean door-swing reveal geometry, and vertical 9:16 caption safety.

## Shot List (15.0 s, 30 fps, 9:16)
1. **SR01 (`0.0–2.4 s`, Establishing Wide):** Three-quarter hallway dolly-in with Locker #14 glow, beam leading lines, and clean Maya/Devon separation.
2. **SR02 (`2.4–4.2 s`, Clue Insert):** Elevated push-in on the rolling yellow pencil well above the caption zone.
3. **SR03 (`4.2–6.2 s`, Medium 3/4):** Unobstructed medium shot on Maya on the left third with look room toward Devon.
4. **SR04 (`6.2–8.4 s`, Over-The-Shoulder):** Layered OTS framing Maya past Devon's shoulder edge on the same 180-degree axis.
5. **SR05 (`8.4–10.8 s`, Door-Swing Reveal):** Unobstructed open-side angle revealing two distinct yellow pencils inside Locker #14.
6. **SR06 (`10.8–12.8 s`, Reaction Close-Up):** Fast ease-out push onto Maya's shocked expression.
7. **SR07 (`12.8–15.0 s`, Closing Two-Shot Pull-Back):** Balanced pull-back button showing deadpan Maya and smiling Devon side-by-side with explicit fade-black.

## Reproduce
```bash
node dist/cli/index.js critique examples/blockframe-cinematic-showreel/project.json
node dist/cli/index.js render examples/blockframe-cinematic-showreel/project.json --quality preview --out BLOCKFRAME_CINEMATIC_SHOWREEL.mp4
npx tsx scripts/generate-contact-sheet.ts examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4 examples/blockframe-cinematic-showreel/reports/contact-sheet.png 4 4
```
