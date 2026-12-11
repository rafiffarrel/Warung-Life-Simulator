import { DUST, PROGRESSION, TUITION } from '../../../config/game';
import { dialogueNode } from '../../../content/dialogue';
import { FOOD, type NeedId } from '../../../content/food';
import { ITEM_LIST, ITEMS, type ItemId } from '../../../content/items';
import { levelDef } from '../../../content/levels';
import { NPC_IDS, NPCS, type NpcId } from '../../../content/npcs';
import { UPGRADE_LIST, UPGRADES, type UpgradeId } from '../../../content/upgrades';
import { COUNTER_FACING, COUNTER_SPOT, LANDLORD_SPOT } from '../../../content/village';
import type { Action } from '../../actions';
import { denomList, denomTotal, makeChange, walletTotal, type DenomCounts } from '../../money';
import type { GameState, OrderLine, Vec2 } from '../../state';
import { tuitionDueDay, tuitionFor, tuitionOpen } from '../../systems/bills';
import { orderTotal } from '../../systems/customers';
import { roomFor, shelfCapacity, slotsFor, slotsUsed, unitsOf } from '../../systems/inventory';
import { isDigitalSellable, quoteOrder, stockableItems } from '../../systems/market';
import { owns } from '../../systems/modifiers';
import { mealOpen, spareUnits } from '../../systems/needs';
import { atMaxLevel, levelReady, upgradePrice } from '../../systems/progression';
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
  const incoming = stockableItems(state).reduce(
    (sum, item) =>
      sum +
      slotsFor(item.id, stockPipeline(state, item.id)) -
      slotsFor(item.id, unitsOf(state.shop.shelf, item.id)),
    0,
  );
  let spare = shelfCapacity(state) - slotsUsed(state.shop.shelf) - incoming;
  const packs: Partial<Record<ItemId, number>> = {};
  const items = stockableItems(state);
  // First one pack of everything that is missing, so the range stays wide; then up to target.
  for (const pass of ['range', 'depth'] as const) {
    for (const item of items) {
      const have = stockPipeline(state, item.id) + (packs[item.id] ?? 0) * item.packSize;
      const want = pass === 'range' ? item.packSize : targetPacks(item.id) * item.packSize;
      const add = Math.min(
        Math.ceil((want - have) / item.packSize),
        Math.floor(spare / item.shelfSlots),
      );
      if (add <= 0) continue;
      spare -= add * item.shelfSlots;
      packs[item.id] = (packs[item.id] ?? 0) + add;
    }
  }
  return items.flatMap((item) => {
    const qty = packs[item.id] ?? 0;
    return qty > 0 ? [{ itemId: item.id, qty }] : [];
  });
}

/** Drops the least important lines (last first) until the order can be paid for. */
export function affordable(state: GameState, lines: readonly OrderLine[]): OrderLine[] {
  const kept = [...lines];
  while (kept.length > 0 && quoteOrder(state, kept, 'kurir').problem !== null) kept.pop();
  return kept;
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
  if (customer.digital) {
    return [
      { type: 'checkout/digitalSend', input: customer.digital.number },
      { type: 'checkout/confirm' },
    ];
  }
  const actions: Action[] = customer.order.map((line) => ({
    type: 'checkout/bagAdd',
    itemId: line.itemId,
    qty: line.qty,
  }));
  if (session.onCredit || customer.qris) return [...actions, { type: 'checkout/confirm' }];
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
 * bale-bale when tired, leaving the counter for it if need be (a nap ends by itself).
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
  if (needs.energi < 30 && activity === 'counter') {
    actions.push({ type: 'counter/leave' }, { type: 'player/rest' });
  }
  return actions;
}

/** Cash the bot keeps back from upgrades: about two nights of restocking. */
const BUFFER = 400_000;
/** Chats a day when the level asks for talks. */
const TALKS_PER_DAY = 4;
const SHELF_UPGRADES: readonly UpgradeId[] = ['rak_1', 'rak_2', 'rak_3'];
/** Prepaid balance the bot keeps for pulsa and token sales. */
const DIGITAL_FLOAT = 150_000;

const goTo = (pos: Vec2): Action => ({ type: 'player/setPosition', pos, facing: COUNTER_FACING });

/** Saving up for this semester's UKT: the reserve grows as the due day nears. */
function tuitionReserve(state: GameState): number {
  if (state.bills.semester > TUITION.semesters) return 0;
  const start = tuitionDueDay(state.bills.semester - 1);
  const into = Math.min(1, Math.max(0, (state.clock.day - start) / TUITION.everyDays));
  return Math.max(0, tuitionFor(state.bills.semester) * into - state.wallet.jar);
}

