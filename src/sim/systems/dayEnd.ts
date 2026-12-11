import { STATS, TIME } from '../../config/game';
import { toast, type SimEvent, type SimResult } from '../events';
import { withRng } from '../rng';
import { emptyDayStats, type ClockState, type GameState } from '../state';
import { SECONDS_PER_HOUR, calendarOf, dayStartTime, secondsIntoDay } from '../time';
import { flushCourier } from './delivery';
import { spoil } from './inventory';
import { walkMarket, weekOf } from './market';
import { teleportHome } from './player';
import { addToday, buildReport } from './stats';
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

/** Puts the warung to bed: the courier drops off, customers go home, the shutters come down. */
function closeUp(state: GameState): SimResult {
  const flushed = flushCourier(state);
  return {
    state: {
      ...flushed.state,
      customers: [],
      checkout: null,
      shop: { ...flushed.state.shop, open: false },
      player: { ...flushed.state.player, activity: 'free' },
    },
    events: flushed.events,
  };
}

/** Throws out stock that won't be good tomorrow and books it on today's sheet. */
function spoilOvernight(state: GameState, tomorrow: number): SimResult {
  const { shelf, lost } = spoil(state.shop.shelf, tomorrow);
  if (lost.length === 0) return { state, events: [] };
  const cost = lost.reduce((sum, l) => sum + l.cost, 0);
  return {
    state: addToday({ ...state, shop: { ...state.shop, shelf } }, { spoiled: cost }),
    events: [toast('toast.spoiled', 'warn', { amount: cost })],
  };
}

/** Closes the current day and wakes Pak Darmo at home at the start of the next one. */
export function endDay(state: GameState, cause: DayEndCause): SimResult {
  const day = state.clock.day + 1;
  const closed = closeUp(state);
  const spoiled = spoilOvernight(closed.state, day);
  const report = buildReport(spoiled.state);
  const stats = {
    ...spoiled.state.stats,
    today: emptyDayStats(spoiled.state.reputation),
    days: [...spoiled.state.stats.days, report].slice(-STATS.daysKept),
  };

  const week = weekOf(day);
  const market =
    week === state.market.week ? state.market : walkMarket(state.market, state.seed, week);

  const { weather } = state.world;
  const previous = weather.plan[weather.plan.length - 1] ?? weather.current;
  const { value: plan, rng } = withRng(spoiled.state.rng, (r) =>
    planDayWeather(r, calendarOf(day).monthIndex, previous),
  );
  const current = plan[0] ?? previous;

  const events: SimEvent[] = [
    ...closed.events,
    ...spoiled.events,
    { type: 'day/ended', day: state.clock.day, cause, report },
  ];
  if (cause === 'dozeOff') events.push(toast('toast.dozedOff', 'warn'));
  if (current !== weather.current) events.push({ type: 'weather/changed', weather: current });

  return {
    state: teleportHome({
      ...spoiled.state,
      rng,
      stats,
      market,
      clock: { t: dayStartTime(day), day },
      world: { ...state.world, weather: { current, plan } },
    }),
    events,
  };
}
