# Procedural World Building

Build recognizable, lively blocky environments directly in Three.js without Roblox Studio or external paid scene packs.

## Standard Architectural Scale (Studs)

| Structure | Typical Dimensions (W × H × D) | Notes |
| --- | --- | --- |
| Standard Room | 28 × 12 × 28 | Leaves comfortable camera dolly clearance |
| Hallway | 10 × 11 × 48 | Wide enough for 2-shot OTS framing |
| Doorway Opening | 4.2 × 7.5 | R6 avatar is ~5.0 studs tall |
| School Locker | 2.0 × 6.2 × 1.8 | Group in bays of 6 with top trim |
| Classroom Desk | 3.6 × 2.5 × 2.4 | Seat height `1.5` studs |
| Two-Lane Street | 24 wide | Sidewalks `6` studs each side |
| Curb Height | 0.45 | Subtle grounded shadow step |
| Classic House | 26 × 14 × 22 | Pitched roof overhang `1.2` studs |
| Streetlamp | 0.5 pole, 11 tall | Practical warm point light at head |
| Sedan Vehicle | 7.2 × 4.6 × 14 | Blocky body, recessed windshield, 4 wheels |

## Modular Environment Library

Structure every environment as composable builders that accept seeded parameters:

- **Towns & Streets:** Modular road tiles, crosswalk stripes (offset `+0.02` Y to prevent Z-fighting), traffic lights, fire hydrants, mailboxes, benches, low-poly blocky trees, picket fences.
- **Houses & Interiors:** Baseboard trim, framed windows with recessed glass panes, kitchen islands, sofas, bookshelves, rugs, picture frames with simple procedural art.
- **Schools:** Checkered tile hallways, rows of colored lockers, classroom chalkboards with canvas-drawn text/diagrams, teacher desk, clock on wall, trophy case.
- **Shops & Restaurants:** Awning stripes, signage boards rendered via `CanvasTexture`, display counters, booths, menu boards, soda machines, cash registers.

## Camera-Aware Room Construction

For interior Shorts, build **removable or single-sided outer walls** tagged by compass direction (`wall_north`, `wall_south`, etc.) so the camera director can automatically pull back through an invisible wall instead of clipping into drywall.

## Dressing & Visual Rhythm

1. Place **hero props** near the dramatic action (e.g., locker #14, glowing cafeteria tray, mystery envelope).
2. Add **midground framing** (chairs, lockers, planters) to create parallax during camera dollies.
3. Add **background depth** (distant buildings, clouds, hallway exit signs) so vertical 9:16 frames feel deep rather than flat.
4. Keep floor materials slightly rougher (`roughness: 0.75–0.92`) than character plastic (`roughness: 0.35–0.5`) so characters pop cleanly from the set.
