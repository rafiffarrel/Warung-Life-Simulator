import { describe, expect, it } from 'vitest';
import { WEATHER } from '../../config/game';
import { createInitialState } from '../state';
import { tick } from '../tick';
import { GAME_SEC_PER_TICK, dayStartTime, minuteOfDay } from '../time';
import { atTime, runSim, ticksPerHour } from './support/run';

const idle = (): [] => [];

describe('tick', () => {
  it('starts day 1 at 05:00 with the configured first-day weather', () => {
    const state = createInitialState(9);
    expect(minuteOfDay(state.clock)).toBe(5 * 60);
    expect(state.world.weather.current).toBe(WEATHER.firstDay);
  });

  it('advances the clock by one fixed step', () => {
    const state = createInitialState(9);
    expect(tick(state, GAME_SEC_PER_TICK).state.clock.t).toBe(state.clock.t + 12);
  });

  it('passes one game minute every five ticks and one hour every 300', () => {
    const { state } = runSim(createInitialState(9), ticksPerHour, idle);
    expect(minuteOfDay(state.clock)).toBe(6 * 60);
  });

  it('makes Pak Darmo doze off at 01:00 and wake on the next day', () => {
    const result = tick(atTime(createInitialState(9), 24, 59), 60);
    expect(result.state.clock).toEqual({ day: 2, t: dayStartTime(2) });
    expect(result.events).toContainEqual({ type: 'day/ended', day: 1, cause: 'dozeOff' });
  });

  it('switches weather at segment boundaries during the day', () => {
    const base = createInitialState(9);
    const rainyAfternoon = {
      ...base,
      world: {
        weather: { current: 'cerah' as const, plan: ['cerah', 'hujan', 'hujan', 'hujan'] as const },
      },
    };
    const { state, events } = runSim(atTime(rainyAfternoon, 10, 59), 10, idle);
    expect(state.world.weather.current).toBe('hujan');
    expect(events).toEqual([{ type: 'weather/changed', weather: 'hujan' }]);
  });
});
