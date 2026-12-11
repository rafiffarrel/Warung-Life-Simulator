import { DUST } from '../../../config/game';
import { FOOD, type NeedId } from '../../../content/food';
import { ITEM_LIST, ITEMS, type ItemId } from '../../../content/items';
import { NPCS } from '../../../content/npcs';
import type { Action } from '../../actions';
import { denomList, denomTotal, makeChange, type DenomCounts } from '../../money';
import type { GameState, OrderLine } from '../../state';
import { orderTotal } from '../../systems/customers';
import { roomFor, shelfCapacity, slotsFor, slotsUsed, unitsOf } from '../../systems/inventory';
import { quoteOrder, stockableItems } from '../../systems/market';
import { mealOpen, spareUnits } from '../../systems/needs';
import { SECONDS_PER_HOUR, secondsIntoDay } from '../../time';
import type { Policy } from './run';

export interface BotOptions {
  /** Real seconds the bot "takes" to bag and count change before confirming. */
  readonly serviceSec: number;
  readonly openHour: number;
  readonly closeHour: number;
  readonly orderHour: number;
  readonly sleepHour: number;
}

export const DEFAULT_BOT: BotOptions = {
  serviceSec: 18,
  openHour: 6,
  closeHour: 21,
  orderHour: 21.5,
  sleepHour: 22,
};

/** Packs the bot keeps of each item: popular items get more shelf. */
export function targetPacks(itemId: ItemId): number {
  return Math.max(1, Math.round(ITEMS[itemId].demandWeight / 3));
}

/** Units on the shelf, in boxes or on the way. */
function stockPipeline(state: GameState, itemId: ItemId): number {
  const boxed = state.boxes.flatMap((b) => b.lines).filter((l) => l.itemId === itemId);
  const ordered = state.orders
    .flatMap((o) => o.lines)
    .filter((l) => l.itemId === itemId)
    .reduce((sum, l) => sum + l.qty * ITEMS[itemId].packSize, 0);
  return unitsOf(state.shop.shelf, itemId) + boxed.reduce((s, l) => s + l.units, 0) + ordered;
}

/** A kurir order that tops every item up to its target, within the shelf space left. */
export function restockLines(state: GameState): OrderLine[] {
  const incoming = stockableItems().reduce(
    (sum, item) =>
      sum +
      slotsFor(item.id, stockPipeline(state, item.id)) -
      slotsFor(item.id, unitsOf(state.shop.shelf, item.id)),
    0,
  );
  let spare = shelfCapacity() - slotsUsed(state.shop.shelf) - incoming;
  const lines: OrderLine[] = [];
  for (const item of stockableItems()) {
    const have = stockPipeline(state, item.id);
    const short = targetPacks(item.id) * item.packSize - have;
    const packs = Math.min(Math.ceil(short / item.packSize), Math.floor(spare / item.shelfSlots));
    if (packs <= 0) continue;
    spare -= packs * item.shelfSlots;
    lines.push({ itemId: item.id, qty: packs });
  }
  return lines;
}

const canUnpack = (state: GameState): boolean =>
  state.boxes.some((b) => b.lines.some((l) => roomFor(state.shop.shelf, l.itemId) > 0));

/** Change for `due` from the drawer, overpaying by as little as possible when exact isn't possible. */
export function botChange(due: number, drawer: DenomCounts): DenomCounts | null {
  for (let extra = 0; extra <= 20_000; extra += 500) {
    const notes = makeChange(due + extra, drawer);
    if (notes) return notes;
  }
  return null;
}

/** Residents the bot lets put it on the slate. */
export const TRUSTED_RELIABILITY = 0.6;

