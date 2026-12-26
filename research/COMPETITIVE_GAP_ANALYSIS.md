# BLOCKFRAME — Competitive Gap Analysis

Based on direct inspection of `examples/locker-mystery` (repo baseline), `blockframe-rendered-video/I_STOLE_ONE_NUGGET_short.mp4`, and public research into top Roblox storytelling Shorts workflows.

| Dimension | Current `locker-mystery` Baseline | `I_STOLE_ONE_NUGGET_short.mp4` Reference | Target Upgraded BLOCKFRAME v2.5 |
| --- | --- | --- | --- |
| **Shot Planning** | Hardcoded linear shots; prompt orchestrator uses 1 generic offset formula (`+0.8, camY, +dist`) | Multi-beat visual gag sequence with varied scenes | Executable **Cinematic Director** assigning narrative purpose, visual dominance, reveal plan, and multi-shot coverage |
| **Shot Variety** | 11 basic presets; misses full-body, MCU, insert, reaction, two-shot, POV, extreme-wide | Insert, medium, high-angle wide, front track, close-up, broadcast | 14 shot sizes + 11 angles + 20+ executable shot library presets |
| **Camera Motion** | Basic keyframe lerp with 6 easings; static follow offset | Mostly cuts & subtle push-ins | 20+ motion types (dolly, truck, pedestal, pan, tilt, orbit, arc, crane, push/pull reveal, follow, lead, OTS, handheld, whip-pan, rack target) + cubic Bézier, smooth-damp, spring |
| **Character Blocking** | Actors stay frozen at `spawn.rotationY`; `lookTargets` ignored; Maya walks away from partner | Better staging, though chair/prop overlap occurs | Real blocking engine: facing, eyeline/head tracking (`lookTargets` active!), partner spacing, 180° screen-direction axis, walk-to-target orientation |
| **Composition & 9:16 Safety** | Cropped pencil & locker; Devon occluded; subtitles cover clue and feet | Heads clip top border; background signage cuts behind heads | Vertical-aware framing math, rule of thirds/looking room, subtitle-safe margins, headroom validation |
| **Environment Depth** | Bare walls + lockers + EXIT sign | Checkered floor, hanging lamps, street archway, cones, barricade, cars | Enriched props (bulletin boards, benches, trash bins, doorway arches, ceiling pipes, potted plants, window light frames, street crosswalks/hydrants/buildings) |
| **Lighting Direction** | Flat 3-light rig (`hemi` + `key` + `rim`) | Warm diner & clean daylight street | Story-motivated lighting director with 10 mood profiles, practical point/spot lights, warm/cool contrast, location consistency |
| **Previz & Automated Critique** | None (only post-render black-frame scan) | None visible | Real previsualization contact sheet, deterministic geometry/frustum/visibility/continuity evaluator, auto-revision loop |
| **Technical Render Gate** | `qc-report.json` failed on `yuvj420p` | Passed `1440×2560 yuv420p` | Fix FFmpeg color range/pixel format conversion to guarantee strict `yuv420p` TV-range pass |
| **Backward Compatibility** | Baseline v2.0.0 schemas | N/A | 100% backward compatible; all new schema fields are optional with safe defaults |
