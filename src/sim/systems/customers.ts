import { CUSTOMERS, DEMAND, REPUTATION, SHOP } from '../../config/game';
import { ITEMS, type ItemDef, type ItemId, type TimeCurve } from '../../content/items';
import { CUSTOMER_ORIGINS, QUEUE_SPOTS } from '../../content/village';
import { toast, type RejectReason, type SimEvent, type SimResult } from '../events';
import { tenderFor, type TenderStyle } from '../money';
import { poisson, withRng, type Rng } from '../rng';
import { NAV_GRID } from '../spatial/navGrid';
import { findPath } from '../spatial/pathfinding';
import type {
  Customer,
  CustomerOutcome,
  GameState,
  OrderLine,
  SaleLine,
  Shelf,
  Vec2,
} from '../state';
import { SECONDS_PER_HOUR, secondsIntoDay } from '../time';
import { moveToward } from './delivery';
import { unitsOf } from './inventory';
import { stockableItems } from './market';
import { priceBand, purchaseChance } from './pricing';
import { addToday, changeReputation, logCustomer } from './stats';

// ---------------------------------------------------------------------------
// Paths: the grid never changes, so routes between fixed spots are memoized.

const pathCache = new Map<string, readonly Vec2[]>();

function cachedPath(key: string, from: Vec2, to: Vec2): readonly Vec2[] {
  const hit = pathCache.get(key);
  if (hit) return hit;
  const path = findPath(NAV_GRID, from, to) ?? [from, to];
  pathCache.set(key, path);
  return path;
}

const originAt = (index: number): Vec2 =>
  CUSTOMER_ORIGINS[index] ?? CUSTOMER_ORIGINS[0] ?? QUEUE_SPOTS[0] ?? { x: 0, z: 0 };
const spotAt = (slot: number): Vec2 =>
  QUEUE_SPOTS[Math.max(0, Math.min(slot, QUEUE_SPOTS.length - 1))] ?? { x: 0, z: 0 };

/** Route from a customer origin to a queue place. */
export function pathToQueue(origin: number, slot: number): readonly Vec2[] {
  return cachedPath(`in:${origin}:${slot}`, originAt(origin), spotAt(slot));
}

/** Route from a queue place back to where the customer came from. */
export function pathHome(slot: number, origin: number): readonly Vec2[] {
  return cachedPath(`out:${slot}:${origin}`, spotAt(slot), originAt(origin));
}

/** Heading for movement along (dx, dz); 0 faces south like the player. */
export const headingOf = (dx: number, dz: number): number => Math.atan2(dx, dz);

/** Walks `dist` metres along `path` starting at waypoint `idx`. */
export function followPath(
  pos: Vec2,
  path: readonly Vec2[],
  idx: number,
  dist: number,
): { pos: Vec2; idx: number; done: boolean } {
  let p = pos;
  let i = idx;
  let left = dist;
  while (i < path.length) {
    const target = path[i];
    if (!target) break;
    const step = moveToward(p, target, left);
    left -= Math.hypot(step.pos.x - p.x, step.pos.z - p.z);
    p = step.pos;
    if (!step.arrived) break;
    i += 1;
  }
  return { pos: p, idx: i, done: i >= path.length };
}

// ---------------------------------------------------------------------------
// Arrivals