function serve(state: GameState, options: BotOptions): Action[] {
  const session = state.checkout;
  if (!session) return [];
  const customer = state.customers.find((c) => c.id === session.customerId);
  if (!customer?.order) return [];
  if (customer.npcId && customer.wantsCredit && !session.onCredit) {
    const accept = NPCS[customer.npcId].reliability >= TRUSTED_RELIABILITY;
    return [{ type: 'checkout/credit', accept }];
  }
  if (session.elapsed < options.serviceSec) return [];
  const actions: Action[] = customer.order.map((line) => ({
    type: 'checkout/bagAdd',
    itemId: line.itemId,
    qty: line.qty,
  }));
  if (session.onCredit) return [...actions, { type: 'checkout/confirm' }];
  const paid = customer.tender ? denomTotal(customer.tender) : 0;
  const due = paid - orderTotal(customer.order);
  const exact = makeChange(due, state.wallet.drawer);
  if (!exact && !session.askedExact) return [{ type: 'checkout/askExact' }];
  const notes = exact ?? botChange(due, state.wallet.drawer);
  for (const denom of notes ? denomList(notes) : []) {
    actions.push({ type: 'checkout/changeAdd', denom });
  }
  actions.push({ type: 'checkout/confirm' });
  return actions;
}

/** The item on the shelf that restores the most of `need`, if any is free to eat. */
function bestFor(state: GameState, need: NeedId): ItemId | null {
  let best: ItemId | null = null;
  let most = 0;
  for (const item of ITEM_LIST) {
    const gain = FOOD[item.id]?.[need] ?? 0;
    if (gain > most && spareUnits(state, item.id) > 0) {
      best = item.id;
      most = gain;
    }
  }
  return best;
}

/**
 * Looks after Pak Darmo: eats and drinks from the shelf when below half,
 * buys a plate of nasi when there is nothing to eat, and lies down on the
 * bale-bale when tired (a nap ends by itself).
 */
export function selfCare(state: GameState): Action[] {
  const { needs, activity } = state.player;
  if (activity === 'resting') return [];
  const actions: Action[] = [];
  if (needs.lapar < 50) {
    const food = bestFor(state, 'lapar');
    if (food) actions.push({ type: 'player/eat', itemId: food });
    else if (mealOpen(state)) actions.push({ type: 'player/buyMeal' });
  }
  if (needs.haus < 50) {
    const drink = bestFor(state, 'haus');
    if (drink) actions.push({ type: 'player/eat', itemId: drink });
  }
  if (needs.energi < 35 && activity === 'free') actions.push({ type: 'player/rest' });
  return actions;
}

/**
 * The balance bot: opens 06–21, prices at the fair price, serves everyone at
 * a human-ish pace with correct change, lets reliable residents buy on
 * credit, keeps the shelves swept and itself fed, restocks by kurir at night
 * and sleeps at 22:00.
 */
export function shopBot(options: BotOptions = DEFAULT_BOT): Policy {
  return (state) => {
    const hour = secondsIntoDay(state.clock) / SECONDS_PER_HOUR;
    const actions: Action[] = selfCare(state);
    if (state.shop.dust >= DUST.dirty / 2) actions.push({ type: 'shop/sweep' });
    if (state.player.activity === 'free' && canUnpack(state)) {
      actions.push({ type: 'stock/unpack' });
    }
    const shouldOpen = hour >= options.openHour && hour < options.closeHour;
    if (shouldOpen && state.wallet.exchangeUsedDay !== state.clock.day) {
      actions.push({ type: 'money/exchange', at: 'masjid' });
    }
    if (state.shop.open !== shouldOpen) actions.push({ type: 'shop/toggleOpen' });

    const waiting = state.customers.some((c) => c.phase === 'atCounter');
    const queued = state.customers.some((c) => c.phase !== 'leaving');
    if (waiting && state.player.activity === 'free') actions.push({ type: 'counter/enter' });
    if (!queued && state.player.activity === 'counter') actions.push({ type: 'counter/leave' });
    if (state.player.activity === 'counter') actions.push(...serve(state, options));

    if (hour >= options.orderHour && state.orders.length === 0) {
      const lines = restockLines(state);
      if (lines.length > 0 && quoteOrder(state, lines, 'kurir').problem === null) {
        actions.push({ type: 'market/order', lines, method: 'kurir' });
      }
    }
    if (hour >= options.sleepHour) actions.push({ type: 'player/sleep' });
    return actions;
  };
}
