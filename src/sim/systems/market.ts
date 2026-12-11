import { DELIVERY, ECONOMY } from '../../config/game';
import { CATEGORIES, ITEM_LIST, ITEMS, type ItemDef, type ItemId } from '../../content/items';
import { refuse, toast, type SimResult } from '../events';
import { pay, roundTo, type Rupiah } from '../money';
import { createRng, deriveSeed, gaussian } from '../rng';
import type {
  DayIndex,
  DeliveryMethod,
  GameState,
  GameSec,
  MarketState,
  OrderLine,
  SupplierOrder,
} from '../state';
import { SECONDS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../time';

/**
 * Shelf goods the warung may stock: unlocked by level or by a mission, and
 * with the upgrade they need (cold goods need the kulkas). Seasonal goods
 * wait for the calendar events of M6; digital goods have no shelf.
 */
export function isStockable(item: ItemDef, state: GameState): boolean {
  const { level, upgrades } = state.progression;
  const unlocked = item.unlockLevel <= level || state.shop.unlocked.includes(item.id);
  const equipped = item.needsUpgrade === undefined || upgrades.includes(item.needsUpgrade);
  return unlocked && equipped && item.season === undefined && item.category !== 'digital';
}

export function stockableItems(state: GameState): readonly ItemDef[] {
  return ITEM_LIST.filter((item) => isStockable(item, state));
}

/** Pulsa, data and token: sold from the digital deposit once the level allows (D-22). */
export function isDigitalSellable(item: ItemDef, state: GameState): boolean {
  return item.category === 'digital' && item.unlockLevel <= state.progression.level;
}

/** Everything a customer may ask for: shelf goods plus unlocked digital goods. */
export function sellableItems(state: GameState): readonly ItemDef[] {
  return ITEM_LIST.filter((item) => isStockable(item, state) || isDigitalSellable(item, state));
}

/** Supplier price for one pack this week. */
export function packPrice(market: MarketState, itemId: ItemId): Rupiah {
  const item = ITEMS[itemId];
  const raw = item.buyPrice * item.packSize * market.categoryMult[item.category];
  return Math.max(ECONOMY.supplierRounding, roundTo(raw, ECONOMY.supplierRounding));
}

/** 0-based week a day belongs to (weeks start on Senin). */
export function weekOf(day: DayIndex): number {
  return Math.floor((day - 1) / 7);
}

const round4 = (value: number): number => Math.round(value * 10_000) / 10_000;

/**
 * Moves every category's supplier multiplier one random step. The stream is
 * derived from the save seed and the week, so it never disturbs the main rng.
 */
export function walkMarket(market: MarketState, seed: number, week: number): MarketState {
  const rng = createRng(deriveSeed(seed, week));
  const categoryMult = { ...market.categoryMult };
  for (const category of CATEGORIES) {
    const stepped = categoryMult[category] + gaussian(rng) * ECONOMY.marketSigma;
    categoryMult[category] = round4(
      Math.min(ECONOMY.marketMax, Math.max(ECONOMY.marketMin, stepped)),
    );
  }
  return { week, categoryMult };
}

/** Merges repeated items and drops empty lines; null if any quantity isn't a whole number. */
export function normalizeLines(lines: readonly OrderLine[]): OrderLine[] | null {
  const merged = new Map<ItemId, number>();
  for (const line of lines) {
    if (!Number.isInteger(line.qty) || line.qty < 0 || !(line.itemId in ITEMS)) return null;
    if (line.qty > 0) merged.set(line.itemId, (merged.get(line.itemId) ?? 0) + line.qty);
  }
  return [...merged].map(([itemId, qty]) => ({ itemId, qty }));
}

export type OrderProblem = 'invalid' | 'empty' | 'locked' | 'ojekLimit' | 'broke';

export interface OrderQuote {
  readonly lines: readonly OrderLine[];
  readonly lineCosts: readonly Rupiah[];
  readonly goods: Rupiah;
  readonly fee: Rupiah;
  readonly total: Rupiah;
  readonly eta: GameSec;
  readonly problem: OrderProblem | null;
}

export function deliveryFee(method: DeliveryMethod, goods: Rupiah, ojekHalf = false): Rupiah {
  if (method === 'ojek') return ojekHalf ? DELIVERY.ojekFee / 2 : DELIVERY.ojekFee;
  return goods >= DELIVERY.kurirFreeFrom ? 0 : DELIVERY.kurirFee;
}

/** When an order placed now would arrive: ojek in half an hour, kurir tomorrow morning. */
export function etaFor(state: GameState, method: DeliveryMethod): GameSec {
  if (method === 'ojek') return state.clock.t + DELIVERY.ojekMinutes * SECONDS_PER_MINUTE;
  return state.clock.day * SECONDS_PER_DAY + DELIVERY.kurirHour * SECONDS_PER_HOUR;
}

/** Prices an order and says what, if anything, stops it from being placed. */
export function quoteOrder(
  state: GameState,
  lines: readonly OrderLine[],
  method: DeliveryMethod,
): OrderQuote {
  const normal = normalizeLines(lines);
  const clean = normal ?? [];
  const lineCosts = clean.map((l) => packPrice(state.market, l.itemId) * l.qty);
  const goods = lineCosts.reduce((sum, c) => sum + c, 0);
  const fee = deliveryFee(method, goods, state.progression.perks.includes('ojekHalfFee'));
  const total = goods + fee;
  const packs = clean.reduce((sum, l) => sum + l.qty, 0);
  const problem: OrderProblem | null = !normal
    ? 'invalid'
    : clean.length === 0
      ? 'empty'
      : clean.some((l) => !isStockable(ITEMS[l.itemId], state))
        ? 'locked'
        : method === 'ojek' && packs > DELIVERY.ojekMaxPacks
          ? 'ojekLimit'
          : pay(state.wallet, total) === null
            ? 'broke'
            : null;
  return { lines: clean, lineCosts, goods, fee, total, eta: etaFor(state, method), problem };
}

const PROBLEM_TOAST = {
  invalid: 'toast.orderEmpty',
  empty: 'toast.orderEmpty',
  locked: 'toast.orderLocked',
  ojekLimit: 'toast.ojekLimit',
  broke: 'toast.orderBroke',
} as const;

/** Pays for an order and books its delivery. */
export function placeOrder(
  state: GameState,
  lines: readonly OrderLine[],
  method: DeliveryMethod,
): SimResult {
  const quote = quoteOrder(state, lines, method);
  if (quote.problem) {
    return refuse(state, PROBLEM_TOAST[quote.problem], { max: DELIVERY.ojekMaxPacks });
  }
  const paid = pay(state.wallet, quote.total);
  if (!paid) return refuse(state, 'toast.orderBroke');
  const order: SupplierOrder = {
    id: state.nextId,
    lines: quote.lines,
    lineCosts: quote.lineCosts,
    method,
    eta: quote.eta,
    fee: quote.fee,
  };
  const { today } = state.stats;
  return {
    state: {
      ...state,
      nextId: state.nextId + 1,
      wallet: { ...state.wallet, ...paid },
      orders: [...state.orders, order],
      stats: {
        ...state.stats,
        today: { ...today, fees: today.fees + quote.fee, restock: today.restock + quote.goods },
      },
    },
    events: [
      method === 'ojek'
        ? toast('toast.orderOjek', 'good', { minutes: DELIVERY.ojekMinutes })
        : toast('toast.orderKurir', 'good', { hour: DELIVERY.kurirHour }),
    ],
  };
}