export function hourOf(state: GameState): number {
  return Math.floor(secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;
}

/** Expected arrivals per game hour right now (D-09, plan §5). */
export function arrivalRate(state: GameState): number {
  const base = CUSTOMERS.ratePerHour[hourOf(state)] ?? 0;
  const rep = CUSTOMERS.repBase + (CUSTOMERS.repSpan * state.reputation) / 100;
  return base * rep * CUSTOMERS.weatherMult[state.world.weather.current];
}

export function curveFactor(curve: TimeCurve, hour: number): number {
  const segment = hour < DEMAND.middayHour ? 0 : hour < DEMAND.eveningHour ? 1 : 2;
  return DEMAND.curves[curve][segment] ?? 1;
}

const weightsOf = (weights: readonly number[]): [number, number][] =>
  weights.map((w, i): [number, number] => [i + 1, w]);

/** What a customer comes in for: 1–3 different items, weighted by demand and time of day. */
export function sampleWants(rng: Rng, hour: number, items: readonly ItemDef[]): OrderLine[] {
  const lineCount = rng.weighted(weightsOf(CUSTOMERS.lineCountWeights));
  const pool = [...items];
  const wants: OrderLine[] = [];
  for (let n = 0; n < lineCount && pool.length > 0; n += 1) {
    const item = rng.weighted(
      pool.map((i) => [i, i.demandWeight * curveFactor(i.curve, hour)] as const),
    );
    pool.splice(pool.indexOf(item), 1);
    wants.push({ itemId: item.id, qty: rng.weighted(weightsOf(CUSTOMERS.qtyWeights)) });
  }
  return wants;
}

export function patienceFor(reputation: number): number {
  return Math.max(20, CUSTOMERS.patienceSec + CUSTOMERS.patiencePerRep * (reputation - 50));
}

/** Customers still taking up a place in the queue. */
export const inQueue = (c: Customer): boolean => c.phase !== 'leaving';

function createCustomer(rng: Rng, state: GameState, id: number, slot: number): Customer {
  const origin = Math.floor(rng.next() * CUSTOMER_ORIGINS.length);
  const look = Math.floor(rng.next() * 0x7fffffff);
  const wants = sampleWants(rng, hourOf(state), stockableItems());
  const path = pathToQueue(origin, slot);
  const start = path[0] ?? originAt(origin);
  const patienceMax = patienceFor(state.reputation);
  return {
    id,
    look,
    origin,
    phase: 'walkingIn',
    pos: start,
    facing: 0,
    path,
    pathIdx: 1,
    slot,
    wants,
    order: null,
    tender: null,
    patience: patienceMax,
    patienceMax,
  };
}

/** Rolls new arrivals for this tick while the warung is open and the queue has room. */
export function spawnCustomers(state: GameState, gameDtSec: number): SimResult {
  if (!state.shop.open) return { state, events: [] };
  const expected = (arrivalRate(state) * gameDtSec) / SECONDS_PER_HOUR;
  const { value, rng } = withRng(state.rng, (r) => {
    const count = poisson(r, expected);
    const created: Customer[] = [];
    let queued = state.customers.filter(inQueue).length;
    let nextId = state.nextId;
    for (let n = 0; n < count && queued < SHOP.queueSlots; n += 1) {
      created.push(createCustomer(r, state, nextId, queued));
      nextId += 1;
      queued += 1;
    }
    return { created, nextId };
  });
  if (value.created.length === 0) return { state: { ...state, rng }, events: [] };
  return {
    state: {
      ...state,
      rng,
      nextId: value.nextId,
      customers: [...state.customers, ...value.created],
    },
    events: [],
  };
}

// ---------------------------------------------------------------------------
// Leaving

const OUTCOME_REP: Readonly<Record<RejectReason, number>> = {
  price: REPUTATION.priceReject,
  stockout: REPUTATION.leftEmpty,
  patience: REPUTATION.leftImpatient,
};

const OUTCOME_COUNTER = {
  price: 'rejectedPrice',
  stockout: 'rejectedStockout',
  patience: 'rejectedPatience',
} as const;

/**
 * Sends a customer home: frees their queue place, closes their checkout and
 * writes the log. Rejections also cost reputation and count in today's stats.
 */
export function sendHome(
  state: GameState,
  customerId: number,
  outcome: CustomerOutcome,
  detail: { amount?: number; stars?: number; repDelta?: number } = {},
): SimResult {
  const { amount = 0, stars = null } = detail;
  const leaver = state.customers.find((c) => c.id === customerId);
  if (!leaver || leaver.phase === 'leaving') return { state, events: [] };
  const route = pathHome(leaver.slot, leaver.origin);
  const customers = state.customers.map((c): Customer => {
    if (c.id === customerId) {
      return { ...c, phase: 'leaving', path: [c.pos, ...route.slice(1)], pathIdx: 1, slot: -1 };
    }
    return inQueue(c) && c.slot > leaver.slot ? { ...c, slot: c.slot - 1 } : c;
  });
  let next: GameState = {
    ...state,
    customers,
    checkout: state.checkout?.customerId === customerId ? null : state.checkout,
  };
  next = logCustomer(next, {
    customerId,
    day: state.clock.day,
    at: state.clock.t,
    outcome,
    amount,
    stars,
    lines: leaver.order ?? leaver.wants,
  });
  if (outcome === 'served') return { state: next, events: [] };
  next = changeReputation(next, detail.repDelta ?? OUTCOME_REP[outcome]);
  next = addToday(next, { [OUTCOME_COUNTER[outcome]]: 1 });
  const events: SimEvent[] = [
    { type: 'customer/rejected', customerId, reason: outcome },
    toast(`toast.left.${outcome}`, 'warn'),
  ];
  return { state: next, events };
}

// ---------------------------------------------------------------------------
// At the counter (D-10)

export interface ResolvedOrder {
  readonly order: SaleLine[];
  readonly priceRejected: number;
  /** Price refusals where the price was above the Wajar band; only these cost reputation. */
  readonly overpriced: number;
  readonly stockouts: number;
}

/**
 * Fixes what a customer will actually buy: sold-out lines may switch to
 * another item of the same category, short lines shrink to what's left, and
 * each line passes a price check.
 */
export function resolveOrder(
  rng: Rng,
  wants: readonly OrderLine[],
  shelf: Shelf,
  prices: Readonly<Record<ItemId, number>>,
  reputation: number,
): ResolvedOrder {
  const reserved = new Map<ItemId, number>();
  const chosen = new Set<ItemId>(wants.map((w) => w.itemId));
  const left = (id: ItemId): number => unitsOf(shelf, id) - (reserved.get(id) ?? 0);
  const order: SaleLine[] = [];
  let priceRejected = 0;
  let overpriced = 0;
  let stockouts = 0;

  for (const want of wants) {
    let itemId = want.itemId;
    if (left(itemId) <= 0 && rng.chance(CUSTOMERS.substituteChance)) {
      const category = ITEMS[itemId].category;
      const options = stockableItems().filter(
        (i) => i.category === category && !chosen.has(i.id) && left(i.id) > 0,
      );
      if (options.length > 0) {
        itemId = rng.weighted(options.map((i) => [i.id, i.demandWeight] as const));
        chosen.add(itemId);
      }
    }
    const available = left(itemId);
    if (available <= 0) {
      stockouts += 1;
      continue;
    }
    const price = prices[itemId];
    const ref = ITEMS[itemId].refPrice;
    if (!rng.chance(purchaseChance(price, ref, reputation))) {
      priceRejected += 1;
      if (priceBand(price, ref) === 'mahal' || priceBand(price, ref) === 'kemahalan')
        overpriced += 1;
      continue;
    }
    const qty = Math.min(want.qty, available);
    reserved.set(itemId, (reserved.get(itemId) ?? 0) + qty);
    order.push({ itemId, qty, price });
  }
  return { order, priceRejected, overpriced, stockouts };
}

export const orderTotal = (order: readonly SaleLine[]): number =>
  order.reduce((sum, l) => sum + l.qty * l.price, 0);

const TENDER_STYLES: readonly TenderStyle[] = ['exact', 'smallest', 'nextUp', 'big'];

/** The front customer reaches the counter: their order and cash are fixed now. */
function arriveAtCounter(state: GameState, customer: Customer): SimResult {
  const { value, rng } = withRng(state.rng, (r) => {
    const resolved = resolveOrder(
      r,
      customer.wants,
      state.shop.shelf,
      state.shop.prices,
      state.reputation,
    );
    const style = r.weighted(TENDER_STYLES.map((s) => [s, CUSTOMERS.tenderOdds[s]] as const));
    return { resolved, style };
  });
  const { order, priceRejected, overpriced } = value.resolved;
  const withRngState: GameState = { ...state, rng };
  const priceRep = overpriced > 0 ? REPUTATION.priceReject : 0;

  if (order.length === 0) {
    return priceRejected > 0
      ? sendHome(withRngState, customer.id, 'price', { repDelta: priceRep })
      : sendHome(withRngState, customer.id, 'stockout');
  }

  const events: SimEvent[] = [{ type: 'customer/atCounter', customerId: customer.id }];
  let next: GameState = {
    ...withRngState,
    customers: state.customers.map((c) =>
      c.id === customer.id
        ? {
            ...c,
            phase: 'atCounter',
            facing: 0,
            order,
            tender: tenderFor(orderTotal(order), value.style),
          }
        : c,
    ),
  };
  if (priceRejected > 0) {
    next = changeReputation(next, priceRep);
    next = addToday(next, { rejectedPrice: 1 });
    events.push(toast('toast.priceGrumble', 'warn'));
  }
  if (state.player.activity !== 'counter') events.push(toast('toast.customerWaiting', 'info'));
  return { state: next, events };
}

// ---------------------------------------------------------------------------
// Per tick

function walk(c: Customer, dist: number): Customer {
  switch (c.phase) {
    case 'walkingIn':
    case 'leaving': {
      const step = followPath(c.pos, c.path, c.pathIdx, dist);
      const moved = step.pos !== c.pos;
      const facing = moved ? headingOf(step.pos.x - c.pos.x, step.pos.z - c.pos.z) : c.facing;
      if (c.phase === 'walkingIn' && step.done) {
        return { ...c, pos: step.pos, facing, pathIdx: step.idx, phase: 'queueing' };
      }
      return { ...c, pos: step.pos, facing, pathIdx: step.idx };
    }
    case 'queueing': {
      const spot = spotAt(c.slot);
      const step = moveToward(c.pos, spot, dist);
      if (step.pos === c.pos) return c;
      const facing = step.arrived ? 0 : headingOf(spot.x - c.pos.x, spot.z - c.pos.z);
      return { ...c, pos: step.pos, facing };
    }
    case 'atCounter':
      return c;
  }
}

const atFront = (c: Customer): boolean => {
  const spot = spotAt(0);
  return c.phase === 'queueing' && c.slot === 0 && c.pos.x === spot.x && c.pos.z === spot.z;
};

/** Walks everyone, drains patience, removes those who got home and serves up the next order. */
export function updateCustomers(state: GameState, realDt: number): SimResult {
  if (state.customers.length === 0) return { state, events: [] };
  const dist = CUSTOMERS.walkSpeed * realDt;
  const drain = state.player.activity === 'counter' ? 1 : CUSTOMERS.unattendedDrain;

  const moved = state.customers
    .map((c) => walk(c, dist))
    .map((c) =>
      c.phase === 'queueing' || c.phase === 'atCounter'
        ? { ...c, patience: c.patience - realDt * drain }
        : c,
    )
    .filter((c) => !(c.phase === 'leaving' && c.pathIdx >= c.path.length));

  let result: SimResult = { state: { ...state, customers: moved }, events: [] };
  const events: SimEvent[] = [];
  for (const c of moved) {
    if (inQueue(c) && c.phase !== 'walkingIn' && c.patience <= 0) {
      result = sendHome(result.state, c.id, 'patience');
      events.push(...result.events);
    }
  }
  const front = result.state.customers.find(atFront);
  if (front) {
    result = arriveAtCounter(result.state, front);
    events.push(...result.events);
  }
  return { state: result.state, events };
}
