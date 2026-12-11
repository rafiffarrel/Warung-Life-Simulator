import { describe, expect, it } from 'vitest';
import { createRng, withRng } from '../rng';

const sample = (seed: number, n: number): number[] => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.next());
};

describe('createRng', () => {
  it('produces the same sequence for the same seed', () => {
    expect(sample(42, 50)).toEqual(sample(42, 50));
  });

  it('produces different sequences for different seeds', () => {
    expect(sample(1, 10)).not.toEqual(sample(2, 10));
  });

  it('stays within [0, 1) and is roughly uniform', () => {
    const values = sample(7, 20_000);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(mean).toBeGreaterThan(0.48);
    expect(mean).toBeLessThan(0.52);
  });

  it('can resume from its exported state', () => {
    const a = createRng(99);
    a.next();
    a.next();
    const resumed = createRng(a.state);
    expect(resumed.next()).toBe(a.next());
  });

  it('keeps its state as an unsigned 32-bit integer', () => {
    const rng = createRng(-5);
    rng.next();
    expect(Number.isInteger(rng.state)).toBe(true);
    expect(rng.state).toBeGreaterThanOrEqual(0);
    expect(rng.state).toBeLessThan(2 ** 32);
  });
});

describe('chance', () => {
  it('matches the requested probability', () => {
    const rng = createRng(3);
    let hits = 0;
    for (let i = 0; i < 20_000; i += 1) if (rng.chance(0.3)) hits += 1;
    expect(hits / 20_000).toBeGreaterThan(0.28);
    expect(hits / 20_000).toBeLessThan(0.32);
  });
});

describe('weighted', () => {
  it('picks values in proportion to their weights', () => {
    const rng = createRng(11);
    const counts = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 30_000; i += 1) {
      counts[
        rng.weighted([
          ['a', 1],
          ['b', 3],
          ['c', 0],
        ] as const)
      ] += 1;
    }
    expect(counts.c).toBe(0);
    expect(counts.b / counts.a).toBeGreaterThan(2.7);
    expect(counts.b / counts.a).toBeLessThan(3.3);
  });

  it('rejects an empty or zero-weight list', () => {
    const rng = createRng(1);
    expect(() => rng.weighted([])).toThrow();
    expect(() => rng.weighted([['x', 0]])).toThrow();
  });
});

describe('withRng', () => {
  it('returns the value and the advanced state', () => {
    const { value, rng } = withRng(5, (r) => r.next());
    const direct = createRng(5);
    expect(value).toBe(direct.next());
    expect(rng).toBe(direct.state);
  });
});
