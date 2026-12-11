import { ECONOMY, REPUTATION, WEATHER } from '../config/game';
import { CATEGORIES, ITEM_LIST, ITEMS, type Category, type ItemId } from '../content/items';
import { HOME_FACING, HOME_SPAWN } from '../content/village';
import type { DenomCounts, Rupiah } from './money';
import { dayStartTime } from './time';

/** Integer game-seconds since Day 1 00:00. */
export type GameSec = number;
/** 1-based gameplay day; a day runs from waking up until sleeping. */
export type DayIndex = number;
/** Unique id for things the sim creates (orders, boxes, customers). */
export type EntityId = number;

/** A point on the ground plane, in metres (+x east, +z south). */
export interface Vec2 {
  readonly x: number;
  readonly z: number;
}

export const WEATHERS = ['cerah', 'berawan', 'hujan', 'hujanDeras'] as const;
export type Weather = (typeof WEATHERS)[number];

export interface ClockState {
  readonly t: GameSec;
  readonly day: DayIndex;
}

export interface WeatherState {
  readonly current: Weather;
  /** One entry per segment in WEATHER.segmentStartHours. */
  readonly plan: readonly Weather[];
}

export type PlayerActivity = 'free' | 'counter';

export interface PlayerState {
  readonly pos: Vec2;
  /** Heading in radians; 0 faces south (toward the camera). */
  readonly facing: number;
  /** Bumped whenever the sim moves the player directly, so the render layer snaps to `pos`. */
  readonly teleportSeq: number;
  readonly activity: PlayerActivity;
}

export interface WalletState {
  /** Abstract "uang simpanan". */
  readonly savings: Rupiah;
  /** Physical cash in the drawer, as notes per denomination. */
  readonly drawer: DenomCounts;
  /** Day "tukar uang" was last used (once per day). */
  readonly exchangeUsedDay: DayIndex | null;
}

/** Units of one item shelved together; FIFO order within an item. */
export interface StockBatch {
  readonly qty: number;
  /** Total supplier cost of these units. */
  readonly cost: Rupiah;
  /** First day the units count as spoiled; null for items that keep. */
  readonly expiresDay: DayIndex | null;
}

export type Shelf = Readonly<Partial<Record<ItemId, readonly StockBatch[]>>>;

export interface ShopState {
  readonly open: boolean;
  /** Sell price per unit. */
  readonly prices: Readonly<Record<ItemId, Rupiah>>;
  readonly shelf: Shelf;
}

export interface MarketState {
  /** Week index the multipliers belong to. */
  readonly week: number;
  /** Supplier price multiplier per category (random walk, weekly). */
  readonly categoryMult: Readonly<Record<Category, number>>;
}

/** Units of an item (packs in supplier orders). */
export interface OrderLine {
  readonly itemId: ItemId;
  readonly qty: number;
}

/** A line a customer agreed to buy, at the price shown when they agreed. */
export interface SaleLine extends OrderLine {
  readonly price: Rupiah;
}

export type DeliveryMethod = 'ojek' | 'kurir';

export interface SupplierOrder {
  readonly id: EntityId;
  /** Quantities are in packs. */
  readonly lines: readonly OrderLine[];
  readonly method: DeliveryMethod;
  readonly eta: GameSec;
  /** Goods cost per line, in the same order as `lines`. */
  readonly lineCosts: readonly Rupiah[];
  readonly fee: Rupiah;
}

export interface BoxLine {
  readonly itemId: ItemId;
  readonly units: number;
  readonly cost: Rupiah;
}

export interface DeliveredBox {
  readonly id: EntityId;
  readonly lines: readonly BoxLine[];
}

export type CourierPhase = 'arriving' | 'dropping' | 'leaving';

export interface CourierState {
  readonly orderId: EntityId;
  readonly method: DeliveryMethod;
  readonly phase: CourierPhase;
  readonly pos: Vec2;
  /** Real seconds left while dropping boxes. */
  readonly timer: number;
}

export type CustomerPhase = 'walkingIn' | 'queueing' | 'atCounter' | 'leaving';

export interface Customer {
  readonly id: EntityId;
  /** Seed for the figure's colours and build. */
  readonly look: number;
  /** Index into CUSTOMER_ORIGINS: where they came from and walk back to. */
  readonly origin: number;
  readonly phase: CustomerPhase;
  readonly pos: Vec2;
  readonly facing: number;
  readonly path: readonly Vec2[];
  /** Index of the next waypoint in `path`. */
  readonly pathIdx: number;
  /** Queue place; 0 is at the counter. */
  readonly slot: number;
  /** What they came for, before stock and price checks. */
  readonly wants: readonly OrderLine[];
  /** What they will buy, fixed on reaching the counter (D-10). */
  readonly order: readonly SaleLine[] | null;
  /** Cash they hand over, fixed with the order. */
  readonly tender: DenomCounts | null;
  /** Real seconds of waiting left. */
  readonly patience: number;
  readonly patienceMax: number;
}

