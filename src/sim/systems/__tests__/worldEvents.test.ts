import { describe, expect, it } from 'vitest';
import { EVENTS, FLOOD, PRICE_SPIKE, THIEF } from '../../../config/game';
import { RANDOM_EVENTS } from '../../../content/events';
import { ITEMS } from '../../../content/items';
import { COUNTER_SPOT, HOME_SPAWN, LOCATIONS } from '../../../content/village';
import { bareState, withStock } from '../../__tests__/support/fixtures';
import { atTime, runSim } from '../../__tests__/support/run';
import { createRng } from '../../rng';
import type { GameState } from '../../state';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../../time';
import { unitsOf } from '../inventory';
import { fairPrice, packPrice } from '../market';
import {
  announceCalendar,
  canStart,
  endLastingEvents,
  joinEvent,
  joinableAt,
  liftGoods,
  morningEvents,
  resolveFlood,
  rollEvents,
  steal,
  updateWorldEvents,
} from '../worldEvents';

const keys = (events: readonly { readonly type: string }[]): string[] =>
  events.flatMap((e) => ('key' in e && typeof e.key === 'string' ? [e.key] : []));

/** Day `day` at hh:00 with a stocked shelf and Pak Darmo at the counter spot. */
function onDay(day: number, hour: number, minute = 0): GameState {
  const base = bareState();
  const stocked = withStock(base, { beras_liter: 10, gula_pasir: 10, kopi_sachet: 10 });
  return atTime(
    {
      ...stocked,
      clock: { ...stocked.clock, day },
      player: { ...stocked.player, pos: COUNTER_SPOT },
    },
    hour,
    minute,
  );
}

const pouring = (state: GameState): GameState => ({
  ...state,
  world: { ...state.world, weather: { ...state.world.weather, current: 'hujanDeras' } },
});

const flooded = (state: GameState, lifted = false): GameState => ({
  ...state,
  world: { ...state.world, flood: { deadline: state.clock.t + 600, lifted } },
});

/** Rolls hour after hour until `found` says an event happened, or gives up after `limit` hours. */
function rollUntil(start: GameState, found: (s: GameState) => boolean, limit = 400): GameState {
  let state = start;
  for (let i = 0; i < limit; i += 1) {
    const rolled = rollEvents(state).state;
    if (found(rolled)) return rolled;
    state = { ...state, clock: { ...state.clock, t: state.clock.t + SECONDS_PER_HOUR } };
  }
  throw new Error('no event in time');
}

describe('banjir (D-20)', () => {
  it('only comes with heavy rain, after the calm first days', () => {
    expect(rollEvents(pouring(onDay(EVENTS.calmDays, 10))).state.world.flood).toBeNull();
    const dry = onDay(10, 10);
    for (let h = 0; h < 50; h += 1) {
      const at = { ...dry, clock: { ...dry.clock, t: dry.clock.t + h * SECONDS_PER_HOUR } };
      expect(rollEvents(at).state.world.flood).toBeNull();
    }
    const wet = rollUntil(pouring(onDay(10, 6)), (s) => s.world.flood !== null);
    expect(wet.world.flood).toEqual({
      deadline: expect.any(Number) as number,
      lifted: false,
    });
    expect(wet.world.cooldowns.banjir).toBe(wet.clock.day + RANDOM_EVENTS.banjir.cooldownDays);
  });

  it('can be beaten by lifting the low goods in time', () => {
    const state = flooded(onDay(10, 10));
    const lifted = liftGoods(state);
    expect(lifted.state.world.flood?.lifted).toBe(true);
    expect(lifted.state.player.needs.energi).toBe(state.player.needs.energi - FLOOD.liftEnergi);
    expect(keys(liftGoods(lifted.state).events)).toEqual(['toast.flood.already']);
    const later = {
      ...lifted.state,
      clock: { ...lifted.state.clock, t: lifted.state.clock.t + 600 },
    };
    const passed = resolveFlood(later);
    expect(passed.state.world.flood).toBeNull();
    expect(unitsOf(passed.state.shop.shelf, 'beras_liter')).toBe(10);
    expect(keys(passed.events)).toEqual(['toast.flood.safe']);
  });

  it('soaks 30–60 % of the low goods when nobody lifted them', () => {
    const state = flooded(onDay(10, 10));
    expect(resolveFlood(state).state).toBe(state);
    const due = { ...state, clock: { ...state.clock, t: state.clock.t + 600 } };
    const soaked = resolveFlood(due);
    const left = unitsOf(soaked.state.shop.shelf, 'beras_liter');
    expect(left).toBeGreaterThanOrEqual(4);
    expect(left).toBeLessThanOrEqual(7);
    expect(unitsOf(soaked.state.shop.shelf, 'kopi_sachet')).toBe(10);
    expect(soaked.state.stats.today.spoiled).toBeGreaterThan(0);
    expect(keys(soaked.events)).toEqual(['toast.flood.lost']);
    const empty = { ...due, shop: { ...due.shop, shelf: {} } };
    expect(keys(resolveFlood(empty).events)).toEqual(['toast.flood.passed']);
  });

  it('needs him at the warung, awake enough, and a flood to lift for', () => {
    expect(keys(liftGoods(onDay(10, 10)).events)).toEqual(['toast.flood.none']);
    const far = flooded({ ...onDay(10, 10), player: { ...onDay(10, 10).player, pos: HOME_SPAWN } });
    expect(keys(liftGoods(far).events)).toEqual(['toast.flood.far']);
    const base = flooded(onDay(10, 10));
    const tired = {
      ...base,
      player: { ...base.player, needs: { ...base.player.needs, energi: 2 } },
    };
    expect(keys(liftGoods(tired).events)).toEqual(['toast.flood.tired']);
  });
});

