import { ECONOMY, NEEDS, PROGRESSION, REPUTATION, WEATHER } from '../config/game';
import type { CalendarEventId, RandomEventId } from '../content/events';
import type { FishId } from '../content/fish';
import { CATEGORIES, ITEM_LIST, ITEMS, type Category, type ItemId } from '../content/items';
import type { NeedId } from '../content/food';
import type { MissionId, Perk } from '../content/missions';
import type { ActivityId, NpcId, ScheduleSpot } from '../content/npcs';
import type { CosmeticId } from '../content/rewards';
import type { SideJobId } from '../content/sideJobs';
import type { TutorialStep } from '../content/tutorial';
import type { BeatId, MessageId, Sender, Tone, Variant } from '../content/story';
import type { UpgradeId } from '../content/upgrades';
import { HOME_FACING, HOME_SPAWN } from '../content/village';
import type { DenomCounts, Rupiah } from './money';
import { initialCat } from './systems/cat';
import { pickDailies } from './systems/dailies';
import { initialNpcs } from './systems/npcSchedule';
import { dayStartTime } from './time';

export { NEED_IDS, type NeedId } from '../content/food';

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

export type PlayerActivity = 'free' | 'counter' | 'resting' | 'away' | 'fishing';

/** Why Pak Darmo is away from the warung: a village gathering or a side job. */
export type AwayReason =
  | { readonly kind: 'event'; readonly id: CalendarEventId }
  | { readonly kind: 'job'; readonly id: SideJobId };

export interface AwayState {
  readonly reason: AwayReason;
  readonly until: GameSec;
}

/** A line in the pond: the fish that will bite and when. */
export interface FishingState {
  readonly fish: FishId;
  readonly biteAt: GameSec;
  /** A fish is on the hook: the reel mini-game is up. */
  readonly bitten: boolean;
}

/** 0..100 each; 100 is rested, fed and not thirsty. */
export type Needs = Readonly<Record<NeedId, number>>;

export interface PlayerState {
  readonly pos: Vec2;
  /** Heading in radians; 0 faces south (toward the camera). */
  readonly facing: number;
  /** Bumped whenever the sim moves the player directly, so the render layer snaps to `pos`. */
  readonly teleportSeq: number;
  readonly activity: PlayerActivity;
  readonly needs: Needs;
  /** When the current rest on a bale-bale ends. */
  readonly restUntil: GameSec | null;
  readonly away: AwayState | null;
  readonly fishing: FishingState | null;
  /** Fish caught and not yet eaten or sold. */
  readonly pantry: Readonly<Partial<Record<FishId, number>>>;
  readonly cosmetics: readonly CosmeticId[];
  /** The cosmetic he is wearing, if any. */
  readonly outfit: CosmeticId | null;
}

export interface WalletState {
  /** Abstract "uang simpanan". */
  readonly savings: Rupiah;
  /** Physical cash in the drawer, as notes per denomination. */
  readonly drawer: DenomCounts;
  /** Day "tukar uang" was last used (once per day). */
  readonly exchangeUsedDay: DayIndex | null;
  /** The celengan at home, saved for Raka's UKT; only tuition draws on it. */
  readonly jar: Rupiah;
  /** Prepaid balance for pulsa, data and token sales (D-22). */
  readonly digital: Rupiah;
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
  /** 0..100; sweeping clears it. */
  readonly dust: number;
  /** Goods a mission let the warung stock before their level. */
  readonly unlocked: readonly ItemId[];
}

/** Harga naik: a category costs more at the agent, and customers expect to pay more, for a few days. */
export interface PriceSpike {
  readonly category: Category;
  readonly mult: number;
  /** First day the prices are back to normal. */
  readonly untilDay: DayIndex;
}

