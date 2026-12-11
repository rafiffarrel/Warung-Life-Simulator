import {
  CUSTOMERS,
  DEMAND,
  DIGITAL,
  GROUP_ORDER,
  QRIS,
  REPUTATION,
  SHOP,
  SOCIAL,
} from '../../config/game';
import {
  ITEMS,
  type Category,
  type ItemDef,
  type ItemId,
  type TimeCurve,
} from '../../content/items';
import { NPC_IDS, NPCS, type NpcDef, type NpcId } from '../../content/npcs';
import { CUSTOMER_ORIGINS, QUEUE_SPOTS } from '../../content/village';
import { toast, type RejectReason, type SimEvent, type SimResult } from '../events';
import { tenderFor, type TenderStyle } from '../money';
import { poisson, withRng, type Rng } from '../rng';
import type {
  Customer,
  CustomerOutcome,
  DigitalWant,
  GameState,
  MarketState,
  NpcState,
  OrderLine,
  SaleLine,
  Shelf,
  Vec2,
} from '../state';
import { SECONDS_PER_HOUR, secondsIntoDay } from '../time';
import { fairPrice, sellableItems, stockableItems } from './market';
import { computeModifiers } from './modifiers';
import { cachedRoute, headingOf, moveToward, walkAlong } from './movement';
import { isWalking } from './npcSchedule';
import { unitsOf } from './inventory';
import { priceBand, purchaseChance } from './pricing';
import { changeAffinity } from './social';
import { addToday, changeReputation, logCustomer, type DayCounter } from './stats';

// ---------------------------------------------------------------------------
// Paths

/** Where a customer walks in from and back to, with a stable name for the route cache. */
export interface Home {
  readonly key: string;
  readonly pos: Vec2;
}

const originAt = (index: number): Vec2 =>
  CUSTOMER_ORIGINS[index] ?? CUSTOMER_ORIGINS[0] ?? QUEUE_SPOTS[0] ?? { x: 0, z: 0 };
const spotAt = (slot: number): Vec2 =>
  QUEUE_SPOTS[Math.max(0, Math.min(slot, QUEUE_SPOTS.length - 1))] ?? { x: 0, z: 0 };

/** A generic villager's home: one of the customer origins. */
export const originHome = (index: number): Home => ({ key: `o${index}`, pos: originAt(index) });

/** A resident shopping from wherever their schedule has them standing. */
export const residentHome = (npcId: NpcId, npc: NpcState): Home => ({
  key: `${npcId}@${npc.at}`,
  pos: npc.pos,
});

/** Route from a customer's home to a queue place. */
export function pathToQueue(home: Home, slot: number): readonly Vec2[] {
  return cachedRoute(`in:${home.key}:${slot}`, home.pos, spotAt(slot));
}

/** Route from a queue place back home. */
export function pathHome(slot: number, home: Home): readonly Vec2[] {
  return cachedRoute(`out:${slot}:${home.key}`, spotAt(slot), home.pos);
}

// ---------------------------------------------------------------------------
// Arrivals

