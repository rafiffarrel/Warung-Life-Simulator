import { describe, expect, it } from 'vitest';
import { TIME, WEATHER } from '../../config/game';
import { createInitialState } from '../state';
import { tick, tickStepFor } from '../tick';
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
    expect(tick(state, tickStepFor(state)).state.clock.t).toBe(state.clock.t + GAME_SEC_PER_TICK);
    expect(GAME_SEC_PER_TICK).toBe(12);
  });

  it('passes one game minute every five ticks and one hour every 300', () => {
    const { state } = runSim(createInitialState(9), ticksPerHour, idle);
    expect(minuteOfDay(state.clock)).toBe(6 * 60);
  });

  it('makes Pak Darmo doze off at 01:00 and wake on the next day', () => {
    const result = tick(atTime(createInitialState(9), 24, 59), { realDt: 0.1, gameDtSec: 60 });
    expect(result.state.clock).toEqual({ day: 2, t: dayStartTime(2) });
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: 'day/ended', day: 1, cause: 'dozeOff' }),
    );
  });

  it('carries Pak Darmo home when his Energi runs out', () => {
    const base = atTime(createInitialState(9), 14);
    const spent = {
      ...base,
      player: { ...base.player, needs: { ...base.player.needs, energi: 0.001 } },
    };
    const result = tick(spent, tickStepFor(spent));
    expect(result.state.clock.day).toBe(2);
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: 'day/ended', day: 1, cause: 'faint' }),
    );
    expect(result.events).toContainEqual(expect.objectContaining({ key: 'toast.fainted' }));
  });

  it('switches weather at segment boundaries during the day', () => {
    const base = createInitialState(9);
    const rainyAfternoon = {
      ...base,
      world: {
        ...base.world,
        weather: { current: 'cerah' as const, plan: ['cerah', 'hujan', 'hujan', 'hujan'] as const },
      },
    };
    const { state, events } = runSim(atTime(rainyAfternoon, 10, 59), 10, idle);
    expect(state.world.weather.current).toBe('hujan');
    expect(events).toEqual([{ type: 'weather/changed', weather: 'hujan' }]);
  });
});

describe('tickStepFor', () => {
  it('runs the clock at half speed behind the counter (D-05) but keeps real time', () => {
    const state = createInitialState(9);
    const free = tickStepFor(state);
    const counter = tickStepFor({ ...state, player: { ...state.player, activity: 'counter' } });
    expect(free).toEqual({ realDt: TIME.simDt, gameDtSec: GAME_SEC_PER_TICK });
    expect(counter).toEqual({
      realDt: TIME.simDt,
      gameDtSec: GAME_SEC_PER_TICK * TIME.counterFactor,
    });
    expect(Number.isInteger(counter.gameDtSec)).toBe(true);
  });

  it('runs the clock fast while resting on the bale-bale', () => {
    const state = createInitialState(9);
    const resting = tickStepFor({ ...state, player: { ...state.player, activity: 'resting' } });
    expect(resting).toEqual({ realDt: TIME.simDt, gameDtSec: GAME_SEC_PER_TICK * TIME.restFactor });
  });
});
