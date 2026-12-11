import { CUSTOMERS, DEBT, DUST, REPUTATION, SERVICE, SOCIAL } from '../../config/game';
import { ITEMS, type ItemId } from '../../content/items';
import { NPCS } from '../../content/npcs';
import { refuse, toast, type SimEvent, type SimResult } from '../events';
import {
  addDenom,
  addDenoms,
  denomTotal,
  emptyDenoms,
  exactNotes,
  subtractDenoms,
  tenderFor,
  type Denom,
} from '../money';
import { withRng } from '../rng';
import type { CheckoutSession, Customer, GameState, SaleLine } from '../state';
import { orderTotal, sendHome, tenderStyle } from './customers';
import { writeDebt } from './debt';
import { takeUnits, unitsOf } from './inventory';
import { changeAffinity } from './social';
import { addToday, changeReputation, recordItemSale } from './stats';

function sessionCustomer(
  state: GameState,
): { session: CheckoutSession; customer: Customer } | null {
  const session = state.checkout;
  if (!session) return null;
  const customer = state.customers.find((c) => c.id === session.customerId);
  return customer ? { session, customer } : null;
}

const withSession = (state: GameState, session: CheckoutSession): GameState => ({
  ...state,
  checkout: session,
});

/** Opens a checkout as soon as Pak Darmo is at the counter and someone is waiting there. */
export function startCheckout(state: GameState): GameState {
  if (state.checkout || state.player.activity !== 'counter') return state;
  const front = state.customers.find((c) => c.phase === 'atCounter' && c.order !== null);
  if (!front) return state;
  return withSession(state, {
    customerId: front.id,
    bag: {},
    change: emptyDenoms(),
    elapsed: 0,
    askedExact: false,
    onCredit: false,
  });
}

/** Counts serving time (only while at the counter) and opens the next checkout. */
export function updateCheckout(state: GameState, realDt: number): SimResult {
  const opened = startCheckout(state);
  const session = opened.checkout;
  if (!session || opened.player.activity !== 'counter') return { state: opened, events: [] };
  return {
    state: withSession(opened, { ...session, elapsed: session.elapsed + realDt }),
    events: [],
  };
}

export function bagAdd(state: GameState, itemId: ItemId, qty: number): SimResult {
  const session = state.checkout;
  if (!session) return refuse(state, 'toast.noCustomer');
  if (!Number.isInteger(qty) || qty <= 0 || !(itemId in ITEMS)) return { state, events: [] };
  const inBag = session.bag[itemId] ?? 0;
  const add = Math.min(qty, unitsOf(state.shop.shelf, itemId) - inBag);
  if (add <= 0) return refuse(state, 'toast.outOfStock');
  return {
    state: withSession(state, { ...session, bag: { ...session.bag, [itemId]: inBag + add } }),
    events: [],
  };
}

/** Takes units back out of the kresek; they were never off the shelf (D-11). */
export function bagRemove(state: GameState, itemId: ItemId, qty: number): SimResult {
  const session = state.checkout;
  const inBag = session?.bag[itemId] ?? 0;
  if (!session || inBag === 0 || !Number.isInteger(qty) || qty <= 0) return { state, events: [] };
  const bag = { ...session.bag };
  const left = inBag - Math.min(qty, inBag);
  if (left > 0) bag[itemId] = left;
  else delete bag[itemId];
  return { state: withSession(state, { ...session, bag }), events: [] };
}

export function changeAdd(state: GameState, denom: Denom): SimResult {
  const found = sessionCustomer(state);
  if (!found) return refuse(state, 'toast.noCustomer');
  const { session, customer } = found;
  if (!customer.tender) return refuse(state, 'toast.credit.noChange');
  if (state.wallet.drawer[denom] - session.change[denom] <= 0) return refuse(state, 'toast.noNote');
  return {
    state: withSession(state, { ...session, change: addDenom(session.change, denom, 1) }),
    events: [],
  };
}

export function changeRemove(state: GameState, denom: Denom): SimResult {
  const session = state.checkout;
  if (!session || session.change[denom] === 0) return { state, events: [] };
  return {
    state: withSession(state, { ...session, change: addDenom(session.change, denom, -1) }),
    events: [],
  };
}

