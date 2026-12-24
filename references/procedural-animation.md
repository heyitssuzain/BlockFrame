# Procedural Animation Math

Procedural layering turns simple keyframed blocking into lively performances without hand-animating hundreds of frames.

## Core Timestamp-Pure Functions

```ts
export function breathingOffset(t: number, seed: number): number {
  const phase = (seed % 100) * 0.0628;
  return Math.sin(t * 1.9 + phase) * 0.032;
}

export function walkCycleAngles(t: number, speed = 1.0): {
  legSwing: number;
  armSwing: number;
  hipBob: number;
  torsoTwist: number;
} {
  const w = t * Math.PI * 2 * (1.18 * speed);
  return {
    legSwing: Math.sin(w) * 0.52,
    armSwing: -Math.sin(w) * 0.46,
    hipBob: Math.abs(Math.cos(w)) * 0.11,
    torsoTwist: Math.sin(w) * 0.06,
  };
}

export function smoothStep(edge0: number, edge1: number, x: number): number {
  const u = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return u * u * (3 - 2 * u);
}
```

## Head Look-At Constraint

When an actor has an active `lookTarget`, compute the horizontal yaw and vertical pitch in the torso's local frame, clamp to realistic limits (`±65°` yaw, `±30°` pitch), and ease with `smoothStep` over `0.25s` at entry and exit.

## Secondary Motion (Backpacks, Hair, Held Props)

Add damped harmonic lag approximated analytically by sampling the torso/root velocity at `t - 0.06s` minus `t`. Because it evaluates two pure timestamps instead of integrating state, scrubbing or parallel chunk rendering produces identical poses every time.
