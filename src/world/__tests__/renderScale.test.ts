import { describe, expect, it } from 'vitest';
import { renderPixelRatio } from '../renderScale';

describe('renderPixelRatio', () => {
  it('renders at the top of the range while the frame rate holds', () => {
    expect(renderPixelRatio([1, 1.5], 3, 1)).toBe(1.5);
  });

  it('never goes above the screen’s own ratio', () => {
    expect(renderPixelRatio([1, 1.75], 1, 1)).toBe(1);
    expect(renderPixelRatio([1, 1.75], 1.25, 1)).toBe(1.3);
  });

  it('steps down toward the floor as the frame rate sags', () => {
    expect(renderPixelRatio([1, 1.5], 3, 0.5)).toBe(1.3);
    expect(renderPixelRatio([1, 1.5], 3, 0)).toBe(1);
    expect(renderPixelRatio([1, 1.5], 3, -1)).toBe(1);
  });
});
