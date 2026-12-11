import { describe, expect, it } from 'vitest';
import type { Action } from '../actions';
import { createInitialState, type GameState } from '../state';
import { secondsIntoDay } from '../time';
import { selfCare } from './support/bot';
import { hashState } from './support/hash';
import { runSim, type Policy } from './support/run';

/** Eats and rests as needed and sleeps at 22:00, except every third day when it dozes off. */
const nightOwlPolicy: Policy = (state: GameState): readonly Action[] => [
  ...selfCare(state),
  ...(state.clock.day % 3 !== 0 && secondsIntoDay(state.clock) >= 22 * 3600
    ? [{ type: 'player/sleep' } as const]
    : []),
];

const TICKS = 70_000;

describe('determinism', () => {
  it('reproduces the exact same state and events from the same seed and inputs', () => {
    const a = runSim(createInitialState(20_260_801), TICKS, nightOwlPolicy);
    const b = runSim(createInitialState(20_260_801), TICKS, nightOwlPolicy);
    expect(hashState(a.state)).toBe(hashState(b.state));
    expect(a.events).toEqual(b.events);
    expect(a.state.clock.day).toBeGreaterThan(10);
  });

  it('diverges for a different seed', () => {
    const a = runSim(createInitialState(1), TICKS, nightOwlPolicy);
    const b = runSim(createInitialState(2), TICKS, nightOwlPolicy);
    expect(hashState(a.state)).not.toBe(hashState(b.state));
  });

  it('continues identically after a save/load round-trip', () => {
    const seed = 77;
    const whole = runSim(createInitialState(seed), TICKS, nightOwlPolicy);

    const firstHalf = runSim(createInitialState(seed), 31_337, nightOwlPolicy);
    const reloaded = JSON.parse(JSON.stringify(firstHalf.state)) as GameState;
    const secondHalf = runSim(reloaded, TICKS - 31_337, nightOwlPolicy);

    expect(hashState(secondHalf.state)).toBe(hashState(whole.state));
  });

  it('keeps the state plain JSON', () => {
    const { state } = runSim(createInitialState(3), 5_000, nightOwlPolicy);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('ends days by sleeping and by dozing off as the policy dictates', () => {
    const { events } = runSim(createInitialState(4), TICKS, nightOwlPolicy);
    const ended = events.filter((e) => e.type === 'day/ended');
    expect(ended.length).toBeGreaterThan(10);
    for (const event of ended) {
      expect(event.cause).toBe(event.day % 3 === 0 ? 'dozeOff' : 'sleep');
    }
  });
});
