# BLOCKFRAME — Executable Shot Library (`src/engine/camera/shotLibrary.ts`)

Every preset in `SHOT_LIBRARY` is **executable TypeScript code**, not just prose. Call `preset.buildShot(input)` to produce a schema-valid, room-clamped `CameraShot`.

| Category | Preset ID | Shot Size | Angle | Composition | Movement |
| --- | --- | --- | --- | --- | --- |
| Establishing | `est_corridor_depth` | establishing-wide | three-quarter | leading-lines | dolly-in |
| Establishing | `est_high_overview` | extreme-wide | high-angle | layered | crane-down |
| Establishing | `est_foreground_frame` | medium-wide | three-quarter | foreground-frame | track-right |
| Introduction | `intro_hero_three_quarter` | full-body | three-quarter | rule-of-thirds-left | dolly-in |
| Introduction | `intro_low_power` | medium-wide | low-angle | center | pedestal-up |
| Dialogue | `dlg_two_shot_balanced` | two-shot | eye-level | balanced | static |
| Dialogue | `dlg_ots_right` | over-the-shoulder | three-quarter | foreground-frame | ots-drift |
| Dialogue | `dlg_medium_speaker` | medium | three-quarter | rule-of-thirds-left | dolly-in |
| Reaction | `rxn_static_deadpan` | close-up | eye-level | center | static |
| Reaction | `rxn_shock_push` | close-up | three-quarter | subject-isolation | push-in-reveal |
| Suspense | `sus_slow_creep` | medium-close-up | dutch | negative-space | dolly-in |
| Suspense | `sus_corridor_linger` | medium-wide | eye-level | negative-space | static |
| Discovery | `disc_clue_insert` | insert | high-angle | center | dolly-in |
| Discovery | `disc_approach_track` | medium-wide | rear-tracking | leading-lines | track-forward |
| Mystery | `mys_eyeline_reveal` | pov | eye-level | center | push-in-reveal |
| Comedy | `com_wide_context` | full-body | eye-level | center | static |
| Comedy | `com_whip_reveal` | medium | eye-level | rule-of-thirds-right | whip-pan |
| Emotional | `emo_isolated_space` | medium-close-up | eye-level | negative-space | dolly-in |
| Emotional | `emo_quiet_push` | close-up | eye-level | subject-isolation | dolly-in |
| Action | `act_front_lead` | medium-wide | front-tracking | center | lead |
| Action | `act_arc_hero` | medium | low-angle | subject-isolation | arc |
| Reveal | `rev_door_swing` | medium-close-up | three-quarter | layered | push-in-reveal |
| Reveal | `rev_crane_drop` | medium-wide | high-angle | symmetrical | crane-down |
| Ending | `end_resolution_pullback` | medium | eye-level | balanced | pull-back-reveal |

Use `listShotPresets(category?)` and `getShotPreset(id)` programmatically.