describe('random events', () => {
  it('stay away in the first days', () => {
    const early = onDay(EVENTS.calmDays, 10);
    expect(rollEvents(early).state).toBe(early);
  });

  it('respect hours, cooldowns and the warung being open', () => {
    const open = (s: GameState): GameState => ({ ...s, shop: { ...s.shop, open: true } });
    expect(canStart(open(onDay(10, 12)), RANDOM_EVENTS.rombongan)).toBe(true);
    expect(canStart(onDay(10, 12), RANDOM_EVENTS.rombongan)).toBe(false);
    expect(canStart(open(onDay(10, 5)), RANDOM_EVENTS.rombongan)).toBe(false);
    const cooled = open(onDay(10, 12));
    const waiting = { ...cooled, world: { ...cooled.world, cooldowns: { rombongan: 11 } } };
    expect(canStart(waiting, RANDOM_EVENTS.rombongan)).toBe(false);
    expect(canStart(onDay(10, 12), RANDOM_EVENTS.banjir)).toBe(false);
    expect(canStart(onDay(10, 8), RANDOM_EVENTS.hargaNaik)).toBe(true);
    const spiked = onDay(10, 8);
    const withSpike = {
      ...spiked,
      market: {
        ...spiked.market,
        spikes: [{ category: 'sembako' as const, mult: 1.2, untilDay: 12 }],
      },
    };
    expect(canStart(withSpike, RANDOM_EVENTS.hargaNaik)).toBe(false);
    const serving = open({
      ...onDay(10, 12),
      player: { ...onDay(10, 12).player, activity: 'counter' },
    });
    expect(canStart(serving, RANDOM_EVENTS.maling)).toBe(false);
  });

  it('cut the power for a few hours, then bring it back', () => {
    const start = onDay(10, 9);
    const only = (s: GameState): GameState => ({
      ...s,
      world: { ...s.world, cooldowns: { hargaNaik: 99, rombongan: 99, maling: 99 } },
    });
    const cut = rollUntil(only(start), (s) => s.world.events.length > 0);
    const [event] = cut.world.events;
    expect(event?.id).toBe('matiListrik');
    const minutes = ((event?.until ?? 0) - cut.clock.t) / SECONDS_PER_MINUTE;
    expect(minutes).toBeGreaterThanOrEqual(120);
    expect(minutes).toBeLessThanOrEqual(300);
    const back = endLastingEvents({ ...cut, clock: { ...cut.clock, t: event?.until ?? 0 } });
    expect(back.state.world.events).toEqual([]);
    expect(keys(back.events)).toEqual(['toast.event.end.matiListrik']);
    expect(endLastingEvents(cut).state).toBe(cut);
  });

  it('raise one category at the agent and what customers think is fair', () => {
    const start = onDay(10, 6);
    const only = {
      ...start,
      world: { ...start.world, cooldowns: { matiListrik: 99, rombongan: 99, maling: 99 } },
    };
    const spiked = rollUntil(only, (s) => s.market.spikes.length > 0);
    const [spike] = spiked.market.spikes;
    expect(spike?.mult).toBeGreaterThanOrEqual(PRICE_SPIKE.multMin);
    expect(spike?.mult).toBeLessThanOrEqual(PRICE_SPIKE.multMax);
    const days = (spike?.untilDay ?? 0) - spiked.clock.day;
    expect(days).toBeGreaterThanOrEqual(PRICE_SPIKE.daysMin);
    expect(days).toBeLessThanOrEqual(PRICE_SPIKE.daysMax);
    const market = {
      ...start.market,
      spikes: [{ category: 'sembako' as const, mult: 1.2, untilDay: 15 }],
    };
    expect(packPrice(market, 'beras_liter')).toBeGreaterThan(
      packPrice(start.market, 'beras_liter'),
    );
    expect(fairPrice(market, 'beras_liter')).toBe(17_000);
    expect(fairPrice(market, 'permen')).toBe(ITEMS.permen.refPrice);
  });

  it('send a rombongan with a big order', () => {
    const start = onDay(10, 9);
    const open: GameState = {
      ...start,
      shop: { ...start.shop, open: true },
      world: { ...start.world, cooldowns: { matiListrik: 99, hargaNaik: 99, maling: 99 } },
    };
    const arrived = rollUntil(open, (s) => s.customers.length > 0);
    const [group] = arrived.customers;
    expect(group?.group).toBe(true);
    expect(group?.qris).toBe(false);
    expect(group?.wants.length).toBeGreaterThanOrEqual(1);
    for (const line of group?.wants ?? []) expect(line.qty).toBeGreaterThanOrEqual(3);
  });
});

