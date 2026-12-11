import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../state';
import { dayStartTime } from '../../time';
import { atTime } from '../../__tests__/support/run';
import { endDay, requestSleep, shouldDozeOff } from '../dayEnd';

const fresh = createInitialState(123);

describe('requestSleep', () => {
  it('refuses before the evening with a friendly toast', () => {
    const state = atTime(fresh, 14);
    const result = requestSleep(state);
    expect(result.state).toBe(state);
    expect(result.events).toEqual([{ type: 'toast', key: 'toast.sleepTooEarly', tone: 'info' }]);
  });

  it('ends the day from 19:00 onwards', () => {
    const result = requestSleep(atTime(fresh, 19));
    expect(result.state.clock).toEqual({ day: 2, t: dayStartTime(2) });
    expect(result.events[0]).toEqual({ type: 'day/ended', day: 1, cause: 'sleep' });
  });

  it('also works after midnight', () => {
    const result = requestSleep(atTime(fresh, 24, 40));
    expect(result.state.clock).toEqual({ day: 2, t: dayStartTime(2) });
  });
});

describe('shouldDozeOff', () => {
  it('triggers at 01:00 after the day’s midnight', () => {
    expect(shouldDozeOff(atTime(fresh, 24, 59).clock)).toBe(false);
    expect(shouldDozeOff(atTime(fresh, 25).clock)).toBe(true);
  });
});

describe('endDay', () => {
  it('rolls a new weather plan and advances the rng', () => {
    const { state } = endDay(atTime(fresh, 22), 'sleep');
    expect(state.world.weather.plan).toHaveLength(4);
    expect(state.world.weather.current).toBe(state.world.weather.plan[0]);
    expect(state.rng).not.toBe(fresh.rng);
  });

  it('adds a warning toast when the player dozed off', () => {
    const { events } = endDay(atTime(fresh, 25), 'dozeOff');
    expect(events).toContainEqual({ type: 'day/ended', day: 1, cause: 'dozeOff' });
    expect(events).toContainEqual({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' });
  });

  it('reports a weather change only when the new morning differs', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const start = createInitialState(seed);
      const { state, events } = endDay(atTime(start, 22), 'sleep');
      const changed = events.some((e) => e.type === 'weather/changed');
      expect(changed).toBe(state.world.weather.current !== start.world.weather.current);
    }
  });
});
