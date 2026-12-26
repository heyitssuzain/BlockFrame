# BLOCKFRAME — Shot Composition Library

## Purpose
This catalog documents BLOCKFRAME's reusable narrative shot patterns implemented in `src/engine/camera/shotLibrary.ts`. Every preset is executable, tested, and composable with the Cinematic Director.

## Narrative Categories

### 1. Establishing
- **`est_corridor_depth`**: Wide three-quarter hallway reveal using locker rows as leading lines + subtle push-in.
- **`est_high_overview`**: Elevated angled establishing shot showing environment layout and actor positions before cutting closer.
- **`est_foreground_frame`**: Camera peeks slightly past a doorframe, column, or locker corner toward the main subject.

### 2. Introduction
- **`intro_hero_three_quarter`**: Full-body / medium-wide 3/4 framing that introduces silhouette, outfit, and stance cleanly.
- **`intro_low_power`**: Slight low angle granting playful or dramatic stature to an entering character.

### 3. Dialogue
- **`dlg_two_shot_balanced`**: Clean side-by-side two-shot respecting vertical 9:16 horizontal FOV limits and the 180° axis.
- **`dlg_ots_right` / `dlg_ots_left`**: Over-the-shoulder anchored slightly behind foreground partner's shoulder looking toward speaker on opposite third.
- **`dlg_medium_speaker`**: Waist-up three-quarter single with looking room toward the partner's side of frame.

### 4. Reaction
- **`rxn_static_deadpan`**: Locked-off static close-up with zero shake for maximum comedic or awkward pause timing.
- **`rxn_shock_push`**: Fast ease-out dolly-in onto character's surprised face with subtle damped recoil.
- **`rxn_double_take`**: Medium close-up holding beat as head snaps toward off-screen clue.

### 5. Suspense
- **`sus_slow_creep`**: Low, restrained dolly-in with slight Dutch roll (3°–5°) toward a doorway or dark locker.
- **`sus_corridor_linger`**: Long negative-space corridor hold emphasizing distance and quiet tension.
- **`sus_peek_foreground`**: Partially obscured foreground geometry peeking toward an off-center anomaly.

### 6. Discovery & Mystery
- **`disc_clue_insert`**: Clean ground/table-level macro insert isolating a physical clue with generous caption margin.
- **`disc_eyeline_match`**: Camera placed along character's gaze axis revealing exactly what drew their eye.
- **`disc_approach_track`**: Rear-three-quarter tracking follow as character steps cautiously toward the hero prop.

### 7. Comedy
- **`com_wide_context`**: Full-body framing so visual punchlines and physical pratfalls stay fully visible inside the frame.
- **`com_whip_reveal`**: Crisp rapid pan/dolly transition from speaker to absurd visual consequence.
- **`com_button_pullout`**: Slow pull-back reveal showing deadpan protagonist amidst escalating absurdity.

### 8. Emotional
- **`emo_isolated_space`**: Off-center medium close-up with generous negative space on the look-away side.
- **`emo_quiet_push`**: Ultra-slow, gentle push-in with warm-cool lighting separation and soft ease-in-out curve.

### 9. Action
- **`act_front_lead`**: Front tracking lead camera moving backward ahead of a walking/running subject.
- **`act_arc_hero`**: Controlled semicircular arc/orbit accentuating a heroic stance or dramatic beat.

### 10. Reveal & Ending
- **`rev_door_swing`**: Angled close/medium-wide positioned on the open side of a hinged door so opening reveals interior prop clearly.
- **`rev_crane_drop`**: Pedestal/crane down from overhead sign or ceiling strip to the dramatic reveal below.
- **`end_resolution_pullback`**: Calm pull-out two-shot framing closing beat and fading smoothly only on explicit `fade-black`.