export interface MarketState {
  /** Week index the multipliers belong to. */
  readonly week: number;
  /** Supplier price multiplier per category (random walk, weekly). */
  readonly categoryMult: Readonly<Record<Category, number>>;
  readonly spikes: readonly PriceSpike[];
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
  /** Seed for a generic villager's colours and build. */
  readonly look: number;
  /** The named resident shopping, or null for a generic villager. */
  readonly npcId: NpcId | null;
  /** Where they came from and walk back to. */
  readonly home: Vec2;
  /** Stable name of `home`, for the route cache. */
  readonly homeKey: string;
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
  /** Cash they hand over, fixed with the order; null while asking for credit. */
  readonly tender: DenomCounts | null;
  /** Asked for "yang biasa" instead of naming the items. */
  readonly vague: boolean;
  /** Asking to put it on the slate ("dicatat dulu ya, Pak"). */
  readonly wantsCredit: boolean;
  /** Pays by QRIS instead of cash (needs the QRIS stand). */
  readonly qris: boolean;
  /** A rombongan buying for a group: a big order. */
  readonly group: boolean;
  /** A pulsa, data or token order, with the number they read out. */
  readonly digital: DigitalWant | null;
  /** Real seconds of waiting left. */
  readonly patience: number;
  readonly patienceMax: number;
}

export interface DigitalWant {
  readonly itemId: ItemId;
  /** Phone or meter number, digits only. */
  readonly number: string;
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
  /** Pak Darmo agreed to write this sale in the Buku Utang. */
  readonly onCredit: boolean;
}

export type CustomerOutcome = 'served' | 'price' | 'stockout' | 'patience' | 'credit';

export interface CustomerLogEntry {
  readonly customerId: EntityId;
  readonly npcId: NpcId | null;
  readonly onCredit: boolean;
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
  /** Stock Pak Darmo ate, drank or gave away, at cost. */
  readonly ownUse: Rupiah;
  /** Sales written in the Buku Utang (included in revenue). */
  readonly creditSales: Rupiah;
  /** Debt repayments received. */
  readonly debtCollected: Rupiah;
  /** Debts let go ("diikhlaskan"); a loss. */
  readonly debtForgiven: Rupiah;
  /** Personal spending: meals bought and medicine after fainting. */
  readonly personal: Rupiah;
  /** Rent paid to Haji Rohman. */
  readonly rent: Rupiah;
  /** UKT sent for Raka (personal, not the warung's). */
  readonly tuition: Rupiah;
  /** Put into the celengan. */
  readonly jarIn: Rupiah;
  /** Spent on upgrades and the kiosk (an investment, not a cost of the day). */
  readonly investment: Rupiah;
  /** Money received as mission rewards, daily check-in gifts and Adu Laris prizes. */
  readonly rewards: Rupiah;
  /** Wages from side jobs and fish sold to the warung nasi. */
  readonly sideIncome: Rupiah;
  /** Supplier cost of goods a thief took. */
  readonly stolen: Rupiah;
  readonly served: number;
  readonly starsTotal: number;
  /** Sales rated five stars. */
  readonly fiveStars: number;
  /** Chats with residents. */
  readonly talks: number;
  readonly gifts: number;
  readonly sweeps: number;
  /** Fish caught. */
  readonly fish: number;
  /** Side jobs done. */
  readonly jobs: number;
  /** Village gatherings joined. */
  readonly joined: number;
  readonly rejectedPrice: number;
  readonly rejectedStockout: number;
  readonly rejectedPatience: number;
  readonly repStart: number;
}

/** Running totals of every day counter; tasks measure progress against a snapshot of these. */
export type Totals = Readonly<Record<Exclude<keyof DayStats, 'repStart'>, number>>;

export interface DayReport extends DayStats {
  readonly day: DayIndex;
  readonly repEnd: number;
  readonly profit: Rupiah;
  readonly bestSeller: ItemId | null;
}

export interface ItemStats {
  readonly sold: number;
  readonly revenue: Rupiah;
  readonly cogs: Rupiah;
}

