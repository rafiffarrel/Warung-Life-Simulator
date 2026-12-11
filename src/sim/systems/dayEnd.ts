import { ECONOMY, NEEDS, REPUTATION, STATS, TIME } from '../../config/game';
import { pipe, toast, type DayEndCause, type SimEvent, type SimResult } from '../events';
import { pay, roundTo, walletTotal } from '../money';
import { withRng } from '../rng';
import {
  emptyDayStats,
  type ClockState,
  type DayIndex,
  type GameState,
  type GameSec,
  type Needs,
} from '../state';
import {
  SECONDS_PER_DAY,
  SECONDS_PER_HOUR,
  calendarOf,
  dayStartTime,
  secondsIntoDay,
} from '../time';
import { billsMorning } from './bills';
import { isRamadan } from './calendar';
import { initialCat } from './cat';
import { resolvePromises } from './debt';
import { flushCourier } from './delivery';
import { spoil } from './inventory';
import { expireSpikes, walkMarket, weekOf } from './market';
import { rollDailies } from './missions';
import { resetNpcs } from './npcSchedule';
import { teleportHome } from './player';
import { addToday, addTotals, buildReport, changeReputation } from './stats';
import { morningMessages } from './story';
import { planDayWeather } from './weather';
import { morningEvents, resolveFlood } from './worldEvents';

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

/** Switches getting up for sahur during Ramadan on or off. */
export function setSahur(state: GameState, on: boolean): SimResult {
  return { state: { ...state, world: { ...state.world, sahur: on } }, events: [] };
}

/** When Pak Darmo wakes on `day`: 05:00, or 03:00 for sahur in Ramadan when he chose to. */
export function wakeTime(state: GameState, day: DayIndex): GameSec {
  return state.world.sahur && isRamadan(day)
    ? (day - 1) * SECONDS_PER_DAY + TIME.sahurHour * SECONDS_PER_HOUR
    : dayStartTime(day);
}

/**
 * Puts the warung to bed: the courier drops off, customers go home, the
 * shutters come down, any line in the pond is reeled in and the power comes back.
 */
function closeUp(state: GameState): SimResult {
  const flushed = flushCourier(state);
  return {
    state: {
      ...flushed.state,
      customers: [],
      checkout: null,
      shop: { ...flushed.state.shop, open: false },
      player: {
        ...flushed.state.player,
        activity: 'free',
        restUntil: null,
        away: null,
        fishing: null,
      },
      world: { ...flushed.state.world, events: [] },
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

/**
 * Fainting (brief §4): a neighbour carries him home and he pays for the
 * puskesmas visit, a share of the cash on hand; the village talks.
 */
function faint(state: GameState): SimResult {
  const cost = roundTo(walletTotal(state.wallet) * NEEDS.faintCashShare, ECONOMY.priceStep);
  const paid = addToday(
    { ...state, wallet: { ...state.wallet, ...pay(state.wallet, cost) } },
    { personal: cost },
  );
  return {
    state: changeReputation(paid, REPUTATION.faint),
    events: [toast('toast.fainted', 'warn', { amount: cost })],
  };
}

/** How he wakes: rested by a real night in bed, hungrier and thirstier either way. */
function wakeNeeds(needs: Needs, cause: DayEndCause): Needs {
  return {
    energi: NEEDS.wake[cause],
    lapar: Math.max(0, needs.lapar - NEEDS.overnight.lapar),
    haus: Math.max(0, needs.haus - NEEDS.overnight.haus),
  };
}

/** Closes the current day and wakes Pak Darmo at home at the start of the next one. */
export function endDay(state: GameState, cause: DayEndCause): SimResult {
  const day = state.clock.day + 1;
  const fainted = cause === 'faint' ? faint(state) : { state, events: [] };
  const flooded = resolveFlood(fainted.state, true);
  const closed = closeUp(flooded.state);
  const spoiled = spoilOvernight(closed.state, day);
  const report = buildReport(spoiled.state);
  const stats = {
    ...spoiled.state.stats,
    today: emptyDayStats(spoiled.state.reputation),
    lifetime: addTotals(spoiled.state.stats.lifetime, spoiled.state.stats.today),
    todayItems: {},
    days: [...spoiled.state.stats.days, report].slice(-STATS.daysKept),
  };

  const week = weekOf(day);
  const walked =
    week === state.market.week ? state.market : walkMarket(state.market, state.seed, week);
  const market = expireSpikes(walked, day);

  const { weather } = state.world;
  const previous = weather.plan[weather.plan.length - 1] ?? weather.current;
  const { value: plan, rng } = withRng(spoiled.state.rng, (r) =>
    planDayWeather(r, calendarOf(day).monthIndex, previous),
  );
  const current = plan[0] ?? previous;

  const events: SimEvent[] = [
    ...fainted.events,
    ...flooded.events,
    ...closed.events,
    ...spoiled.events,
    { type: 'day/ended', day: state.clock.day, cause, report },
  ];
  if (cause === 'dozeOff') events.push(toast('toast.dozedOff', 'warn'));
  if (current !== weather.current) events.push({ type: 'weather/changed', weather: current });

  const woken = teleportHome({
    ...spoiled.state,
    rng,
    stats,
    market,
    clock: { t: wakeTime(state, day), day },
    world: { ...spoiled.state.world, weather: { current, plan } },
    cat: initialCat(),
  });
  const morning = resetNpcs({
    ...woken,
    player: { ...woken.player, needs: wakeNeeds(woken.player.needs, cause) },
  });
  const started = pipe(
    rollDailies(morning),
    (s) => resolvePromises(s, day),
    morningMessages,
    billsMorning,
    morningEvents,
  );
  return { state: started.state, events: [...events, ...started.events] };
}
