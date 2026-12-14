import { describe, expect, it } from 'vitest';
import { NOT_WALKING, nextWalking } from '../walking';

describe('nextWalking', () => {
  it('starts walking at the first step', () => {
    expect(nextWalking(NOT_WALKING, true, 0.016, 0.6)).toEqual({ walking: true, stillFor: 0 });
  });

  it('keeps walking through a short pause and stops after the settle time', () => {
    let state = nextWalking(NOT_WALKING, true, 0.016, 0.6);
    state = nextWalking(state, false, 0.3, 0.6);
    expect(state.walking).toBe(true);
    state = nextWalking(state, true, 0.016, 0.6);
    state = nextWalking(state, false, 0.4, 0.6);
    expect(state.walking).toBe(true);
    state = nextWalking(state, false, 0.25, 0.6);
    expect(state.walking).toBe(false);
  });

  it('stays still while standing', () => {
    expect(nextWalking(NOT_WALKING, false, 1, 0.6).walking).toBe(false);
  });
});
