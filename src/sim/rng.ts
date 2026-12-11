/**
 * Seeded pseudo-random numbers (mulberry32). The generator's whole state is a
 * single uint32 kept in GameState.rng, so saves reproduce the exact sequence.
 */

export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** True with probability `p`. */
  chance(p: number): boolean;
  /** Picks a value with probability proportional to its weight (weights must sum > 0). */
  weighted<T>(entries: readonly (readonly [T, number])[]): T;
  /** Current internal state, to be written back into GameState. */
  readonly state: number;
}

export function createRng(seedState: number): Rng {
  let a = seedState >>> 0;

  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    chance: (p) => next() < p,
    weighted<T>(entries: readonly (readonly [T, number])[]): T {
      const total = entries.reduce((sum, [, weight]) => sum + Math.max(0, weight), 0);
      const first = entries[0];
      if (first === undefined || total <= 0) {
        throw new Error('rng.weighted needs at least one entry with positive weight');
      }
      let roll = next() * total;
      for (const [value, weight] of entries) {
        roll -= Math.max(0, weight);
        if (roll < 0) return value;
      }
      return entries[entries.length - 1]?.[0] ?? first[0];
    },
    get state() {
      return a;
    },
  };
}

/** Runs `fn` with an rng built from `seedState` and returns its result plus the advanced state. */
export function withRng<T>(seedState: number, fn: (rng: Rng) => T): { value: T; rng: number } {
  const rng = createRng(seedState);
  const value = fn(rng);
  return { value, rng: rng.state };
}

/** Mixes a seed with extra numbers into a fresh rng state, for streams that must not disturb the main one. */
export function deriveSeed(seed: number, ...parts: readonly number[]): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (const part of parts) {
    h = Math.imul(h ^ (part >>> 0), 0x85ebca6b) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
  }
  return h;
}

/** Standard normal sample (Box–Muller). */
export function gaussian(rng: Rng): number {
  const u = 1 - rng.next();
  const v = rng.next();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Poisson sample with mean `lambda` (Knuth); fine for the small means used per tick. */
export function poisson(rng: Rng, lambda: number): number {
  if (lambda <= 0) return 0;
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = rng.next();
  while (p > limit) {
    k += 1;
    p *= rng.next();
  }
  return k;
}
