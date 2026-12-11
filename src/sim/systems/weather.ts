import { WEATHER } from '../../config/game';
import type { SimResult } from '../events';
import type { Rng } from '../rng';
import { WEATHERS, type GameState, type Weather } from '../state';
import { SECONDS_PER_HOUR, secondsIntoDay } from '../time';

/** Relative weights for a fresh weather roll in the given month (0 = Januari). */
export function oddsFor(monthIndex: number): Readonly<Record<Weather, number>> {
  return WEATHER.rainyMonths.includes(monthIndex) ? WEATHER.odds.rainy : WEATHER.odds.dry;
}

/**
 * Rolls one weather per day segment. Each segment keeps the previous one's
 * weather with probability `persistence`, otherwise it is drawn from the
 * season's odds, so mornings and afternoons feel connected.
 */
export function planDayWeather(rng: Rng, monthIndex: number, previous: Weather): Weather[] {
  const odds = oddsFor(monthIndex);
  const entries = WEATHERS.map((weather) => [weather, odds[weather]] as const);
  const plan: Weather[] = [];
  let last = previous;
  for (let i = 0; i < WEATHER.segmentStartHours.length; i += 1) {
    last = rng.chance(WEATHER.persistence) ? last : rng.weighted(entries);
    plan.push(last);
  }
  return plan;
}

/** Index of the weather segment active at `seconds` into the gameplay day. */
export function segmentAt(seconds: number): number {
  const hour = seconds / SECONDS_PER_HOUR;
  let index = 0;
  WEATHER.segmentStartHours.forEach((start, i) => {
    if (hour >= start) index = i;
  });
  return index;
}

/** Switches the current weather when the clock enters a new segment. */
export function updateWeather(state: GameState): SimResult {
  const { weather } = state.world;
  const next = weather.plan[segmentAt(secondsIntoDay(state.clock))] ?? weather.current;
  if (next === weather.current) return { state, events: [] };
  return {
    state: { ...state, world: { ...state.world, weather: { ...weather, current: next } } },
    events: [{ type: 'weather/changed', weather: next }],
  };
}