export interface StatsState {
  readonly today: DayStats;
  /** Every finished day added up; today is not included until the day ends. */
  readonly lifetime: Totals;
  /** Units sold today per item, for the day's best seller. */
  readonly todayItems: Readonly<Partial<Record<ItemId, number>>>;
  /** Most recent days last. */
  readonly days: readonly DayReport[];
  readonly items: Readonly<Partial<Record<ItemId, ItemStats>>>;
  /** Most recent customers last. */
  readonly customerLog: readonly CustomerLogEntry[];
}

export interface NpcState {
  readonly pos: Vec2;
  readonly facing: number;
  readonly path: readonly Vec2[];
  readonly pathIdx: number;
  /** The schedule spot they are at, or walking to. */
  readonly at: ScheduleSpot;
  readonly activity: ActivityId;
  /** Inside a building: hidden and can't be talked to. */
  readonly indoors: boolean;
  /** Too busy to shop right now. */
  readonly busy: boolean;
  /** 0..100. */
  readonly affinity: number;
  readonly talks: number;
  readonly lastTalkDay: DayIndex | null;
  /** Game time of the latest chat, for "talk to" goals. */
  readonly lastTalkAt: GameSec | null;
  readonly lastGiftDay: DayIndex | null;
  readonly lastShopDay: DayIndex | null;
  readonly lastAskDay: DayIndex | null;
  /** Dialogue node of today's chat, kept until an answer is chosen. */
  readonly openNode: string | null;
  readonly lastNode: string | null;
  /** Currently a customer at the warung (drawn as the customer, not here). */
  readonly shopping: boolean;
  /** Total debt Pak Darmo has let go for them. */
  readonly forgiven: Rupiah;
  /** A regular after their side-story: drops by twice as often. */
  readonly loyal: boolean;
}

export type CatMode = 'idle' | 'walking' | 'nap';

export interface CatState {
  readonly pos: Vec2;
  readonly facing: number;
  readonly mode: CatMode;
  readonly path: readonly Vec2[];
  readonly pathIdx: number;
  /** Index into CAT_SPOTS of where Belang is or is heading. */
  readonly spot: number;
  /** Real seconds left before wandering on. */
  readonly idle: number;
  readonly pettedDay: DayIndex | null;
}

export interface DebtEntry {
  readonly id: EntityId;
  readonly npcId: NpcId;
  readonly lines: readonly OrderLine[];
  readonly amount: Rupiah;
  readonly remaining: Rupiah;
  readonly createdDay: DayIndex;
  readonly promisedDay: DayIndex;
  /** Times Pak Darmo has asked for it. */
  readonly asks: number;
}

export interface SettledDebt {
  readonly npcId: NpcId;
  readonly amount: Rupiah;
  readonly day: DayIndex;
  readonly how: 'paid' | 'forgiven';
}

/** Progress towards a goal is measured from this moment and these totals. */
export interface Since {
  readonly at: GameSec;
  readonly base: Totals;
}

export interface ProgressionState {
  readonly level: number;
  /** When the current level was reached; its tasks count from here. */
  readonly since: Since;
  readonly upgrades: readonly UpgradeId[];
  /** Percent off an upgrade, won in a side-story. */
  readonly discounts: Readonly<Partial<Record<UpgradeId, number>>>;
  readonly perks: readonly Perk[];
  readonly kioskOwned: boolean;
  /** The "all tasks done" toast was shown for the current level. */
  readonly readyNoted: boolean;
}

export interface TuitionPayment {
  readonly semester: number;
  readonly day: DayIndex;
  readonly amount: Rupiah;
  /** Paid after the due day. */
  readonly late: boolean;
  /** Part of it was lent by the koperasi. */
  readonly coop: boolean;
}

export interface BillsState {
  /** Rent due to Haji Rohman and not yet paid. */
  readonly rentOwed: Rupiah;
  /** Due days in a row that passed with rent unpaid. */
  readonly rentLate: number;
  /** Next semester whose UKT is to be paid; TUITION.semesters + 1 once all are paid. */
  readonly semester: number;
  readonly tuitionPaid: readonly TuitionPayment[];
  /** What is owed to the koperasi, interest included. */
  readonly coopLoan: Rupiah;
}

