import { describe, expect, it } from 'vitest';
import { FISHING } from '../../../config/game';
import { FISH } from '../../../content/fish';
import { COUNTER_SPOT, FISHING_SPOT, FISH_BUYER_SPOT } from '../../../content/village';
import { bareState } from '../../__tests__/support/fixtures';
import { atTime, runSim } from '../../__tests__/support/run';
import type { GameState, Vec2 } from '../../state';
import { SECONDS_PER_MINUTE } from '../../time';
import {
  castLine,
  eatFish,
  pantryValue,
  pondOpen,
  resolveCatch,
  sellFish,
  stopFishing,
  updateFishing,
} from '../fishing';

function at(state: GameState, pos: Vec2): GameState {
  return { ...state, player: { ...state.player, pos } };
}

/** On the dock at hh:00 of day 1. */
const onDock = (hour: number, seed = 1): GameState =>
  atTime(at(bareState(seed), FISHING_SPOT), hour);

function hooked(state: GameState): GameState {
  const cast = castLine(state).state;
  const fishing = cast.player.fishing;
  if (!fishing) throw new Error('expected a cast line');
  return updateFishing({ ...cast, clock: { ...cast.clock, t: fishing.biteAt } }).state;
}

const withPantry = (state: GameState, pantry: GameState['player']['pantry']): GameState => ({
  ...state,
  player: { ...state.player, pantry },
});

describe('castLine', () => {
  it('opens the pond from dawn until night', () => {
    expect(pondOpen(onDock(FISHING.hours[0]))).toBe(true);
    expect(pondOpen(onDock(FISHING.hours[1] - 1))).toBe(true);
    expect(pondOpen(onDock(FISHING.hours[1]))).toBe(false);
    expect(pondOpen(onDock(4))).toBe(false);
  });

  it('refuses away from the dock, in the dark and when he is worn out', () => {
    const toastKey = (s: GameState): unknown => castLine(s).events[0];
    expect(toastKey(at(onDock(8), COUNTER_SPOT))).toMatchObject({ key: 'toast.fishing.far' });
    expect(toastKey(onDock(22))).toMatchObject({ key: 'toast.fishing.dark' });
    const tired = onDock(8);
    expect(
      toastKey({
        ...tired,
        player: {
          ...tired.player,
          needs: { ...tired.player.needs, energi: FISHING.minEnergi - 1 },
        },
      }),
    ).toMatchObject({ key: 'toast.fishing.tired' });
  });

  it('does nothing while he is busy', () => {
    const busy = onDock(8);
    const counter: GameState = { ...busy, player: { ...busy.player, activity: 'counter' } };
    expect(castLine(counter)).toEqual({ state: counter, events: [] });
  });

  it('picks the fish now and sets the bite 10 to 35 game minutes away', () => {
    const start = onDock(8);
    const { state, events } = castLine(start);
    expect(events).toEqual([]);
    expect(state.player.activity).toBe('fishing');
    expect(state.player.needs.energi).toBe(start.player.needs.energi - FISHING.castEnergi);
    const fishing = state.player.fishing;
    expect(fishing?.bitten).toBe(false);
    const wait = ((fishing?.biteAt ?? 0) - start.clock.t) / SECONDS_PER_MINUTE;
    expect(wait).toBeGreaterThanOrEqual(FISHING.biteMin);
    expect(wait).toBeLessThanOrEqual(FISHING.biteMax);
    expect(castLine(start).state.player.fishing).toEqual(fishing);
    expect(state.rng).not.toEqual(start.rng);
  });

  it('gets more lele and belut in the evening rain than on a sunny morning', () => {
    const nightFish = (hour: number, rain: boolean): number => {
      let count = 0;
      for (let seed = 1; seed <= 300; seed += 1) {
        const dock = onDock(hour, seed);
        const weather = rain
          ? { ...dock.world.weather, current: 'hujan' as const }
          : { ...dock.world.weather, current: 'cerah' as const };
        const fish = castLine({ ...dock, world: { ...dock.world, weather } }).state.player.fishing
          ?.fish;
        if (fish && FISH[fish].night) count += 1;
      }
      return count;
    };
    expect(nightFish(19, true)).toBeGreaterThan(nightFish(8, false) * 1.5);
  });
});

