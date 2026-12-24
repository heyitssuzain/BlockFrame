# Physics & Interactions

Optional **Rapier 3D** (`@dimforge/rapier3d-compat`) handles falling props, dropped backpacks, tumbling trays, and door swings with offline deterministic baking.

## Bake-First Determinism Rule

Never run live physics ticks inside Remotion's parallel frame renderer! Out-of-order chunk rendering breaks accumulated physics state. Instead:

1. Create a standalone offline bake script stepping Rapier at fixed `dt = 1 / 120` seconds from `t = 0` to `scene.durationSec`.
2. Record position + quaternion samples at every render frame (`30` or `60` FPS) into `scene.props[].bakedTrack`.
3. During rendering, simply interpolate the baked track at `frameIndex`.

## Grounded Contact Verification

- **Feet on floor:** Character root bottom must touch `y = 0` (or exact stair/curb surface height) during grounded clips.
- **Sitting on chairs:** Seat top surface height drives `hipY`; thighs clear the seat edge cleanly without penetrating the backrest.
- **Hand-to-prop pickup:** Snap prop parent to `handSocket` at the exact pickup frame and switch back to world-space coordinates at release frame so trajectories stay continuous.

## Fallback Without Rapier

For simple comedic tosses or bounces, analytical projectile motion is cleaner and 100% deterministic:

```ts
export function ballisticPos(
  start: [number, number, number],
  vel: [number, number, number],
  t: number,
  gravity = 32 // studs/s^2
): [number, number, number] {
  return [
    start[0] + vel[0] * t,
    Math.max(0, start[1] + vel[1] * t - 0.5 * gravity * t * t),
    start[2] + vel[2] * t,
  ];
}
```
