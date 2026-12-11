import { describe, expect, it } from 'vitest';
import { NEEDS } from '../../../config/game';
import { COUNTER_SPOT, HOME_SPAWN } from '../../../content/village';
import { emptyDenoms } from '../../money';
import type { GameState } from '../../state';
import { SECONDS_PER_HOUR } from '../../time';
import { atCounter, bareState, serving, withStock } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import {
  anyLow,
  buyMeal,
  canEatHere,
  decayRates,
  eatFromStock,
  fainted,
  isLow,
  mealOpen,
  restore,
  spareUnits,
  startRest,
  stopRest,
  updateNeeds,
} from '../needs';

const withNeeds = (state: GameState, needs: Partial<GameState['player']['needs']>): GameState => ({
  ...state,
  player: { ...state.player, needs: { ...state.player.needs, ...needs } },
});
const at = (state: GameState, pos: { x: number; z: number }): GameState => ({
  ...state,
  player: { ...state.player, pos },
});

describe('needs', () => {
  it('restore up to 100 and never below 0', () => {
    const s = restore(withNeeds(bareState(), { lapar: 90, haus: 5 }), { lapar: 30, haus: -20 });
    expect(s.player.needs).toMatchObject({ lapar: 100, haus: 0 });
  });

  it('wear down faster at the counter, and Energi faster on an empty stomach', () => {
    const base = bareState();
    expect(decayRates(base)).toEqual(NEEDS.decayPerHour);
    expect(decayRates(serving(base)).lapar).toBeCloseTo(
      NEEDS.decayPerHour.lapar * NEEDS.counterMult,
    );
    expect(decayRates(withNeeds(base, { haus: 0 })).energi).toBe(
      NEEDS.decayPerHour.energi * NEEDS.emptyMult,
    );
    const resting = { ...base, player: { ...base.player, activity: 'resting' as const } };
    expect(decayRates(resting).energi).toBe(-NEEDS.restPerHour);
  });

  it('warns once as each need drops below the low mark', () => {
    const near = withNeeds(bareState(), { lapar: NEEDS.low + 1 });
    const hour = updateNeeds(near, SECONDS_PER_HOUR);
    expect(hour.events).toContainEqual({ type: 'toast', key: 'toast.needs.lapar', tone: 'warn' });
    expect(isLow(hour.state.player.needs, 'lapar')).toBe(true);
    expect(anyLow(hour.state.player.needs)).toBe(true);
    expect(updateNeeds(hour.state, SECONDS_PER_HOUR).events).toEqual([]);
    expect(anyLow(bareState().player.needs)).toBe(false);
  });

  it('end a rest on the bale-bale when its time is up', () => {
    const started = startRest(bareState()).state;
    expect(started.player.activity).toBe('resting');
    const later = { ...started, clock: { ...started.clock, t: started.player.restUntil ?? 0 } };
    const { state, events } = updateNeeds(later, 60);
    expect(state.player).toMatchObject({ activity: 'free', restUntil: null });
    expect(events).toContainEqual({ type: 'toast', key: 'toast.rest.done', tone: 'good' });
  });

  it('let him rest only when free and get up any time', () => {
    const counter = serving(bareState());
    expect(startRest(counter).state).toBe(counter);
    const resting = startRest(bareState());
    expect(resting.events).toContainEqual({ type: 'toast', key: 'toast.rest.start', tone: 'info' });
    expect(stopRest(resting.state).state.player.activity).toBe('free');
    expect(stopRest(counter).state).toBe(counter);
  });

  it('faint at 0 Energi', () => {
    expect(fainted(withNeeds(bareState(), { energi: 0 }))).toBe(true);
    expect(fainted(bareState())).toBe(false);
  });
});

describe('eating from the shelf', () => {
  const stocked = withNeeds(
    withStock(bareState(), { mi_instan_goreng: 2, sabun_mandi: 1 }, 2_500),
    {
      lapar: 20,
    },
  );

  it('happens at the warung or at home only', () => {
    expect(canEatHere(at(stocked, COUNTER_SPOT))).toBe(true);
    expect(canEatHere(at(stocked, HOME_SPAWN))).toBe(true);
    expect(canEatHere(at(stocked, { x: 40, z: 0 }))).toBe(false);
    expect(eatFromStock(at(stocked, { x: 40, z: 0 }), 'mi_instan_goreng').events).toEqual([
      { type: 'toast', key: 'toast.eat.notHere', tone: 'info' },
    ]);
  });

  it('takes one unit, fills him up and books it as own use', () => {
    const { state, events } = eatFromStock(stocked, 'mi_instan_goreng');
    expect(spareUnits(state, 'mi_instan_goreng')).toBe(1);
    expect(state.player.needs.lapar).toBe(55);
    expect(state.stats.today.ownUse).toBe(2_500);
    expect(events).toEqual([
      { type: 'toast', key: 'toast.eat.done', tone: 'good', vars: { itemId: 'mi_instan_goreng' } },
    ]);
  });

  it('refuses what is not food and what is gone or already in a kresek', () => {
    expect(eatFromStock(stocked, 'sabun_mandi').events[0]).toMatchObject({
      key: 'toast.eat.notEdible',
    });
    expect(eatFromStock(stocked, 'kopi_sachet').events[0]).toMatchObject({ key: 'toast.eat.none' });
    const bagged = atCounter(stocked, [{ itemId: 'mi_instan_goreng', qty: 2, price: 3_500 }], {});
    const session: GameState = {
      ...serving(bagged),
      checkout: {
        customerId: 1,
        bag: { mi_instan_goreng: 2 },
        change: emptyDenoms(),
        elapsed: 0,
        askedExact: false,
        onCredit: false,
      },
    };
    expect(spareUnits(session, 'mi_instan_goreng')).toBe(0);
    expect(eatFromStock(session, 'mi_instan_goreng').events[0]).toMatchObject({
      key: 'toast.eat.none',
    });
  });
});

describe('a plate of nasi next door', () => {
  it('is served in the daytime only', () => {
    expect(mealOpen(atTime(bareState(), 5))).toBe(false);
    expect(mealOpen(atTime(bareState(), 12))).toBe(true);
    expect(buyMeal(atTime(bareState(), 22)).events[0]).toMatchObject({ key: 'toast.meal.closed' });
  });

  it('costs Rp 12.000 of his own money and fills him up', () => {
    const noon = withNeeds(atTime(bareState(), 12), { lapar: 10, haus: 10 });
    const { state, events } = buyMeal(noon);
    expect(state.player.needs).toMatchObject({
      lapar: 10 + NEEDS.meal.lapar,
      haus: 10 + NEEDS.meal.haus,
    });
    expect(state.stats.today.personal).toBe(NEEDS.meal.price);
    expect(state.wallet.savings).toBe(noon.wallet.savings - NEEDS.meal.price);
    expect(events[0]).toMatchObject({
      key: 'toast.meal.bought',
      vars: { amount: NEEDS.meal.price },
    });
  });

  it('needs money', () => {
    const broke = {
      ...atTime(bareState(), 12),
      wallet: { savings: 0, drawer: emptyDenoms(), exchangeUsedDay: null },
    };
    expect(buyMeal(broke).events[0]).toMatchObject({ key: 'toast.meal.broke' });
  });
});
