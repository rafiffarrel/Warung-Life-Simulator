import { describe, expect, it } from 'vitest';
import { NEEDS, REPUTATION, STATS } from '../../../config/game';
import { createInitialState, emptyDayStats, type GameState } from '../../state';
import { atCounter, serving, withStock } from '../../__tests__/support/fixtures';
import { startCheckout } from '../checkout';
import { updateDelivery } from '../delivery';
import { placeOrder } from '../market';
import { addToday, recordItemSale } from '../stats';
import { initialCat } from '../cat';
import { writeDebt } from '../debt';
import { walletTotal } from '../../money';
import { SECONDS_PER_DAY, SECONDS_PER_HOUR, dayStartTime } from '../../time';
import { atTime } from '../../__tests__/support/run';
import { endDay, requestSleep, setSahur, shouldDozeOff, wakeTime } from '../dayEnd';

const fresh = createInitialState(123);

describe('requestSleep', () => {
  it('refuses before the evening with a friendly toast', () => {
    const state = atTime(fresh, 14);
    const result = requestSleep(state);
    expect(result.state).toBe(state);
    expect(result.events).toEqual([{ type: 'toast', key: 'toast.sleepTooEarly', tone: 'info' }]);
  });

  it('ends the day from 19:00 onwards', () => {
    const result = requestSleep(atTime(fresh, 19));
    expect(result.state.clock).toEqual({ day: 2, t: dayStartTime(2) });
    expect(result.events[0]).toMatchObject({ type: 'day/ended', day: 1, cause: 'sleep' });
  });

  it('also works after midnight', () => {
    const result = requestSleep(atTime(fresh, 24, 40));
    expect(result.state.clock).toEqual({ day: 2, t: dayStartTime(2) });
  });
});

describe('shouldDozeOff', () => {
  it('triggers at 01:00 after the day’s midnight', () => {
    expect(shouldDozeOff(atTime(fresh, 24, 59).clock)).toBe(false);
    expect(shouldDozeOff(atTime(fresh, 25).clock)).toBe(true);
  });
});

describe('endDay', () => {
  it('rolls a new weather plan and advances the rng', () => {
    const { state } = endDay(atTime(fresh, 22), 'sleep');
    expect(state.world.weather.plan).toHaveLength(4);
    expect(state.world.weather.current).toBe(state.world.weather.plan[0]);
    expect(state.rng).not.toBe(fresh.rng);
  });

  it('adds a warning toast when the player dozed off', () => {
    const { events } = endDay(atTime(fresh, 25), 'dozeOff');
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'day/ended', day: 1, cause: 'dozeOff' }),
    );
    expect(events).toContainEqual({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' });
  });

  it('reports a weather change only when the new morning differs', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const start = createInitialState(seed);
      const { state, events } = endDay(atTime(start, 22), 'sleep');
      const changed = events.some((e) => e.type === 'weather/changed');
      expect(changed).toBe(state.world.weather.current !== start.world.weather.current);
    }
  });
});

describe('closing up at day end', () => {
  const busy = (): GameState => {
    const stocked = withStock(atTime(fresh, 21), { roti: 4, garam: 3 });
    const withRoti = {
      ...stocked,
      shop: {
        ...stocked.shop,
        open: true,
        shelf: { ...stocked.shop.shelf, roti: [{ qty: 4, cost: 10_000, expiresDay: 2 }] },
      },
    };
    return startCheckout(
      serving(atCounter(withRoti, [{ itemId: 'garam', qty: 1, price: 3_000 }], { 5000: 1 })),
    );
  };

  it('sends customers home, closes the warung and frees Pak Darmo', () => {
    const { state } = endDay(busy(), 'sleep');
    expect(state.customers).toEqual([]);
    expect(state.checkout).toBeNull();
    expect(state.shop.open).toBe(false);
    expect(state.player.activity).toBe('free');
  });

  it('throws out spoiled stock and books it in the report', () => {
    const { state, events } = endDay(busy(), 'sleep');
    expect(state.shop.shelf.roti).toBeUndefined();
    expect(events).toContainEqual({
      type: 'toast',
      key: 'toast.spoiled',
      tone: 'warn',
      vars: { amount: 10_000 },
    });
    const ended = events.find((e) => e.type === 'day/ended');
    expect(ended?.type === 'day/ended' && ended.report).toMatchObject({
      day: 1,
      spoiled: 10_000,
      profit: -10_000,
    });
  });

  it('keeps the report, starts a clean sheet and remembers only recent days', () => {
    let state = createInitialState(8);
    for (let day = 1; day <= STATS.daysKept + 3; day += 1) {
      state = endDay(addToday(state, { revenue: day * 1_000 }), 'sleep').state;
    }
    expect(state.stats.days).toHaveLength(STATS.daysKept);
    expect(state.stats.days.at(-1)).toMatchObject({ day: STATS.daysKept + 3 });
    expect(state.stats.today).toEqual(emptyDayStats(state.reputation));
  });

  it('walks the supplier market when a new week starts', () => {
    let state = createInitialState(8);
    const start = state.market;
    for (let day = 1; day < 7; day += 1) state = endDay(state, 'sleep').state;
    expect(state.market).toBe(start);
    state = endDay(state, 'sleep').state;
    expect(state.clock.day).toBe(8);
    expect(state.market.week).toBe(1);
  });

  it('lets a courier on its way drop the boxes', () => {
    const ordered = placeOrder(atTime(fresh, 21), [{ itemId: 'garam', qty: 1 }], 'ojek').state;
    const due = { ...ordered, clock: { ...ordered.clock, t: ordered.clock.t + 1_800 } };
    const riding = updateDelivery(due, 0.1).state;
    expect(riding.courier).not.toBeNull();
    const { state, events } = endDay(riding, 'sleep');
    expect(state.courier).toBeNull();
    expect(state.boxes).toHaveLength(1);
    expect(events).toContainEqual({ type: 'delivery/arrived', orderId: ordered.orders[0]?.id });
  });
});

