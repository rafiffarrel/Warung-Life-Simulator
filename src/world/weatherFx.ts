import { FLOOD, WEATHER_FX } from '../config/game';
import type { FloodState, GameSec, Weather } from '../sim/state';
import { SECONDS_PER_MINUTE } from '../sim/time';

/** Rain streaks to draw for the weather, scaled by the graphics preset's particle share. */
export const rainCount = (weather: Weather, share = 1): number =>
  Math.round(WEATHER_FX.rain[weather] * share);

/**
 * Where the flood water should be: rising from the ground when the warning
 * comes to just under the floors at the deadline, and gone when there is no flood.
 */
export function floodLevel(flood: FloodState | null, t: GameSec): number {
  if (!flood) return 0;
  const warning = FLOOD.warnMinutes * SECONDS_PER_MINUTE;
  const share = 1 - (flood.deadline - t) / warning;
  return WEATHER_FX.floodTop * Math.min(1, Math.max(0, share));
}

/** Moves a falling streak down by `dy`, wrapping it back to the top of the column. */
export function fallen(y: number, dy: number): number {
  const next = y - dy;
  return next < 0 ? next + WEATHER_FX.rainTop : next;
}
