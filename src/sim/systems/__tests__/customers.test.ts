import { describe, expect, it } from 'vitest';
import { CUSTOMERS, REPUTATION, SHOP } from '../../../config/game';
import { CUSTOMER_ORIGINS, QUEUE_SPOTS } from '../../../content/village';
import { createRng, poisson } from '../../rng';
import { NAV_GRID } from '../../spatial/navGrid';
import { lineOfSight } from '../../spatial/pathfinding';
import type { GameState } from '../../state';
import {
  atCounter,
  bareState,
  customer,
  serving,
  withStock,
} from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import {
  arrivalRate,
  curveFactor,
  followPath,
  hourOf,
  orderTotal,
  pathHome,
  pathToQueue,
  patienceFor,
  resolveOrder,
  sampleWants,
  sendHome,
  spawnCustomers,
  updateCustomers,
} from '../customers';
import { stockableItems } from '../market';

const open = (state: GameState): GameState => ({ ...state, shop: { ...state.shop, open: true } });

describe('routes', () => {
  it('reach every queue place from every origin and back', () => {
    for (let origin = 0; origin < CUSTOMER_ORIGINS.length; origin += 1) {
      for (let slot = 0; slot < QUEUE_SPOTS.length; slot += 1) {
        const there = pathToQueue(origin, slot);
        const back = pathHome(slot, origin);
        expect(there[0]).toEqual(CUSTOMER_ORIGINS[origin]);
        expect(there[there.length - 1]).toEqual(QUEUE_SPOTS[slot]);
        expect(back[back.length - 1]).toEqual(CUSTOMER_ORIGINS[origin]);
        expect(there.length).toBeGreaterThan(1);
      }
    }
  });

  it('are memoized', () => {
    expect(pathToQueue(2, 1)).toBe(pathToQueue(2, 1));
  });

  it('keep queue places in sight of each other', () => {
    for (let slot = 1; slot < QUEUE_SPOTS.length; slot += 1) {
      const [a, b] = [QUEUE_SPOTS[slot - 1], QUEUE_SPOTS[slot]];
      if (a && b) expect(lineOfSight(NAV_GRID, a, b)).toBe(true);
    }
  });

  it('are walked waypoint by waypoint', () => {
    const path = [
      { x: 0, z: 0 },
      { x: 2, z: 0 },
      { x: 2, z: 2 },
    ];
    expect(followPath({ x: 0, z: 0 }, path, 1, 3)).toEqual({
      pos: { x: 2, z: 1 },
      idx: 2,
      done: false,
    });
    expect(followPath({ x: 0, z: 0 }, path, 1, 9)).toEqual({
      pos: { x: 2, z: 2 },
      idx: 3,
      done: true,
    });
  });
});

