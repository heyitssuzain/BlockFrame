# BLOCKFRAME — Character Blocking & Spatial Continuity (`src/engine/camera/blockingEngine.ts`)

## Key Capabilities
- **Grounding & spacing:** Places characters cleanly on `floorY` with safe partner separation (`2.4–3.4` studs) to eliminate arm/body clipping.
- **Natural facing & cheated 3/4 angles:** `computeFacingYawDeg()` accounts for BLOCKFRAME rigs facing local `-Z`, cheating dialogue partners slightly toward camera (~38%) so blocky faces read crisply in 9:16.
- **Live `lookTargets` tracking:** Upgraded `src/engine/animation/animationEngine.ts` + `sceneEngine.ts` actively rotate head (and subtle torso twist) toward dialogue partners and hero props using clamped R6/R15 neck/waist limits.
- **Locomotion heading:** When `moveAlongDirection` is enabled, walking/running characters smoothly blend toward their travel direction.
- **180-degree continuity rule:** `createActionAxis()` and `computeAxisSide()` verify that connected dialogue/two-shots remain on the same side of the character action line, flagging `AXIS_180_CROSSING` warnings automatically.
- **Screen-side tracking:** `determineScreenSide()` reports `left`, `right`, or `center` relative to the active camera.

## Automated Blocking Checks
`validateSceneBlockingAndContinuity()` flags:
- `ACTOR_FLOATING` (error): spawn Y misaligned with `floorY`.
- `ACTOR_OVERLAP` (warning): actors spawned closer than `1.35` studs.
- `ACTOR_PROP_INTERSECTION` (warning): actor overlapping non-floor static prop collider.
- `ACTORS_FACING_AWAY` (warning): dialogue partners facing opposite directions.
- `AXIS_180_CROSSING` (warning): dialogue camera jumps across the 180-degree line.
