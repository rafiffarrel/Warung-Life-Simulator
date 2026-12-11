import { EVENTS, FLOOD, POWER_CUT, PRICE_SPIKE, SIDE_JOB, THIEF } from '../../config/game';
import {
  CALENDAR_EVENTS,
  FLOOD_RISK,
  RANDOM_EVENT_IDS,
  RANDOM_EVENTS,
  SPIKE_CATEGORIES,
  type CalendarEventId,
  type RandomEventDef,
  type RandomEventId,
} from '../../content/events';
import { ITEM_LIST, type ItemId } from '../../content/items';
import { COUNTER_SPOT, LOCATIONS, type LocationId } from '../../content/village';
import { pipe, refuse, toast, type SimEvent, type SimResult } from '../events';
import { createRng, deriveSeed, type Rng } from '../rng';
import type { GameSec, GameState, Vec2 } from '../state';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE, minuteOfDay, secondsIntoDay } from '../time';
import { goAway } from './away';
import { calendarEventsAt, calendarEventsNow, eventEnd } from './calendar';
import { inQueue, queueSlots, spawnGroup } from './customers';
import { takeUnits, unitsOf } from './inventory';
import { hasFeature } from './modifiers';
import { changeAffinity } from './social';
import { addToday, changeReputation } from './stats';

/** Stream ids, so event rolls never disturb the main rng. */
const EVENT_STREAM = 0xe7e7;
const FLOOD_STREAM = 0xf100d;

