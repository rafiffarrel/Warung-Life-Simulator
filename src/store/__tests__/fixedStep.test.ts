import { describe, expect, it } from 'vitest';
import { fixedSteps } from '../fixedStep';

describe('fixedSteps', () => {
  it('runs no step until a full step has accumulated', () => {
    expect(fixedSteps(0, 0.05, 0.1, 0.25)).toEqual({ steps: 0, remainder: 0.05 });
  });

  it('turns sixty 60-fps frames into ten 10 Hz steps', () => {
    let carried = 0;
    let steps = 0;
    for (let i = 0; i < 60; i += 1) {
      const result = fixedSteps(carried, 1 / 60, 0.1, 0.25);
      carried = result.remainder;
      steps += result.steps;
    }
    expect(steps).toBe(10);
    expect(carried).toBeLessThan(1e-6);
  });

  it('clamps long frames so a stall cannot cause a burst', () => {
    const result = fixedSteps(0, 5, 0.1, 0.25);
    expect(result.steps).toBe(2);
    expect(result.remainder).toBeCloseTo(0.05, 9);
  });

  it('ignores negative deltas', () => {
    expect(fixedSteps(0.02, -1, 0.1, 0.25)).toEqual({ steps: 0, remainder: 0.02 });
  });
});
