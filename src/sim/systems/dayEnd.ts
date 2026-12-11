import { TIME } from '../../config/game';
import type { SimEvent, SimResult } from '../events';
import { withRng } from '../rng';
import type { ClockState, GameState } from '../state';
import { SECONDS_PER_HOUR, calendarOf, dayStartTime, secondsIntoDay } from '../time';
import { teleportHome } from './player';
import { planDayWeather } from './weather';

export type DayEndCause = 'sleep' | 'dozeOff';

/** True once the night has gone past the doze-off hour. */
export function shouldDozeOff(clock: ClockState): boolean {
  return secondsIntoDay(clock) >= TIME.dozeOffHour * SECONDS_PER_HOUR;
}

/** Going to bed is only allowed in the evening or at night. */
export function requestSleep(state: GameState): SimResult {
  if (secondsIntoDay(state.clock) < TIME.sleepFromHour * SECONDS_PER_HOUR) {
    return { state, events: [{ type: 'toast', key: 'toast.sleepTooEarly', tone: 'info' }] };
  }
  return endDay(state, 'sleep');
}

/** Closes the current day and wakes Pak Darmo at home at the start of the next one. */
export function endDay(state: GameState, cause: DayEndCause): SimResult {
  const day = state.clock.day + 1;
  const { weather } = state.world;
  const previous = weather.plan[weather.plan.length - 1] ?? weather.current;
  const { value: plan, rng } = withRng(state.rng, (r) =>
    planDayWeather(r, calendarOf(day).monthIndex, previous),
  );
  const current = plan[0] ?? previous;

  const events: SimEvent[] = [{ type: 'day/ended', day: state.clock.day, cause }];
  if (cause === 'dozeOff') events.push({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' });
  if (current !== weather.current) events.push({ type: 'weather/changed', weather: current });

  return {
    state: teleportHome({
      ...state,
      rng,
      clock: { t: dayStartTime(day), day },
      world: { ...state.world, weather: { current, plan } },
    }),
    events,
  };
}