export interface CheckoutSession {
  readonly customerId: EntityId;
  /** Units put in the kresek so far; still on the shelf until the sale is confirmed. */
  readonly bag: Readonly<Partial<Record<ItemId, number>>>;
  /** Notes taken from the drawer as change. */
  readonly change: DenomCounts;
  /** Real seconds spent serving at the counter. */
  readonly elapsed: number;
  readonly askedExact: boolean;
}

export type CustomerOutcome = 'served' | 'price' | 'stockout' | 'patience';

export interface CustomerLogEntry {
  readonly customerId: EntityId;
  readonly day: DayIndex;
  readonly at: GameSec;
  readonly outcome: CustomerOutcome;
  readonly amount: Rupiah;
  readonly stars: number | null;
  readonly lines: readonly OrderLine[];
}

export interface DayStats {
  readonly revenue: Rupiah;
  /** Supplier cost of the units sold. */
  readonly cogs: Rupiah;
  /** Delivery fees paid. */
  readonly fees: Rupiah;
  /** Supplier cost of stock thrown away. */
  readonly spoiled: Rupiah;
  /** Change handed out beyond what was due and not returned. */
  readonly changeLost: Rupiah;
  /** Goods ordered from suppliers (stock, not an expense until sold). */
  readonly restock: Rupiah;
  readonly served: number;
  readonly starsTotal: number;
  readonly rejectedPrice: number;
  readonly rejectedStockout: number;
  readonly rejectedPatience: number;
  readonly repStart: number;
}

export interface DayReport extends DayStats {
  readonly day: DayIndex;
  readonly repEnd: number;
  readonly profit: Rupiah;
}

export interface ItemStats {
  readonly sold: number;
  readonly revenue: Rupiah;
  readonly cogs: Rupiah;
}

export interface StatsState {
  readonly today: DayStats;
  /** Most recent days last. */
  readonly days: readonly DayReport[];
  readonly items: Readonly<Partial<Record<ItemId, ItemStats>>>;
  /** Most recent customers last. */
  readonly customerLog: readonly CustomerLogEntry[];
}

export interface GameState {
  readonly v: 1;
  readonly seed: number;
  /** mulberry32 internal state. */
  readonly rng: number;
  readonly nextId: EntityId;
  readonly clock: ClockState;
  readonly player: PlayerState;
  readonly wallet: WalletState;
  readonly shop: ShopState;
  readonly market: MarketState;
  readonly orders: readonly SupplierOrder[];
  readonly courier: CourierState | null;
  readonly boxes: readonly DeliveredBox[];
  readonly customers: readonly Customer[];
  readonly checkout: CheckoutSession | null;
  /** 0..100; not money, so fractions are fine. */
  readonly reputation: number;
  readonly world: {
    readonly weather: WeatherState;
  };
  readonly stats: StatsState;
}

export function emptyDayStats(repStart: number): DayStats {
  return {
    revenue: 0,
    cogs: 0,
    fees: 0,
    spoiled: 0,
    changeLost: 0,
    restock: 0,
    served: 0,
    starsTotal: 0,
    rejectedPrice: 0,
    rejectedStockout: 0,
    rejectedPatience: 0,
    repStart,
  };
}

function starterShelf(): Shelf {
  const shelf: Partial<Record<ItemId, readonly StockBatch[]>> = {};
  for (const [id, packs] of Object.entries(ECONOMY.starterPacks) as [ItemId, number][]) {
    const item = ITEMS[id];
    const qty = packs * item.packSize;
    const expiresDay = item.perishableDays === undefined ? null : 1 + item.perishableDays;
    shelf[id] = [{ qty, cost: qty * item.buyPrice, expiresDay }];
  }
  return shelf;
}

export function createInitialState(seed: number): GameState {
  const firstDayPlan = WEATHER.segmentStartHours.map(() => WEATHER.firstDay);
  return {
    v: 1,
    seed: seed >>> 0,
    rng: seed >>> 0,
    nextId: 1,
    clock: { t: dayStartTime(1), day: 1 },
    player: { pos: HOME_SPAWN, facing: HOME_FACING, teleportSeq: 0, activity: 'free' },
    wallet: { savings: ECONOMY.startSavings, drawer: ECONOMY.startDrawer, exchangeUsedDay: null },
    shop: {
      open: false,
      prices: Object.fromEntries(ITEM_LIST.map((i) => [i.id, i.refPrice])) as Record<
        ItemId,
        Rupiah
      >,
      shelf: starterShelf(),
    },
    market: {
      week: 0,
      categoryMult: Object.fromEntries(CATEGORIES.map((c) => [c, 1])) as Record<Category, number>,
    },
    orders: [],
    courier: null,
    boxes: [],
    customers: [],
    checkout: null,
    reputation: REPUTATION.start,
    world: { weather: { current: WEATHER.firstDay, plan: firstDayPlan } },
    stats: { today: emptyDayStats(REPUTATION.start), days: [], items: {}, customerLog: [] },
  };
}