describe('arrivals', () => {
  it('scale with the hour, reputation and weather', () => {
    const morning = atTime(bareState(), 7);
    expect(hourOf(morning)).toBe(7);
    const base = CUSTOMERS.ratePerHour[7] ?? 0;
    const rep = CUSTOMERS.repBase + (CUSTOMERS.repSpan * morning.reputation) / 100;
    expect(arrivalRate(morning)).toBeCloseTo(base * rep, 10);
    const rainy = {
      ...morning,
      world: { weather: { ...morning.world.weather, current: 'hujanDeras' as const } },
    };
    expect(arrivalRate(rainy)).toBeCloseTo(base * rep * CUSTOMERS.weatherMult.hujanDeras, 10);
    expect(arrivalRate({ ...morning, reputation: 100 })).toBeGreaterThan(arrivalRate(morning));
  });

  it('draws Poisson counts with the right mean', () => {
    const rng = createRng(123);
    const samples = 20_000;
    let total = 0;
    for (let i = 0; i < samples; i += 1) total += poisson(rng, 0.7);
    expect(total / samples).toBeCloseTo(0.7, 1);
    expect(poisson(rng, 0)).toBe(0);
  });

  it('only come while the warung is open', () => {
    const closed = atTime(bareState(5), 7);
    expect(spawnCustomers(closed, 3_600).state).toBe(closed);
  });

  it('fill the queue but never beyond its places', () => {
    const { state } = spawnCustomers(open(atTime(bareState(5), 7)), 360_000);
    expect(state.customers).toHaveLength(SHOP.queueSlots);
    expect(state.customers.map((c) => c.slot)).toEqual([0, 1, 2, 3]);
    expect(state.nextId).toBe(1 + SHOP.queueSlots);
    for (const c of state.customers) {
      expect(c.phase).toBe('walkingIn');
      expect(c.wants.length).toBeGreaterThan(0);
      expect(c.patience).toBe(patienceFor(state.reputation));
    }
  });

  it('want 1–3 different stockable items, more of what suits the hour', () => {
    const rng = createRng(9);
    const items = stockableItems();
    for (let i = 0; i < 200; i += 1) {
      const wants = sampleWants(rng, 7, items);
      expect(wants.length).toBeGreaterThanOrEqual(1);
      expect(wants.length).toBeLessThanOrEqual(3);
      expect(new Set(wants.map((w) => w.itemId)).size).toBe(wants.length);
      for (const w of wants) expect(w.qty).toBeGreaterThanOrEqual(1);
    }
    expect(curveFactor('morning', 7)).toBeGreaterThan(curveFactor('morning', 18));
    expect(curveFactor('evening', 18)).toBeGreaterThan(curveFactor('evening', 7));
    expect(curveFactor('noon', 12)).toBeGreaterThan(1);
  });

  it('get more patient with reputation', () => {
    expect(patienceFor(80)).toBeGreaterThan(patienceFor(50));
    expect(patienceFor(0)).toBeGreaterThanOrEqual(20);
  });
});

describe('resolveOrder (D-10)', () => {
  const prices = bareState().shop.prices;

  it('keeps lines that are in stock and fairly priced', () => {
    const shelf = withStock(bareState(), { kopi_sachet: 10, gula_pasir: 1 }).shop.shelf;
    const rng = createRng(1);
    let accepted = 0;
    for (let i = 0; i < 100; i += 1) {
      const r = resolveOrder(rng, [{ itemId: 'gula_pasir', qty: 3 }], shelf, prices, 100);
      if (r.order.length === 1) {
        accepted += 1;
        expect(r.order[0]).toEqual({ itemId: 'gula_pasir', qty: 1, price: prices.gula_pasir });
      }
    }
    expect(accepted).toBeGreaterThan(90);
  });

  it('drops or substitutes sold-out lines', () => {
    const shelf = withStock(bareState(), { mi_instan_kuah: 5 }).shop.shelf;
    const rng = createRng(4);
    let substituted = 0;
    let dropped = 0;
    let refused = 0;
    for (let i = 0; i < 400; i += 1) {
      const r = resolveOrder(rng, [{ itemId: 'mi_instan_goreng', qty: 1 }], shelf, prices, 100);
      if (r.order[0]?.itemId === 'mi_instan_kuah') substituted += 1;
      dropped += r.stockouts;
      refused += r.priceRejected;
    }
    expect((substituted + refused) / 400).toBeGreaterThan(CUSTOMERS.substituteChance - 0.08);
    expect((substituted + refused) / 400).toBeLessThan(CUSTOMERS.substituteChance + 0.08);
    expect(substituted + dropped + refused).toBe(400);
  });

  it('turns down overpriced lines and says which were overpriced', () => {
    const shelf = withStock(bareState(), { garam: 10 }).shop.shelf;
    const dear = { ...prices, garam: prices.garam * 3 };
    const r = resolveOrder(createRng(2), [{ itemId: 'garam', qty: 1 }], shelf, dear, 50);
    expect(r).toMatchObject({ order: [], priceRejected: 1, overpriced: 1 });
  });

  it('totals an order', () => {
    expect(
      orderTotal([
        { itemId: 'garam', qty: 2, price: 3_000 },
        { itemId: 'lilin', qty: 1, price: 2_000 },
      ]),
    ).toBe(8_000);
  });
});