describe('the bite and the catch', () => {
  it('bites only once its time comes, and only once', () => {
    const cast = castLine(onDock(8)).state;
    expect(updateFishing(cast)).toEqual({ state: cast, events: [] });
    const biteAt = cast.player.fishing?.biteAt ?? 0;
    const { state, events } = updateFishing({ ...cast, clock: { ...cast.clock, t: biteAt } });
    expect(state.player.fishing?.bitten).toBe(true);
    expect(events).toEqual([{ type: 'fishing/bite', fish: cast.player.fishing?.fish }]);
    expect(updateFishing(state).events).toEqual([]);
    expect(updateFishing(onDock(8)).events).toEqual([]);
  });

  it('runs the wait on the fast fishing clock', () => {
    const cast = castLine(onDock(8)).state;
    const ran = runSim(cast, 200, () => []);
    expect(ran.events.some((e) => e.type === 'fishing/bite')).toBe(true);
    expect(ran.state.player.fishing?.bitten).toBe(true);
  });

  it('puts a landed fish in his pantry and counts it', () => {
    const bitten = hooked(onDock(8));
    const fish = bitten.player.fishing?.fish ?? 'wader';
    const { state, events } = resolveCatch(bitten, true);
    expect(state.player.pantry[fish]).toBe(1);
    expect(state.player.activity).toBe('free');
    expect(state.player.fishing).toBeNull();
    expect(state.stats.today.fish).toBe(1);
    expect(events).toEqual([
      { type: 'toast', key: 'toast.fishing.caught', tone: 'good', vars: { fishId: fish } },
    ]);
  });

  it('lets a lost fish go without a catch', () => {
    const bitten = hooked(onDock(8));
    const { state, events } = resolveCatch(bitten, false);
    expect(state.player.pantry).toEqual({});
    expect(state.player.activity).toBe('free');
    expect(state.stats.today.fish).toBe(0);
    expect(events[0]).toMatchObject({ key: 'toast.fishing.lost' });
  });

  it('ignores a result while nothing is on the hook', () => {
    const cast = castLine(onDock(8)).state;
    expect(resolveCatch(cast, true)).toEqual({ state: cast, events: [] });
  });

  it('reels in early, and ignores a stop when he is not fishing', () => {
    const cast = castLine(onDock(8)).state;
    const stopped = stopFishing(cast).state;
    expect(stopped.player.activity).toBe('free');
    expect(stopped.player.fishing).toBeNull();
    expect(stopFishing(stopped).state).toBe(stopped);
  });
});

describe('eating and selling fish', () => {
  it('grills a fish at the warung for kenyang', () => {
    const hungry = withPantry(at(onDock(12), COUNTER_SPOT), { nila: 2 });
    const low = {
      ...hungry,
      player: { ...hungry.player, needs: { ...hungry.player.needs, lapar: 30 } },
    };
    const { state, events } = eatFish(low, 'nila');
    expect(state.player.pantry.nila).toBe(1);
    expect(state.player.needs.lapar).toBe(30 + FISH.nila.lapar);
    expect(events[0]).toMatchObject({ key: 'toast.fishing.ate', vars: { fishId: 'nila' } });
  });

  it('refuses a fish he has not got, or eating out on the dock', () => {
    expect(eatFish(at(onDock(12), COUNTER_SPOT), 'lele').events[0]).toMatchObject({
      key: 'toast.fishing.none',
    });
    expect(eatFish(withPantry(onDock(12), { lele: 1 }), 'lele').events[0]).toMatchObject({
      key: 'toast.eat.notHere',
    });
  });

  it('prices his catch at the warung nasi', () => {
    const state = withPantry(onDock(8), { wader: 2, gurame: 1 });
    expect(pantryValue(state)).toBe(2 * FISH.wader.sellPrice + FISH.gurame.sellPrice);
    expect(pantryValue(onDock(8))).toBe(0);
  });

  it('sells everything into savings as side income', () => {
    const start = withPantry(at(onDock(12), FISH_BUYER_SPOT), { wader: 2, belut: 1 });
    const amount = 2 * FISH.wader.sellPrice + FISH.belut.sellPrice;
    const { state, events } = sellFish(start);
    expect(state.player.pantry).toEqual({});
    expect(state.wallet.savings).toBe(start.wallet.savings + amount);
    expect(state.stats.today.sideIncome).toBe(amount);
    expect(events).toEqual([
      { type: 'toast', key: 'toast.fishing.sold', tone: 'good', vars: { amount } },
    ]);
  });

  it('refuses to sell with nothing to sell, away from Teh Imas, or after she closes', () => {
    const buyer = at(onDock(12), FISH_BUYER_SPOT);
    expect(sellFish(buyer).events[0]).toMatchObject({ key: 'toast.fishing.none' });
    expect(sellFish(withPantry(onDock(12), { wader: 1 })).events[0]).toMatchObject({
      key: 'toast.fishing.sellFar',
    });
    const late = atTime(withPantry(buyer, { wader: 1 }), 22);
    expect(sellFish(late).events[0]).toMatchObject({ key: 'toast.meal.closed' });
  });
});