export interface MessageEntry {
  readonly id: MessageId;
  readonly from: Sender;
  readonly day: DayIndex;
  readonly tone: Tone;
  readonly read: boolean;
}

export interface StoryState {
  /** A scene waiting to be shown, with its variant. */
  readonly pending: { readonly beat: BeatId; readonly variant: Variant } | null;
  readonly seen: readonly BeatId[];
  /** Oldest first. */
  readonly messages: readonly MessageEntry[];
  /** The ending was shown after the game was won. */
  readonly endingSeen: boolean;
}

export interface MissionProgress {
  /** Index of the current step. */
  readonly step: number;
  /** The current step counts from here. */
  readonly since: Since;
}

export interface MissionsState {
  readonly active: Readonly<Partial<Record<MissionId, MissionProgress>>>;
  readonly done: readonly MissionId[];
  /** Today's daily tasks and which of them are done. */
  readonly daily: {
    readonly day: DayIndex;
    readonly ids: readonly MissionId[];
    readonly done: readonly MissionId[];
  };
}

/** A random event that lasts a while (a power cut). */
export interface ActiveEvent {
  readonly id: RandomEventId;
  readonly until: GameSec;
}

/** Banjir: the water is coming; the low goods are lost unless lifted in time. */
export interface FloodState {
  readonly deadline: GameSec;
  readonly lifted: boolean;
}

export interface WorldState {
  readonly weather: WeatherState;
  readonly events: readonly ActiveEvent[];
  /** First day each random event may happen again. */
  readonly cooldowns: Readonly<Partial<Record<RandomEventId, DayIndex>>>;
  readonly flood: FloodState | null;
  /** Gatherings joined today. */
  readonly joined: { readonly day: DayIndex; readonly ids: readonly CalendarEventId[] };
  /** Side jobs done today. */
  readonly jobsDone: { readonly day: DayIndex; readonly ids: readonly SideJobId[] };
  /** Gets up at 03:00 for sahur during Ramadan. */
  readonly sahur: boolean;
}

/** The daily check-in calendar, keyed on the real date (D-14). */
export interface RewardsState {
  /** Real date of the last check-in, `YYYY-MM-DD`. */
  readonly lastClaim: string | null;
  /** Days in a row, counted on the 30-day calendar. */
  readonly streak: number;
}

/** One finished Adu Laris sprint. */
export interface SprintResult {
  readonly day: DayIndex;
  readonly score: number;
  /** 1 = beat all three rivals. */
  readonly rank: number;
  readonly prize: Rupiah;
}

export interface AduLarisState {
  /** Today's or the last sprint (once a game day). */
  readonly last: SprintResult | null;
  /** Week the best score belongs to. */
  readonly week: number;
  readonly weekBest: number;
  /** Weeks Pak Darmo won the title. */
  readonly titles: readonly number[];
}

/** The guided first day: the step being taught, or how it ended. */
export type TutorialState =
  | {
      readonly status: 'active';
      readonly step: TutorialStep;
      /** Counts for the current step start here. */
      readonly since: Since;
      /** Day the current step started on. */
      readonly day: DayIndex;
    }
  | { readonly status: 'done' | 'skipped' };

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
  readonly npcs: Readonly<Record<NpcId, NpcState>>;
  readonly cat: CatState;
  readonly debts: readonly DebtEntry[];
  /** Most recent last. */
  readonly debtHistory: readonly SettledDebt[];
  /** 0..100; not money, so fractions are fine. */
  readonly reputation: number;
  readonly world: WorldState;
  readonly stats: StatsState;
  readonly progression: ProgressionState;
  readonly bills: BillsState;
  readonly story: StoryState;
  readonly missions: MissionsState;
  readonly rewards: RewardsState;
  readonly aduLaris: AduLarisState;
  readonly tutorial: TutorialState;
  /** Eight semesters paid and the kiosk owned (D-24); play goes on afterwards. */
  readonly won: boolean;
}