/** "Minta uang pas" (D-31): the customer may dig out exact money, at a cost in patience. */
export function askExact(state: GameState): SimResult {
  const found = sessionCustomer(state);
  if (!found || found.session.askedExact || !found.customer.tender) return { state, events: [] };
  const { session, customer } = found;
  const total = orderTotal(customer.order ?? []);
  const asked = withSession(state, { ...session, askedExact: true });
  if (customer.tender && denomTotal(customer.tender) === total) {
    return { state: asked, events: [toast('toast.exact.already', 'info')] };
  }
  const { value: lucky, rng } = withRng(state.rng, (r) => r.chance(CUSTOMERS.exactChance));
  const cost = CUSTOMERS.exactPatienceCost * customer.patienceMax;
  const customers = asked.customers.map((c) =>
    c.id === customer.id
      ? {
          ...c,
          patience: c.patience - cost,
          tender: lucky ? exactNotes(total) : c.tender,
        }
      : c,
  );
  return {
    state: { ...asked, rng, customers },
    events: [lucky ? toast('toast.exact.yes', 'good') : toast('toast.exact.no', 'info')],
  };
}

export interface ServiceCheck {
  /** What the customer pays for: ordered units that are actually in the kresek. */
  readonly delivered: readonly SaleLine[];
  readonly amount: number;
  readonly paid: number;
  readonly due: number;
  readonly given: number;
  readonly wrongLines: number;
  readonly expectedSec: number;
  readonly slowStars: number;
  readonly shortChange: boolean;
  readonly overChange: number;
}

/** Everything about a checkout that decides money and stars, before any randomness. */
export function checkService(session: CheckoutSession, customer: Customer): ServiceCheck {
  const order = customer.order ?? [];
  const delivered = order
    .map((l) => ({ ...l, qty: Math.min(session.bag[l.itemId] ?? 0, l.qty) }))
    .filter((l) => l.qty > 0);
  const amount = delivered.reduce((sum, l) => sum + l.qty * l.price, 0);
  const paid = customer.tender ? denomTotal(customer.tender) : amount;
  const due = paid - amount;
  const given = denomTotal(session.change);
  const ordered = new Set(order.map((l) => l.itemId));
  const wrongOrdered = order.filter((l) => (session.bag[l.itemId] ?? 0) !== l.qty).length;
  const extras = (Object.keys(session.bag) as ItemId[]).filter((id) => !ordered.has(id)).length;
  const units = order.reduce((sum, l) => sum + l.qty, 0);
  const expectedSec = SERVICE.expectedSec + SERVICE.expectedSecPerUnit * units;
  const slowStars =
    session.elapsed > expectedSec * SERVICE.verySlowRatio
      ? 2
      : session.elapsed > expectedSec * SERVICE.slowRatio
        ? 1
        : 0;
  return {
    delivered,
    amount,
    paid,
    due,
    given,
    wrongLines: wrongOrdered + extras,
    expectedSec,
    slowStars,
    shortChange: given < due,
    overChange: Math.max(0, given - due),
  };
}

/** Stars for a checkout; a dusty warung costs one more (DUST.dirty). */
export function starsFor(check: ServiceCheck, dusty = false): number {
  const stars =
    5 -
    check.slowStars -
    Math.min(check.wrongLines, SERVICE.maxWrongLinePenalty) -
    (check.shortChange ? SERVICE.shortChangeStars : 0) -
    (dusty ? DUST.dirtyStars : 0);
  return Math.min(5, Math.max(1, stars));
}

export const isDusty = (state: GameState): boolean => state.shop.dust >= DUST.dirty;

/**
 * "Dicatat dulu ya, Pak?" Writing it in the Buku Utang keeps the sale; saying
 * no hurts, and the resident either finds the cash after all or walks off.
 */
