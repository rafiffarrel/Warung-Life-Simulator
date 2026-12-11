import { describe, expect, it } from 'vitest';
import { WEATHER } from '../../../config/game';
import { createRng } from '../../rng';
import { createInitialState, type Weather } from '../../state';
import { atTime } from '../../__tests__/support/run';
import { oddsFor, planDayWeather, segmentAt, updateWeather } from '../weather';

const rainShare = (monthIndex: number): number => {
  const rng = createRng(2024);
  let rainy = 0;
  let total = 0;
  let previous: Weather = 'cerah';
  for (let day = 0; day < 2000; day += 1) {
    const plan = planDayWeather(rng, monthIndex, previous);
    for (const w of plan) {
      total += 1;
      if (w === 'hujan' || w === 'hujanDeras') rainy += 1;
    }
    previous = plan[plan.length - 1] ?? previous;
  }
  return rainy / total;
};

describe('oddsFor', () => {
  it('uses rainy-season odds from November to March only', () => {
    expect(oddsFor(0)).toBe(WEATHER.odds.rainy);
    expect(oddsFor(10)).toBe(WEATHER.odds.rainy);
    expect(oddsFor(7)).toBe(WEATHER.odds.dry);
    expect(oddsFor(4)).toBe(WEATHER.odds.dry);
  });
});

describe('planDayWeather', () => {
  it('returns one weather per segment', () => {
    const plan = planDayWeather(createRng(1), 7, 'cerah');
    expect(plan).toHaveLength(WEATHER.segmentStartHours.length);
  });

  it('is deterministic for the same rng state', () => {
    expect(planDayWeather(createRng(77), 1, 'hujan')).toEqual(
      planDayWeather(createRng(77), 1, 'hujan'),
    );
  });

  it('rains clearly more in the rainy season than in the dry season', () => {
    const dry = rainShare(7);
    const wet = rainShare(1);
    expect(dry).toBeGreaterThan(0.08);
    expect(dry).toBeLessThan(0.22);
    expect(wet).toBeGreaterThan(0.35);
    expect(wet).toBeLessThan(0.55);
  });
});

describe('segmentAt', () => {
  it('maps hours of the gameplay day to segments, including after midnight', () => {
    expect(segmentAt(5 * 3600)).toBe(0);
    expect(segmentAt(10.99 * 3600)).toBe(0);
    expect(segmentAt(11 * 3600)).toBe(1);
    expect(segmentAt(16 * 3600)).toBe(2);
    expect(segmentAt(19 * 3600)).toBe(3);
    expect(segmentAt(24.5 * 3600)).toBe(3);
  });
});

describe('updateWeather', () => {
  const base = createInitialState(1);
  const withPlan = {
    ...base,
    world: {
      ...base.world,
      weather: { current: 'cerah' as const, plan: ['cerah', 'hujan', 'hujan', 'berawan'] as const },
    },
  };

  it('does nothing inside the current segment', () => {
    const state = atTime(withPlan, 9);
    expect(updateWeather(state)).toEqual({ state, events: [] });
  });

  it('switches weather and reports it when a new segment starts', () => {
    const { state, events } = updateWeather(atTime(withPlan, 11));
    expect(state.world.weather.current).toBe('hujan');
    expect(events).toEqual([{ type: 'weather/changed', weather: 'hujan' }]);
  });
});