/** The upgrade the level's tasks ask for, then more shelf space, then the rest in price order. */
function wantedUpgrade(state: GameState): UpgradeId | null {
  const { level } = state.progression;
  const asked = levelDef(level).tasks.flatMap((t) =>
    t.kind === 'ownUpgrade' ? [t.upgradeId] : [],
  );
  const rest = [...UPGRADE_LIST].sort((a, b) => a.cost - b.cost).map((u) => u.id);
  const wanted = [...asked, ...SHELF_UPGRADES, ...rest];
  return wanted.find((id) => !owns(state, id) && UPGRADES[id].level <= level) ?? null;
}

/** After closing: move up a level, send the UKT, pay rent at Haji Rohman's door, renovate. */
export function manageWarung(state: GameState): Action[] {
  const actions: Action[] = [];
  if (levelReady(state)) actions.push({ type: 'level/up' });
  const money = walletTotal(state.wallet);
  if (tuitionOpen(state)) {
    const due = state.clock.day >= tuitionDueDay(state.bills.semester);
    const need = tuitionFor(state.bills.semester) - state.wallet.jar;
    if (money >= need + (due ? 0 : BUFFER)) actions.push({ type: 'tuition/pay' });
  }
  if (state.bills.rentOwed > 0 && money >= state.bills.rentOwed) {
    actions.push(goTo(LANDLORD_SPOT), { type: 'rent/pay' }, goTo(COUNTER_SPOT));
  }
  const wanted = wantedUpgrade(state);
  const spare = money - state.bills.rentOwed - BUFFER - tuitionReserve(state);
  if (ITEM_LIST.some((i) => isDigitalSellable(i, state)) && state.wallet.digital < DIGITAL_FLOAT) {
    actions.push({ type: 'digital/topUp', amount: DIGITAL_FLOAT });
  }
  if (wanted && spare >= upgradePrice(state, wanted)) {
    actions.push({ type: 'upgrade/buy', upgradeId: wanted });
  }
  if (atMaxLevel(state) && !state.progression.kioskOwned && spare >= PROGRESSION.kioskPrice) {
    actions.push(goTo(LANDLORD_SPOT), { type: 'kiosk/buy' }, goTo(COUNTER_SPOT));
  }
  return actions;
}

/** Whom the level wants Pak Darmo to be friends with, if anyone. */
function friendGoal(state: GameState): NpcId | null {
  const task = levelDef(state.progression.level).tasks.find((t) => t.kind === 'affinity');
  return task?.kind === 'affinity' ? task.npcId : null;
}

const wantsSocial = (state: GameState): boolean =>
  levelDef(state.progression.level).tasks.some(
    (t) => t.kind === 'talks' || t.kind === 'gifts' || t.kind === 'affinity',
  );

/**
 * A walk round the kampung in a quiet moment: chats with residents who are
 * out (the friend the level asks for first), with a gift when the level wants
 * gifts or friendship, and answers any open question kindly.
 */
export function socialise(state: GameState): Action[] {
  const actions: Action[] = [];
  for (const id of NPC_IDS) {
    const node = state.npcs[id].openNode ? dialogueNode(state.npcs[id].openNode ?? '') : null;
    const best = (node?.choices ?? [])
      .map((c, i) => [c.affinity, i] as const)
      .sort((a, b) => b[0] - a[0])[0];
    if (best) actions.push({ type: 'npc/choose', npcId: id, choice: best[1] });
  }
  if (!wantsSocial(state) || state.player.activity !== 'free') return actions;
  if (state.customers.some((c) => c.phase === 'atCounter')) return actions;
  if (state.stats.today.talks >= TALKS_PER_DAY) return actions;
  const friend = friendGoal(state);
  const out = (id: NpcId): boolean =>
    !state.npcs[id].indoors &&
    !state.npcs[id].shopping &&
    state.npcs[id].lastTalkDay !== state.clock.day;
  const who = friend && out(friend) ? friend : NPC_IDS.find(out);
  if (!who) return actions;
  const at = state.npcs[who].pos;
  actions.push(goTo({ x: at.x + 0.8, z: at.z }), { type: 'npc/talk', npcId: who });
  const tasks = levelDef(state.progression.level).tasks;
  const giving = tasks.some((t) => t.kind === 'gifts') || who === friend;
  const gift = stockableItems(state).find((i) => spareUnits(state, i.id) > 2);
  if (giving && gift && state.npcs[who].lastGiftDay !== state.clock.day) {
    actions.push({ type: 'npc/gift', npcId: who, itemId: gift.id });
  }
  actions.push(goTo(COUNTER_SPOT));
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

    if (hour >= 13 && hour < 17) actions.push(...socialise(state));
    if (hour >= options.closeHour) actions.push(...manageWarung(state));

    if (hour >= options.orderHour && state.orders.length === 0) {
      const lines = affordable(state, restockLines(state));
      if (lines.length > 0) actions.push({ type: 'market/order', lines, method: 'kurir' });
    }
    if (hour >= options.sleepHour) actions.push({ type: 'player/sleep' });
    return actions;
  };
}