describe('the queue', () => {
  const arriving = (state: GameState): GameState => ({
    ...state,
    customers: [
      customer(1, {
        phase: 'walkingIn',
        pos: { x: -32, z: 2 },
        path: [{ x: -32, z: 2 }, QUEUE_SPOTS[0] ?? { x: 0, z: 0 }],
        wants: [{ itemId: 'kopi_sachet', qty: 2 }],
      }),
    ],
  });

  it('walks a customer to the counter and fixes their order there', () => {
    let state = arriving(withStock(open(atTime(bareState(8), 8)), { kopi_sachet: 20 }));
    const events = [];
    for (let i = 0; i < 40 && state.customers[0]?.phase !== 'atCounter'; i += 1) {
      const r = updateCustomers(state, 0.1);
      state = r.state;
      events.push(...r.events);
    }
    const c = state.customers[0];
    expect(c?.phase).toBe('atCounter');
    expect(c?.order).toEqual([
      { itemId: 'kopi_sachet', qty: 2, price: state.shop.prices.kopi_sachet },
    ]);
    expect(c?.tender).not.toBeNull();
    expect(events).toContainEqual({ type: 'customer/atCounter', customerId: 1 });
    expect(events).toContainEqual({ type: 'toast', key: 'toast.customerWaiting', tone: 'info' });
  });

  it('sends a customer home empty-handed when nothing they want is left', () => {
    let state = arriving(open(atTime(bareState(8), 8)));
    let reason;
    for (let i = 0; i < 40 && state.customers[0]?.phase !== 'leaving'; i += 1) {
      const r = updateCustomers(state, 0.1);
      state = r.state;
      reason ??= r.events.find((e) => e.type === 'customer/rejected');
    }
    expect(reason).toEqual({ type: 'customer/rejected', customerId: 1, reason: 'stockout' });
    expect(state.reputation).toBe(bareState().reputation + REPUTATION.leftEmpty);
    expect(state.stats.today.rejectedStockout).toBe(1);
    expect(state.stats.customerLog.at(-1)).toMatchObject({ customerId: 1, outcome: 'stockout' });
  });

  it('drains patience at half speed when nobody minds the counter (D-30)', () => {
    const waiting = atCounter(bareState(), [{ itemId: 'garam', qty: 1, price: 3_000 }], {
      5000: 1,
    });
    const alone = updateCustomers(waiting, 1).state.customers[0];
    const minded = updateCustomers(serving(waiting), 1).state.customers[0];
    expect(alone?.patience).toBe(60 - CUSTOMERS.unattendedDrain);
    expect(minded?.patience).toBe(59);
  });

  it('lets an impatient customer leave and moves the queue up', () => {
    const base = atCounter(
      bareState(),
      [{ itemId: 'garam', qty: 1, price: 3_000 }],
      { 5000: 1 },
      {
        patience: 0.05,
      },
    );
    const behind = customer(base.nextId, { slot: 1, pos: QUEUE_SPOTS[1] ?? { x: 0, z: 0 } });
    const state = { ...serving(base), customers: [...base.customers, behind] };
    const { state: after, events } = updateCustomers(state, 0.1);
    expect(after.customers[0]?.phase).toBe('leaving');
    expect(after.customers[1]?.slot).toBe(0);
    expect(after.reputation).toBe(state.reputation + REPUTATION.leftImpatient);
    expect(events).toContainEqual({ type: 'customer/rejected', customerId: 1, reason: 'patience' });
  });

  it('removes customers once they are home', () => {
    const home = CUSTOMER_ORIGINS[0] ?? { x: 0, z: 0 };
    const leaving = customer(1, {
      phase: 'leaving',
      slot: -1,
      pos: home,
      path: [home],
      pathIdx: 1,
    });
    const state = { ...bareState(), customers: [leaving] };
    expect(updateCustomers(state, 0.1).state.customers).toEqual([]);
  });

  it('ignores sending home someone who already left', () => {
    const state = { ...bareState(), customers: [customer(1, { phase: 'leaving', slot: -1 })] };
    expect(sendHome(state, 1, 'patience').state).toBe(state);
    expect(sendHome(state, 42, 'patience').state).toBe(state);
  });
});
