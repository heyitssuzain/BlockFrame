# Deterministic Rendering Contract

Two renders of the same project JSON at different times, in different chunk orders, or on different machines must produce consistent frames.

## Forbidden Patterns Inside Frame Evaluation

- `Math.random()` — replace with seeded `mulberry32(seed)`.
- `Date.now()` / `performance.now()` — use `frameIndex / fps`.
- Accumulated state (`x += vx * dt`) — compute closed-form `x(t)` or read baked keyframes.
- Uncontrolled `useFrame()` / `requestAnimationFrame()` loops — render only on explicit frame step.
- Live network fetches during render — preload and verify all assets locally before frame 0.

## Seeded PRNG Implementation

```ts
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

## Font & Texture Readiness

Await `document.fonts.ready` and verify all image textures report `complete === true` before capturing frame 0 so captions and face decals never pop in mid-shot.