export function hourOf(state: GameState): number {
  return Math.floor(secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;
}

/** Expected arrivals per game hour right now (D-09, plan §5), with upgrade bonuses. */
export function arrivalRate(state: GameState): number {
  const hour = hourOf(state);
  const base = CUSTOMERS.ratePerHour[hour] ?? 0;
  const rep = CUSTOMERS.repBase + (CUSTOMERS.repSpan * state.reputation) / 100;
  const mods = computeModifiers(state);
  const [from, to] = CUSTOMERS.eveningHours;
  const evening = hour >= from && hour < to ? mods.eveningArrivalMult : 1;
  const size = 1 + CUSTOMERS.levelArrival * (state.progression.level - 1);
  return (
    base *
    rep *
    size *
    CUSTOMERS.weatherMult[state.world.weather.current] *
    mods.arrivalMult *
    evening
  );
}

/** Queue places in front of the counter, the waiting bench included. */
export const queueSlots = (state: GameState): number =>
  SHOP.queueSlots + computeModifiers(state).queueSlots;

export function curveFactor(curve: TimeCurve, hour: number): number {
  const segment = hour < DEMAND.middayHour ? 0 : hour < DEMAND.eveningHour ? 1 : 2;
  return DEMAND.curves[curve][segment] ?? 1;
}

const weightsOf = (weights: readonly number[]): [number, number][] =>
  weights.map((w, i): [number, number] => [i + 1, w]);

type CategoryDemand = Readonly<Partial<Record<Category, number>>>;

/** Event boosts on top of the category demand: single goods, and a chance of one more line. */
export interface WantBoost {
  readonly itemDemand?: Readonly<Partial<Record<ItemId, number>>>;
  readonly extraLine?: number;
}

/**
 * What a customer comes in for: 1–3 different items, weighted by demand,
 * time of day and the upgrades and events that make goods more popular.
 */
export function sampleWants(
  rng: Rng,
  hour: number,
  items: readonly ItemDef[],
  demand: CategoryDemand = {},
  level = 1,
  boost: WantBoost = {},
): OrderLine[] {
  const extraChance = CUSTOMERS.levelExtraLine * (level - 1) + (boost.extraLine ?? 0);
  const extra = extraChance > 0 && rng.chance(extraChance) ? 1 : 0;
  const lineCount = rng.weighted(weightsOf(CUSTOMERS.lineCountWeights)) + extra;
  const pool = [...items];
  const wants: OrderLine[] = [];
  const itemBoost = boost.itemDemand ?? {};
  for (let n = 0; n < lineCount && pool.length > 0; n += 1) {
    const item = rng.weighted(
      pool.map(
        (i) =>
          [
            i,
            i.demandWeight *
              curveFactor(i.curve, hour) *
              (demand[i.category] ?? 1) *
              (itemBoost[i.id] ?? 1),
          ] as const,
      ),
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

/** What a resident comes in for: their usual items, weighted by how much they like each. */
export function sampleResidentWants(
  rng: Rng,
  def: NpcDef,
  hour: number,
  items: readonly ItemDef[],
  demand: CategoryDemand = {},
): OrderLine[] {
  const stockable = new Set(items.map((i) => i.id));
  const pool = def.prefs.filter((p) => stockable.has(p.itemId));
  if (pool.length === 0) return sampleWants(rng, hour, items, demand);
  const lineCount = rng.weighted(weightsOf(CUSTOMERS.lineCountWeights));
  const wants: OrderLine[] = [];
  for (let n = 0; n < lineCount && pool.length > 0; n += 1) {
    const pref = rng.weighted(pool.map((p) => [p, p.weight] as const));
    pool.splice(pool.indexOf(pref), 1);
    wants.push({ itemId: pref.itemId, qty: rng.weighted(weightsOf(CUSTOMERS.qtyWeights)) });
  }
  return wants;
}

/** A resident free to drop by: outside, not busy or on the way somewhere, and not yet today. */
export function canShop(state: GameState, npcId: NpcId): boolean {
  const npc = state.npcs[npcId];
  return (
    !npc.indoors &&
    !npc.busy &&
    !npc.shopping &&
    !isWalking(npc) &&
    npc.lastShopDay !== state.clock.day
  );
}

/** Picks the resident behind the next arrival, or null for a generic villager. */
function pickResident(rng: Rng, state: GameState, taken: ReadonlySet<NpcId>): NpcId | null {
  if (!rng.chance(SOCIAL.namedShare)) return null;
  const eligible = NPC_IDS.filter((id) => !taken.has(id) && canShop(state, id));
  if (eligible.length === 0) return null;
  return rng.weighted(
    eligible.map(
      (id) => [id, NPCS[id].shopWeight * (state.npcs[id].loyal ? SOCIAL.loyalWeight : 1)] as const,
    ),
  );
}

/** A phone or meter number of `length` digits; phone numbers start with 08. */
export function digitString(rng: Rng, length: number, prefix = ''): string {
  let digits = prefix;
  while (digits.length < length) digits += String(Math.floor(rng.next() * 10));
  return digits;
}

/**
 * A pulsa, data or token order is bought on its own: if one was wanted, the
 * customer drops the rest and reads out a number to send it to.
 */
export function digitalOrder(
  rng: Rng,
  wants: readonly OrderLine[],
): { wants: OrderLine[]; digital: DigitalWant | null } {
  const want = wants.find((w) => ITEMS[w.itemId].category === 'digital');
  if (!want) return { wants: [...wants], digital: null };
  const isToken = want.itemId.startsWith('token');
  const number = isToken
    ? digitString(rng, DIGITAL.meterDigits)
    : digitString(rng, DIGITAL.phoneDigits, '08');
  return { wants: [{ itemId: want.itemId, qty: 1 }], digital: { itemId: want.itemId, number } };
}

/**
 * A rombongan's order: three or four different goods that are on the shelf,
 * several of each (a big order to bag and count change for).
 */
export function sampleGroupWants(rng: Rng, state: GameState): OrderLine[] {
  const pool = sellableItems(state).filter(
    (i) => i.category !== 'digital' && unitsOf(state.shop.shelf, i.id) > 0,
  );
  const [minLines, maxLines] = GROUP_ORDER.lines;
  const [minQty, maxQty] = GROUP_ORDER.qty;
  const lineCount = minLines + Math.floor(rng.next() * (maxLines - minLines + 1));
  const wants: OrderLine[] = [];
  for (let n = 0; n < lineCount && pool.length > 0; n += 1) {
    const item = rng.weighted(pool.map((i) => [i, i.demandWeight] as const));
    pool.splice(pool.indexOf(item), 1);
    wants.push({ itemId: item.id, qty: minQty + Math.floor(rng.next() * (maxQty - minQty + 1)) });
  }
  return wants;
}

function createCustomer(
  rng: Rng,
  state: GameState,
  id: number,
  slot: number,
  npcId: NpcId | null,
  group = false,
): Customer {
  const look = Math.floor(rng.next() * 0x7fffffff);
  const def = npcId ? NPCS[npcId] : null;
  const npc = npcId ? state.npcs[npcId] : null;
  const home =
    npcId && npc
      ? residentHome(npcId, npc)
      : originHome(Math.floor(rng.next() * CUSTOMER_ORIGINS.length));
  const mods = computeModifiers(state);
  const items = sellableItems(state);
  const sampled = group
    ? sampleGroupWants(rng, state)
    : def
      ? sampleResidentWants(rng, def, hourOf(state), items, mods.categoryDemand)
      : sampleWants(rng, hourOf(state), items, mods.categoryDemand, state.progression.level, {
          itemDemand: mods.itemDemand,
          extraLine: mods.extraLine,
        });
  const { wants, digital } = digitalOrder(rng, sampled);
  const path = pathToQueue(home, slot);
  const patienceMax =
    patienceFor(state.reputation) *
    (def?.personality.patience ?? 1) *
    mods.patienceMult *
    (group ? GROUP_ORDER.patienceMult : 1);
  const vague =
    digital === null &&
    npc !== null &&
    npc.affinity >= SOCIAL.vagueMinAffinity &&
    rng.chance(SOCIAL.vagueChance);
  const wantsCredit = def !== null && rng.chance(def.creditChance);
  const qris = !group && !wantsCredit && mods.features.has('qris') && rng.chance(QRIS.share);
  return {
    id,
    look,
    npcId,
    home: home.pos,
    homeKey: home.key,
    phase: 'walkingIn',
    pos: path[0] ?? home.pos,
    facing: 0,
    path,
    pathIdx: 1,
    slot,
    wants,
    order: null,
    tender: null,
    vague,
    wantsCredit,
    qris,
    group,
    digital,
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
    const taken = new Set<NpcId>();
    let queued = state.customers.filter(inQueue).length;
    let nextId = state.nextId;
    const places = queueSlots(state);
    for (let n = 0; n < count && queued < places; n += 1) {
      const npcId = pickResident(r, state, taken);
      if (npcId) taken.add(npcId);
      created.push(createCustomer(r, state, nextId, queued, npcId));
      nextId += 1;
      queued += 1;
    }
    return { created, nextId };
  });
  if (value.created.length === 0) return { state: { ...state, rng }, events: [] };
  const npcs = { ...state.npcs };
  for (const c of value.created) {
    if (c.npcId) {
      npcs[c.npcId] = { ...npcs[c.npcId], shopping: true, lastShopDay: state.clock.day };
    }
  }
  return {
    state: {
      ...state,
      rng,
      npcs,
      nextId: value.nextId,
      customers: [...state.customers, ...value.created],
    },
    events: [],
  };
}

/**
 * A rombongan walks up (a random event): one customer buying a lot for a
 * group. Null when the warung is shut, the queue is full or the shelf is bare.
 */
export function spawnGroup(state: GameState): GameState | null {
  const queued = state.customers.filter(inQueue).length;
  if (!state.shop.open || queued >= queueSlots(state)) return null;
  const { value, rng } = withRng(state.rng, (r) => {
    const customer = createCustomer(r, state, state.nextId, queued, null, true);
    return customer.wants.length > 0 ? customer : null;
  });
  if (!value) return null;
  return {
    ...state,
    rng,
    nextId: state.nextId + 1,
    customers: [...state.customers, value],
  };
}

// ---------------------------------------------------------------------------
// Leaving

const OUTCOME_REP: Readonly<Record<RejectReason, number>> = {
  price: REPUTATION.priceReject,
  stockout: REPUTATION.leftEmpty,
  patience: REPUTATION.leftImpatient,
  credit: 0,
};

const OUTCOME_COUNTER: Readonly<Partial<Record<RejectReason, DayCounter>>> = {
  price: 'rejectedPrice',
  stockout: 'rejectedStockout',
  patience: 'rejectedPatience',
};

/**
 * Sends a customer home: frees their queue place, closes their checkout and
 * writes the log. Rejections also cost reputation and count in today's stats.
 */
export function sendHome(
  state: GameState,
  customerId: number,
  outcome: CustomerOutcome,
  detail: { amount?: number; stars?: number; repDelta?: number; onCredit?: boolean } = {},
): SimResult {
  const { amount = 0, stars = null, onCredit = false } = detail;
  const leaver = state.customers.find((c) => c.id === customerId);
  if (!leaver || leaver.phase === 'leaving') return { state, events: [] };
  const route = pathHome(leaver.slot, { key: leaver.homeKey, pos: leaver.home });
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
    npcId: leaver.npcId,
    onCredit,
    day: state.clock.day,
    at: state.clock.t,
    outcome,
    amount,
    stars,
    lines: leaver.order ?? leaver.wants,
  });
  if (outcome === 'served') return { state: next, events: [] };
  next = changeReputation(next, detail.repDelta ?? OUTCOME_REP[outcome]);
  const counter = OUTCOME_COUNTER[outcome];
  if (counter) next = addToday(next, { [counter]: 1 });
  if (outcome === 'patience' && leaver.npcId) {
    next = changeAffinity(next, leaver.npcId, SOCIAL.servedBadly);
  }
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
/** How a customer weighs prices: residents differ in thrift, and friends forgive a little more. */
export interface Buyer {
  readonly sensitivity: number;
  readonly affinity: number;
}

export const GENERIC_BUYER: Buyer = { sensitivity: 1, affinity: 0 };

export function buyerOf(state: GameState, customer: Customer): Buyer {
  if (!customer.npcId) return GENERIC_BUYER;
  return {
    sensitivity: NPCS[customer.npcId].personality.priceSensitivity,
    affinity: state.npcs[customer.npcId].affinity,
  };
}

/** Units on hand: shelf stock, or for digital goods what the deposit can still send. */
export function unitsAvailable(shelf: Shelf, itemId: ItemId, digitalBalance: number): number {
  const item = ITEMS[itemId];
  return item.category === 'digital'
    ? Math.floor(digitalBalance / item.buyPrice)
    : unitsOf(shelf, itemId);
}

export function resolveOrder(
  rng: Rng,
  wants: readonly OrderLine[],
  shelf: Shelf,
  prices: Readonly<Record<ItemId, number>>,
  reputation: number,
  buyer: Buyer = GENERIC_BUYER,
  substitutes: readonly ItemDef[] = [],
  digitalBalance = 0,
  market: MarketState | null = null,
): ResolvedOrder {
  const reserved = new Map<ItemId, number>();
  const chosen = new Set<ItemId>(wants.map((w) => w.itemId));
  const left = (id: ItemId): number =>
    unitsAvailable(shelf, id, digitalBalance) - (reserved.get(id) ?? 0);
  const order: SaleLine[] = [];
  let priceRejected = 0;
  let overpriced = 0;
  let stockouts = 0;

  for (const want of wants) {
    let itemId = want.itemId;
    if (left(itemId) <= 0 && rng.chance(CUSTOMERS.substituteChance)) {
      const category = ITEMS[itemId].category;
      const options = substitutes.filter(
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
    const ref = market ? fairPrice(market, itemId) : ITEMS[itemId].refPrice;
    if (!rng.chance(purchaseChance(price, ref, reputation, buyer.affinity, buyer.sensitivity))) {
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

/** How a customer pays cash, drawn from CUSTOMERS.tenderOdds. */
export const tenderStyle = (rng: Rng): TenderStyle =>
  rng.weighted(TENDER_STYLES.map((s) => [s, CUSTOMERS.tenderOdds[s]] as const));

/** The front customer reaches the counter: their order and cash are fixed now. */
function arriveAtCounter(state: GameState, customer: Customer): SimResult {
  const { value, rng } = withRng(state.rng, (r) => {
    const resolved = resolveOrder(
      r,
      customer.wants,
      state.shop.shelf,
      state.shop.prices,
      state.reputation,
      buyerOf(state, customer),
      stockableItems(state),
      state.wallet.digital,
      state.market,
    );
    return { resolved, style: tenderStyle(r) };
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
            tender: c.wantsCredit || c.qris ? null : tenderFor(orderTotal(order), value.style),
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
      const step = walkAlong(c, dist);
      const walked = { ...c, pos: step.pos, facing: step.facing, pathIdx: step.pathIdx };
      return c.phase === 'walkingIn' && step.done ? { ...walked, phase: 'queueing' } : walked;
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

  const walked = state.customers
    .map((c) => walk(c, dist))
    .map((c) =>
      c.phase === 'queueing' || c.phase === 'atCounter'
        ? { ...c, patience: c.patience - realDt * drain }
        : c,
    );
  const gone = (c: Customer): boolean => c.phase === 'leaving' && c.pathIdx >= c.path.length;
  const moved = walked.filter((c) => !gone(c));
  const npcs = { ...state.npcs };
  for (const c of walked) {
    if (c.npcId && gone(c)) npcs[c.npcId] = { ...npcs[c.npcId], shopping: false };
  }

  let result: SimResult = { state: { ...state, customers: moved, npcs }, events: [] };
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
