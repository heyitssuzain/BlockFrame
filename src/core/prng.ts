/**
 * Deterministic PRNG utilities for reproducible procedural generation.
 * Never use Math.random() inside frame evaluation or world builders.
 */

export type Prng = () => number;

export function hashSeed(input: string | number): number {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return (input >>> 0) || 1;
  }
  const str = String(input);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function mulberry32(seed: number): Prng {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededRng(seed: string | number, salt?: string | number): Prng {
  const combined = salt !== undefined ? `${seed}:${salt}` : seed;
  return mulberry32(hashSeed(combined));
}

export function randRange(rng: Prng, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function randInt(rng: Prng, minInclusive: number, maxInclusive: number): number {
  return minInclusive + Math.floor(rng() * (maxInclusive - minInclusive + 1));
}

export function pickOne<T>(rng: Prng, items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array.');
  }
  return items[Math.floor(rng() * items.length)];
}
