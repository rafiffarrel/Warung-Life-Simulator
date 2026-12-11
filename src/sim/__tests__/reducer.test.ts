import { describe, expect, it } from 'vitest';
import { applyAction } from '../reducer';
import { createInitialState } from '../state';
import { atTime } from './support/run';

describe('applyAction', () => {
  it('routes player/sleep to the day-end system', () => {
    const late = atTime(createInitialState(5), 21);
    const { state } = applyAction(late, { type: 'player/sleep' });
    expect(state.clock.day).toBe(2);
  });

  it('leaves the state untouched for an invalid sleep', () => {
    const morning = createInitialState(5);
    expect(applyAction(morning, { type: 'player/sleep' }).state).toBe(morning);
  });
});