const none = (state: GameState): SimResult => ({ state, events: [] });
const distance = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.z - b.z);
const hourIndex = (t: GameSec): number => Math.floor(t / SECONDS_PER_HOUR);
const hourOfDay = (state: GameState): number =>
  Math.floor(secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;
const between = (rng: Rng, min: number, max: number): number => min + rng.next() * (max - min);
const intBetween = (rng: Rng, min: number, max: number): number =>
  min + Math.floor(rng.next() * (max - min + 1));

const withCooldown = (state: GameState, id: RandomEventId): GameState => ({
  ...state,
  world: {
    ...state.world,
    cooldowns: {
      ...state.world.cooldowns,
      [id]: state.clock.day + RANDOM_EVENTS[id].cooldownDays,
    },
  },
});

const offCooldown = (state: GameState, id: RandomEventId): boolean =>
  (state.world.cooldowns[id] ?? 0) <= state.clock.day;

// ---------------------------------------------------------------------------
// Banjir (D-20)

/** Pak Darmo is close enough to the counter to lift the goods. */
export const nearWarung = (state: GameState): boolean =>
  distance(state.player.pos, COUNTER_SPOT) <= FLOOD.reach;

const canFlood = (state: GameState): boolean =>
  state.world.weather.current === 'hujanDeras' &&
  state.world.flood === null &&
  state.clock.day > EVENTS.calmDays &&
  offCooldown(state, 'banjir');

function startFlood(state: GameState): SimResult {
  const deadline = state.clock.t + FLOOD.warnMinutes * SECONDS_PER_MINUTE;
  const flooded = withCooldown(
    { ...state, world: { ...state.world, flood: { deadline, lifted: false } } },
    'banjir',
  );
  return { state: flooded, events: [toast('toast.flood.warning', 'warn')] };
}

/** "Angkat barang": lifts the low goods onto the bench before the water comes. */
export function liftGoods(state: GameState): SimResult {
  const { flood } = state.world;
  if (!flood) return refuse(state, 'toast.flood.none');
  if (flood.lifted) return refuse(state, 'toast.flood.already');
  const { activity, needs } = state.player;
  if ((activity !== 'free' && activity !== 'counter') || !nearWarung(state)) {
    return refuse(state, 'toast.flood.far');
  }
  if (needs.energi < FLOOD.liftEnergi) return refuse(state, 'toast.flood.tired');
  return {
    state: {
      ...state,
      player: { ...state.player, needs: { ...needs, energi: needs.energi - FLOOD.liftEnergi } },
      world: { ...state.world, flood: { ...flood, lifted: true } },
    },
    events: [toast('toast.flood.lifted', 'good')],
  };
}

/** Water through the warung: unlifted low goods lose 30–60 % (booked as spoiled). */
function soak(state: GameState, share: number): { state: GameState; cost: number } {
  let shelf = state.shop.shelf;
  let cost = 0;
  for (const itemId of FLOOD_RISK) {
    const lost = Math.floor(unitsOf(shelf, itemId) * share);
    const taken = lost > 0 ? takeUnits(shelf, itemId, lost) : null;
    if (taken) {
      shelf = taken.shelf;
      cost += taken.cost;
    }
  }
  return { state: { ...state, shop: { ...state.shop, shelf } }, cost };
}

/** The water arrives at the deadline (or overnight when `now` is set): lifted goods are safe. */
export function resolveFlood(state: GameState, now = false): SimResult {
  const { flood } = state.world;
  if (!flood || (!now && state.clock.t < flood.deadline)) return none(state);
  const dry: GameState = { ...state, world: { ...state.world, flood: null } };
  if (flood.lifted) return { state: dry, events: [toast('toast.flood.safe', 'good')] };
  const rng = createRng(deriveSeed(state.seed, FLOOD_STREAM, flood.deadline));
  const soaked = soak(dry, between(rng, FLOOD.lossMin, FLOOD.lossMax));
  if (soaked.cost === 0)
    return { state: soaked.state, events: [toast('toast.flood.passed', 'info')] };
  return {
    state: addToday(soaked.state, { spoiled: soaked.cost }),
    events: [toast('toast.flood.lost', 'warn', { amount: soaked.cost })],
  };
}

// ---------------------------------------------------------------------------
// Random events

const hasShelfStock = (state: GameState): boolean =>
  ITEM_LIST.some((i) => i.category !== 'digital' && unitsOf(state.shop.shelf, i.id) > 0);

/** Whether a random event could start right now. */
export function canStart(state: GameState, def: RandomEventDef): boolean {
  const hour = hourOfDay(state);
  if (def.weight <= 0 || !offCooldown(state, def.id)) return false;
  if (hour < def.hours[0] || hour >= def.hours[1]) return false;
  if (def.needsOpen && !state.shop.open) return false;
  switch (def.id) {
    case 'matiListrik':
      return !state.world.events.some((e) => e.id === 'matiListrik');
    case 'hargaNaik':
      return state.market.spikes.length === 0;
    case 'rombongan':
      return state.customers.filter(inQueue).length < queueSlots(state) && hasShelfStock(state);
    case 'maling':
      return state.player.activity !== 'counter' && hasShelfStock(state);
    case 'banjir':
      return false;
  }
}

function startPowerCut(state: GameState, rng: Rng): SimResult {
  const minutes = intBetween(rng, POWER_CUT.minMinutes, POWER_CUT.maxMinutes);
  const until = state.clock.t + minutes * SECONDS_PER_MINUTE;
  return {
    state: {
      ...state,
      world: { ...state.world, events: [...state.world.events, { id: 'matiListrik', until }] },
    },
    events: [toast('toast.event.start.matiListrik', 'warn')],
  };
}

function startPriceSpike(state: GameState, rng: Rng): SimResult {
  const category = rng.weighted(SPIKE_CATEGORIES.map((c) => [c, 1] as const));
  const mult = Math.round(between(rng, PRICE_SPIKE.multMin, PRICE_SPIKE.multMax) * 100) / 100;
  const untilDay = state.clock.day + intBetween(rng, PRICE_SPIKE.daysMin, PRICE_SPIKE.daysMax);
  return {
    state: {
      ...state,
      market: { ...state.market, spikes: [...state.market.spikes, { category, mult, untilDay }] },
    },
    events: [
      toast('toast.event.start.hargaNaik', 'warn', {
        category,
        pct: Math.round((mult - 1) * 100),
      }),
    ],
  };
}

/** A thief slips something off the shelf while nobody is at the counter. */
export function steal(state: GameState, rng: Rng): SimResult {
  if (hasFeature(state, 'cctv')) {
    return {
      state: changeReputation(state, THIEF.caughtRep),
      events: [toast('toast.event.malingCaught', 'good')],
    };
  }
  let shelf = state.shop.shelf;
  let cost = 0;
  for (let n = 0; n < 2; n += 1) {
    const pool = ITEM_LIST.filter((i) => i.category !== 'digital' && unitsOf(shelf, i.id) > 0);
    if (pool.length === 0) break;
    const itemId: ItemId = rng.weighted(pool.map((i) => [i.id, unitsOf(shelf, i.id)] as const));
    const want = intBetween(rng, THIEF.units[0], THIEF.units[1]);
    const taken = takeUnits(shelf, itemId, Math.min(want, unitsOf(shelf, itemId)));
    if (taken) {
      shelf = taken.shelf;
      cost += taken.cost;
    }
  }
  const robbed = { ...state, shop: { ...state.shop, shelf } };
  return {
    state: addToday(robbed, { stolen: cost }),
    events: [toast('toast.event.maling', 'warn', { amount: cost })],
  };
}

function startEvent(state: GameState, id: RandomEventId, rng: Rng): SimResult {
  const cooled = withCooldown(state, id);
  switch (id) {
    case 'matiListrik':
      return startPowerCut(cooled, rng);
    case 'hargaNaik':
      return startPriceSpike(cooled, rng);
    case 'rombongan': {
      const arrived = spawnGroup(cooled);
      return arrived
        ? { state: arrived, events: [toast('toast.event.start.rombongan', 'info')] }
        : none(cooled);
    }
    case 'maling':
      return steal(cooled, rng);
    case 'banjir':
      return startFlood(state);
  }
}

/**
 * Once a game hour: maybe a flood while it pours, and maybe one random event
 * from those that can happen now. Both use a stream derived from the seed and
 * the hour, so the rolls never shift the customers' random numbers.
 */
export function rollEvents(state: GameState): SimResult {
  if (state.clock.day <= EVENTS.calmDays) return none(state);
  const rng = createRng(deriveSeed(state.seed, EVENT_STREAM, hourIndex(state.clock.t)));
  const flooded =
    canFlood(state) && rng.chance(FLOOD.chancePerHour) ? startFlood(state) : none(state);
  if (!rng.chance(EVENTS.hourlyChance)) return flooded;
  const eligible = RANDOM_EVENT_IDS.map((id) => RANDOM_EVENTS[id]).filter((def) =>
    canStart(flooded.state, def),
  );
  if (eligible.length === 0) return flooded;
  const picked = rng.weighted(eligible.map((def) => [def.id, def.weight] as const));
  const started = startEvent(flooded.state, picked, rng);
  return { state: started.state, events: [...flooded.events, ...started.events] };
}

/** Lasting events (a power cut) that have run their time end, with the lights coming back. */
export function endLastingEvents(state: GameState): SimResult {
  const { events } = state.world;
  const over = events.filter((e) => e.until <= state.clock.t);
  if (over.length === 0) return none(state);
  return {
    state: {
      ...state,
      world: { ...state.world, events: events.filter((e) => e.until > state.clock.t) },
    },
    events: over.map(() => toast('toast.event.end.matiListrik', 'good')),
  };
}

const startToast = (id: CalendarEventId): SimEvent => toast(`toast.event.start.${id}`, 'info');

/** Announces calendar events as they begin. */
export function announceCalendar(state: GameState, prevT: GameSec): SimResult {
  const before = calendarEventsAt(state.clock.day, minuteOfDay({ t: prevT, day: state.clock.day }));
  const started = calendarEventsNow(state.clock).filter((id) => !before.includes(id));
  return { state, events: started.map(startToast) };
}

/** Calendar events already running when Pak Darmo wakes up. */
export const morningEvents = (state: GameState): SimResult => ({
  state,
  events: calendarEventsNow(state.clock).map(startToast),
});

/** Everything the village throws at the day, run once per tick after the weather. */
export function updateWorldEvents(state: GameState, prevT: GameSec): SimResult {
  return pipe(
    state,
    endLastingEvents,
    resolveFlood,
    (s) => announceCalendar(s, prevT),
    (s) => (hourIndex(prevT) !== hourIndex(s.clock.t) ? rollEvents(s) : none(s)),
  );
}

// ---------------------------------------------------------------------------
// Joining a gathering

/** Metres from a gathering's spot within which Pak Darmo can join in. */
export const JOIN_RADIUS = 3;

/** The gathering running at `place` that he hasn't joined yet today, if any. */
export function joinableAt(state: GameState, place: LocationId): CalendarEventId | null {
  const joined = state.world.joined.day === state.clock.day ? state.world.joined.ids : [];
  return (
    calendarEventsNow(state.clock).find(
      (id) => CALENDAR_EVENTS[id].join?.at === place && !joined.includes(id),
    ) ?? null
  );
}

/**
 * Takes part in Jumatan, pengajian, kerja bakti or the 17 Agustus lomba:
 * the village notices (reputation, friendship) and the time passes until it ends.
 */
export function joinEvent(state: GameState, place: LocationId): SimResult {
  if (state.player.activity !== 'free') return refuse(state, 'toast.join.busy');
  const id = joinableAt(state, place);
  const join = id ? CALENDAR_EVENTS[id].join : null;
  if (!id || !join) return refuse(state, 'toast.join.none');
  if (distance(state.player.pos, LOCATIONS[place]) > JOIN_RADIUS) {
    return refuse(state, 'toast.join.far');
  }
  const { needs } = state.player;
  if (needs.energi < join.energi + SIDE_JOB.energiMargin) return refuse(state, 'toast.join.tired');
  let next: GameState = {
    ...state,
    player: { ...state.player, needs: { ...needs, energi: needs.energi - join.energi } },
    world: {
      ...state.world,
      joined: {
        day: state.clock.day,
        ids: [...(state.world.joined.day === state.clock.day ? state.world.joined.ids : []), id],
      },
    },
  };
  next = changeReputation(next, join.reputation);
  for (const { npcId, amount } of join.affinity) next = changeAffinity(next, npcId, amount);
  next = addToday(next, { joined: 1 });
  return {
    state: goAway(next, { kind: 'event', id }, eventEnd(id, state.clock.day)),
    events: [toast('toast.join.start', 'good', { eventId: id })],
  };
}