describe('how Pak Darmo wakes', () => {
  const worn = (state: GameState): GameState => ({
    ...state,
    player: { ...state.player, needs: { energi: 0, lapar: 50, haus: 10 } },
  });

  it('rests fully after a night in bed and less after dozing off or fainting', () => {
    for (const cause of ['sleep', 'dozeOff', 'faint'] as const) {
      const { needs } = endDay(worn(atTime(fresh, 22)), cause).state.player;
      expect(needs).toEqual({
        energi: NEEDS.wake[cause],
        lapar: 50 - NEEDS.overnight.lapar,
        haus: 0,
      });
    }
  });

  it('pays for the puskesmas after fainting and the village talks', () => {
    const start = { ...atTime(fresh, 15), reputation: 50 };
    const { state, events } = endDay(start, 'faint');
    const cost = Math.round((walletTotal(start.wallet) * NEEDS.faintCashShare) / 500) * 500;
    expect(walletTotal(state.wallet)).toBe(walletTotal(start.wallet) - cost);
    expect(state.reputation).toBe(50 + REPUTATION.faint);
    expect(events[0]).toEqual({
      type: 'toast',
      key: 'toast.fainted',
      tone: 'warn',
      vars: { amount: cost },
    });
    const ended = events.find((e) => e.type === 'day/ended');
    expect(ended?.type === 'day/ended' && ended.report.personal).toBe(cost);
    expect(ended?.type === 'day/ended' && ended.cause).toBe('faint');
  });

  it('starts the morning with a fresh cat, residents at home and no rest pending', () => {
    const busy: GameState = {
      ...recordItemSale(atTime(fresh, 22), 'garam', 2, 6_000, 4_000),
      cat: { ...fresh.cat, pettedDay: 1 },
      player: { ...fresh.player, activity: 'resting', restUntil: fresh.clock.t + 3_600 },
    };
    const { state } = endDay(busy, 'sleep');
    expect(state.cat).toEqual(initialCat());
    expect(state.stats.todayItems).toEqual({});
    expect(state.player).toMatchObject({ activity: 'free', restUntil: null });
    expect(Object.values(state.npcs).every((n) => !n.shopping)).toBe(true);
  });

  it('collects the promises that fall due that morning', () => {
    const owed = writeDebt(fresh, 'hajiRohman', [{ itemId: 'garam', qty: 1 }], 3_000);
    const dueTomorrow = { ...owed, debts: owed.debts.map((d) => ({ ...d, promisedDay: 2 })) };
    const { state, events } = endDay(atTime(dueTomorrow, 22), 'sleep');
    expect(state.debts).toEqual([]);
    expect(state.stats.today.debtCollected).toBe(3_000);
    expect(events.at(-1)).toMatchObject({ key: 'toast.debt.repaid', vars: { amount: 3_000 } });
  });
});

describe('day end during events (M6)', () => {
  /** Day 169 is the first day of the game Ramadan (Februari). */
  const RAMADAN_EVE = 168;
  const evening = (day: number): GameState =>
    atTime({ ...fresh, clock: { ...fresh.clock, day } }, 22);

  it('wakes him at 03:00 for sahur in Ramadan, only when he chose to', () => {
    const chosen = setSahur(evening(RAMADAN_EVE), true).state;
    expect(chosen.world.sahur).toBe(true);
    const woken = endDay(chosen, 'sleep').state;
    expect(woken.clock).toEqual({
      day: RAMADAN_EVE + 1,
      t: RAMADAN_EVE * SECONDS_PER_DAY + 3 * SECONDS_PER_HOUR,
    });
    expect(wakeTime(chosen, RAMADAN_EVE + 1)).toBe(woken.clock.t);
    expect(endDay(evening(RAMADAN_EVE), 'sleep').state.clock.t).toBe(dayStartTime(RAMADAN_EVE + 1));
    expect(wakeTime(chosen, 10)).toBe(dayStartTime(10));
    expect(setSahur(chosen, false).state.world.sahur).toBe(false);
  });

  it('lets the water pass overnight, ends the power cut and lets harga naik run out', () => {
    const start = withStock(evening(5), { beras_liter: 10 });
    const night: GameState = {
      ...start,
      player: {
        ...start.player,
        activity: 'away',
        away: { reason: { kind: 'event', id: 'pengajian' }, until: start.clock.t + 99 },
      },
      world: {
        ...start.world,
        flood: { deadline: start.clock.t + 3_600, lifted: true },
        events: [{ id: 'matiListrik', until: start.clock.t + 7_200 }],
      },
      market: { ...start.market, spikes: [{ category: 'sembako', mult: 1.2, untilDay: 6 }] },
    };
    const { state, events } = endDay(night, 'sleep');
    expect(state.world.flood).toBeNull();
    expect(state.world.events).toEqual([]);
    expect(state.market.spikes).toEqual([]);
    expect(state.player.activity).toBe('free');
    expect(state.player.away).toBeNull();
    expect(events).toContainEqual({ type: 'toast', key: 'toast.flood.safe', tone: 'good' });
  });

  it('keeps a harga naik that still has days to run', () => {
    const spikes = [{ category: 'sembako' as const, mult: 1.2, untilDay: 9 }];
    const start = { ...evening(5), market: { ...fresh.market, spikes } };
    expect(endDay(start, 'sleep').state.market.spikes).toEqual(spikes);
  });
});
