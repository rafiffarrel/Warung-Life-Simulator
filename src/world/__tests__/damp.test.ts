import { describe, expect, it } from 'vitest';
import { damp, dampAngle } from '../damp';

describe('damp', () => {
  it('moves toward the target without overshooting', () => {
    const next = damp(0, 10, 5, 0.1);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(10);
    expect(damp(0, 10, 5, 100)).toBeCloseTo(10);
  });

  it('gives the same result for one long frame or two short ones', () => {
    const once = damp(0, 10, 4, 0.2);
    const twice = damp(damp(0, 10, 4, 0.1), 10, 4, 0.1);
    expect(twice).toBeCloseTo(once);
  });
});

describe('dampAngle', () => {
  it('turns the short way across ±π', () => {
    const next = dampAngle(3, -3, 10, 0.05);
    expect(next).toBeGreaterThan(3);
  });

  it('settles on the target angle', () => {
    const settled = dampAngle(0, 1, 10, 10);
    expect(Math.sin(settled)).toBeCloseTo(Math.sin(1));
    expect(Math.cos(settled)).toBeCloseTo(Math.cos(1));
  });
});