export function answerCredit(state: GameState, accept: boolean): SimResult {
  const found = sessionCustomer(state);
  if (!found) return { state, events: [] };
  const { session, customer } = found;
  const { npcId } = customer;
  if (!npcId || !customer.wantsCredit || session.onCredit) return { state, events: [] };
  if (accept) {
    return {
      state: withSession(state, { ...session, onCredit: true }),
      events: [toast('toast.credit.accepted', 'info', { npc: npcId })],
    };
  }
  const refused = changeAffinity(state, npcId, SOCIAL.refuseCredit);
  const { value, rng } = withRng(refused.rng, (r) => ({
    pays: r.chance(DEBT.payAfterRefusal),
    style: tenderStyle(r),
  }));
  if (!value.pays) return sendHome({ ...refused, rng }, customer.id, 'credit');
  const tender = tenderFor(orderTotal(customer.order ?? []), value.style);
  return {
    state: {
      ...refused,
      rng,
      customers: refused.customers.map((c) =>
        c.id === customer.id ? { ...c, wantsCredit: false, tender } : c,
      ),
    },
    events: [toast('toast.credit.paysCash', 'info', { npc: npcId })],
  };
}

/** Hands over the kresek and the change, takes the money and rates the service. */
export function confirmCheckout(state: GameState): SimResult {
  const found = sessionCustomer(state);
  if (!found) return refuse(state, 'toast.noCustomer');
  const { session, customer } = found;
  if (customer.wantsCredit && !session.onCredit) return refuse(state, 'toast.credit.answer');
  const check = checkService(session, customer);
  if (check.delivered.length === 0) return refuse(state, 'toast.bagEmpty');

  const afterChange = subtractDenoms(state.wallet.drawer, session.change);
  if (!afterChange) {
    return refuse(withSession(state, { ...session, change: emptyDenoms() }), 'toast.noNote');
  }

  const honesty = customer.npcId ? NPCS[customer.npcId].personality.honesty : CUSTOMERS.honesty;
  const { value: honest, rng } = withRng(state.rng, (r) =>
    check.overChange > 0 ? r.chance(honesty) : false,
  );
  const returned = honest ? exactNotes(check.overChange) : emptyDenoms();
  const drawer = addDenoms(addDenoms(afterChange, customer.tender ?? emptyDenoms()), returned);

  let shelf = state.shop.shelf;
  let next: GameState = { ...state, rng, wallet: { ...state.wallet, drawer } };
  let cogs = 0;
  for (const line of check.delivered) {
    const taken = takeUnits(shelf, line.itemId, line.qty);
    if (!taken) continue;
    shelf = taken.shelf;
    cogs += taken.cost;
    next = recordItemSale(next, line.itemId, line.qty, line.qty * line.price, taken.cost);
  }
  next = {
    ...next,
    shop: { ...next.shop, shelf, dust: Math.min(100, next.shop.dust + DUST.perSale) },
  };

  const stars = starsFor(check, isDusty(state));
  const lost = honest ? 0 : check.overChange;
  next = changeReputation(
    next,
    (REPUTATION.perStar[stars - 1] ?? 0) + (check.shortChange ? REPUTATION.shortChange : 0),
  );
  next = addToday(next, {
    revenue: check.amount,
    cogs,
    served: 1,
    starsTotal: stars,
    changeLost: lost,
    creditSales: session.onCredit ? check.amount : 0,
  });
  if (customer.npcId) {
    const delta = stars >= 4 ? SOCIAL.servedWell : stars <= 2 ? SOCIAL.servedBadly : 0;
    next = changeAffinity(next, customer.npcId, delta);
    if (session.onCredit) next = writeDebt(next, customer.npcId, check.delivered, check.amount);
  }

  const events: SimEvent[] = [
    { type: 'sale', customerId: customer.id, amount: check.amount, stars },
  ];
  if (session.onCredit && customer.npcId) {
    events.push(
      toast('toast.credit.written', 'info', { npc: customer.npcId, amount: check.amount }),
    );
  }
  if (check.shortChange) events.push(toast('toast.change.short', 'warn'));
  else if (check.overChange > 0) {
    events.push(
      honest
        ? toast('toast.change.returned', 'good')
        : toast('toast.change.lost', 'warn', { amount: lost }),
    );
  }
  const left = sendHome(next, customer.id, 'served', {
    amount: check.amount,
    stars,
    onCredit: session.onCredit,
  });
  return { state: left.state, events: [...events, ...left.events] };
}