describe('maling', () => {
  it('takes a few units off the shelf and books them as stolen', () => {
    const state = onDay(10, 12);
    const robbed = steal(state, createRng(5));
    const before = 30;
    const after = ['beras_liter', 'gula_pasir', 'kopi_sachet'] as const;
    const left = after.reduce((sum, id) => sum + unitsOf(robbed.state.shop.shelf, id), 0);
    expect(before - left).toBeGreaterThanOrEqual(THIEF.units[0]);
    expect(before - left).toBeLessThanOrEqual(THIEF.units[1] * 2);
    expect(robbed.state.stats.today.stolen).toBe((before - left) * 1_000);
    expect(keys(robbed.events)).toEqual(['toast.event.maling']);
  });

  it('runs off when the CCTV is watching', () => {
    const base = onDay(10, 12);
    const watched = { ...base, progression: { ...base.progression, upgrades: ['cctv' as const] } };
    const foiled = steal(watched, createRng(5));
    expect(foiled.state.shop.shelf).toBe(watched.shop.shelf);
    expect(foiled.state.reputation).toBe(watched.reputation + THIEF.caughtRep);
    expect(keys(foiled.events)).toEqual(['toast.event.malingCaught']);
  });
});

describe('calendar announcements', () => {
  it('announce an event as it starts, once', () => {
    const before = onDay(5, 11, 29);
    const after = atTime(before, 11, 31);
    expect(keys(announceCalendar(after, before.clock.t).events)).toEqual([
      'toast.event.start.jumatan',
    ]);
    expect(announceCalendar(atTime(before, 11, 45), after.clock.t).events).toEqual([]);
    expect(keys(morningEvents(onDay(7, 6)).events)).toEqual(['toast.event.start.kerjaBakti']);
  });

  it('run each tick through updateWorldEvents', () => {
    const start = onDay(5, 11, 29);
    const ran = runSim(start, 10, () => []);
    expect(keys(ran.events)).toContain('toast.event.start.jumatan');
    expect(updateWorldEvents(start, start.clock.t).events).toEqual([]);
  });
});

describe('joining a gathering', () => {
  const atMasjid = (state: GameState): GameState => ({
    ...state,
    player: { ...state.player, pos: LOCATIONS.masjid },
  });

  it('takes Friday prayers at the masjid until they end', () => {
    const state = atMasjid(onDay(5, 12));
    expect(joinableAt(state, 'masjid')).toBe('jumatan');
    const joined = joinEvent(state, 'masjid');
    expect(joined.state.player.activity).toBe('away');
    expect(joined.state.player.away).toEqual({
      reason: { kind: 'event', id: 'jumatan' },
      until: 4 * 86_400 + 13 * SECONDS_PER_HOUR,
    });
    expect(joined.state.reputation).toBe(state.reputation + 0.5);
    expect(joined.state.npcs.ustazHilman.affinity).toBe(state.npcs.ustazHilman.affinity + 2);
    expect(joined.state.stats.today.joined).toBe(1);
    expect(joinableAt(joined.state, 'masjid')).toBeNull();
    expect(keys(joined.events)).toEqual(['toast.join.start']);
  });

  it('passes the time fast and brings him back when it is over', () => {
    const joined = joinEvent(atMasjid(onDay(5, 12, 30)), 'masjid').state;
    const ran = runSim(joined, 400, () => []);
    expect(ran.state.player.activity).toBe('free');
    expect(ran.state.player.away).toBeNull();
    expect(keys(ran.events)).toContain('toast.join.done');
  });

  it('turns him away when there is nothing on, he is busy, far or worn out', () => {
    expect(keys(joinEvent(atMasjid(onDay(5, 10)), 'masjid').events)).toEqual(['toast.join.none']);
    expect(keys(joinEvent(onDay(5, 12), 'masjid').events)).toEqual(['toast.join.far']);
    const busy = atMasjid(onDay(5, 12));
    const serving = { ...busy, player: { ...busy.player, activity: 'counter' as const } };
    expect(keys(joinEvent(serving, 'masjid').events)).toEqual(['toast.join.busy']);
    const minggu = onDay(7, 6);
    const tired = {
      ...minggu,
      player: {
        ...minggu.player,
        pos: LOCATIONS.lapangan,
        needs: { ...minggu.player.needs, energi: 10 },
      },
    };
    expect(keys(joinEvent(tired, 'lapangan').events)).toEqual(['toast.join.tired']);
    const fit = { ...tired, player: { ...tired.player, needs: tired.player.needs } };
    const rested = {
      ...fit,
      player: { ...fit.player, needs: { ...fit.player.needs, energi: 80 } },
    };
    const worked = joinEvent(rested, 'lapangan').state;
    expect(worked.player.needs.energi).toBe(68);
    expect(worked.npcs.pakRt.affinity).toBe(rested.npcs.pakRt.affinity + 5);
  });
});