export function emptyDayStats(repStart: number): DayStats {
  return {
    revenue: 0,
    cogs: 0,
    fees: 0,
    spoiled: 0,
    changeLost: 0,
    restock: 0,
    ownUse: 0,
    creditSales: 0,
    debtCollected: 0,
    debtForgiven: 0,
    personal: 0,
    rent: 0,
    tuition: 0,
    jarIn: 0,
    investment: 0,
    rewards: 0,
    sideIncome: 0,
    stolen: 0,
    served: 0,
    starsTotal: 0,
    fiveStars: 0,
    talks: 0,
    gifts: 0,
    sweeps: 0,
    fish: 0,
    jobs: 0,
    joined: 0,
    rejectedPrice: 0,
    rejectedStockout: 0,
    rejectedPatience: 0,
    repStart,
  };
}

/** All-zero totals. */
export function emptyTotals(): Totals {
  const counters: Partial<Record<keyof Totals, number>> = {};
  for (const key of Object.keys(emptyDayStats(0)) as (keyof DayStats)[]) {
    if (key !== 'repStart') counters[key] = 0;
  }
  return counters as Totals;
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
    player: {
      pos: HOME_SPAWN,
      facing: HOME_FACING,
      teleportSeq: 0,
      activity: 'free',
      needs: NEEDS.start,
      restUntil: null,
      away: null,
      fishing: null,
      pantry: {},
      cosmetics: [],
      outfit: null,
    },
    wallet: {
      savings: ECONOMY.startSavings,
      drawer: ECONOMY.startDrawer,
      exchangeUsedDay: null,
      jar: 0,
      digital: 0,
    },
    shop: {
      open: false,
      prices: Object.fromEntries(ITEM_LIST.map((i) => [i.id, i.refPrice])) as Record<
        ItemId,
        Rupiah
      >,
      shelf: starterShelf(),
      dust: 0,
      unlocked: [],
    },
    market: {
      week: 0,
      categoryMult: Object.fromEntries(CATEGORIES.map((c) => [c, 1])) as Record<Category, number>,
      spikes: [],
    },
    orders: [],
    courier: null,
    boxes: [],
    customers: [],
    checkout: null,
    npcs: initialNpcs({ t: dayStartTime(1), day: 1 }),
    cat: initialCat(),
    debts: [],
    debtHistory: [],
    reputation: REPUTATION.start,
    world: {
      weather: { current: WEATHER.firstDay, plan: firstDayPlan },
      events: [],
      cooldowns: {},
      flood: null,
      joined: { day: 1, ids: [] },
      jobsDone: { day: 1, ids: [] },
      sahur: false,
    },
    stats: {
      today: emptyDayStats(REPUTATION.start),
      lifetime: emptyTotals(),
      todayItems: {},
      days: [],
      items: {},
      customerLog: [],
    },
    progression: {
      level: PROGRESSION.startLevel,
      since: { at: dayStartTime(1), base: emptyTotals() },
      upgrades: [],
      discounts: {},
      perks: [],
      kioskOwned: false,
      readyNoted: false,
    },
    bills: { rentOwed: 0, rentLate: 0, semester: 1, tuitionPaid: [], coopLoan: 0 },
    story: {
      pending: null,
      seen: [],
      messages: [{ id: 'intro', from: 'raka', day: 1, tone: 'warm', read: false }],
      endingSeen: false,
    },
    missions: {
      active: {},
      done: [],
      daily: { day: 1, ids: pickDailies(seed >>> 0, 1), done: [] },
    },
    rewards: { lastClaim: null, streak: 0 },
    aduLaris: { last: null, week: 0, weekBest: 0, titles: [] },
    tutorial: {
      status: 'active',
      step: 'order',
      since: { at: dayStartTime(1), base: emptyTotals() },
      day: 1,
    },
    won: false,
  };
}
