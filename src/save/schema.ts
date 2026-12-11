/**
 * The save file (brief §9, plan §4.6) and its hand-written guard. The guard
 * checks the state's shape against a fresh game and the rules every save
 * keeps: whole Rupiah, no negative money, values inside their ranges.
 */
import { NEED_IDS } from '../content/food';
import { ITEM_IDS } from '../content/items';
import { DENOMS } from '../sim/money';
import { createInitialState, type GameState } from '../sim/state';

export const SAVE_VERSION = 1;

export interface SaveFileV1 {
  readonly version: 1;
  /** ISO time the game was started. */
  readonly createdAt: string;
  /** ISO time of this save. */
  readonly updatedAt: string;
  readonly seed: number;
  readonly state: GameState;
}

/** The current save format. */
export type SaveFile = SaveFileV1;

export function makeSaveFile(state: GameState, createdAt: string, now: Date): SaveFile {
  return { version: 1, createdAt, updatedAt: now.toISOString(), seed: state.seed, state };
}

type Json = Record<string, unknown>;

const isObject = (x: unknown): x is Json =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

const isWhole = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;

const isUint32 = (x: unknown): boolean => isWhole(x) && x <= 0xffffffff;

const inRange = (x: unknown, min: number, max: number): boolean =>
  typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;

const isDate = (x: unknown): boolean => typeof x === 'string' && !Number.isNaN(Date.parse(x));

/** Parts of the state that are records keyed by whatever happened in the game, or unions. */
const OPEN_SHAPES: ReadonlySet<string> = new Set([
  'tutorial',
  'player.pantry',
  'shop.shelf',
  'stats.todayItems',
  'stats.items',
  'world.cooldowns',
  'progression.discounts',
  'missions.active',
]);

/**
 * Whether `value` has the same kind of thing as `template` at each key, two
 * levels deep. A `null` in the template stands for an optional value.
 */
function sameShape(template: unknown, value: unknown, path: string, depth: number): boolean {
  if (value === undefined) return false;
  if (template === null) return true;
  if (Array.isArray(template)) return Array.isArray(value);
  if (!isObject(template)) return typeof value === typeof template;
  if (!isObject(value)) return false;
  if (depth === 0 || OPEN_SHAPES.has(path)) return true;
  return Object.entries(template).every(([key, inner]) =>
    sameShape(inner, value[key], path ? `${path}.${key}` : key, depth - 1),
  );
}

const TEMPLATE = createInitialState(1);

function moneyValid(state: Json): boolean {
  const wallet = state.wallet as Json;
  const bills = state.bills as Json;
  const drawer = wallet.drawer as Json;
  return (
    isWhole(wallet.savings) &&
    isWhole(wallet.jar) &&
    isWhole(wallet.digital) &&
    isWhole(bills.rentOwed) &&
    isWhole(bills.coopLoan) &&
    DENOMS.every((d) => isWhole(drawer[d]))
  );
}

function shopValid(state: Json): boolean {
  const shop = state.shop as Json;
  const prices = shop.prices as Json;
  const shelf = shop.shelf as Json;
  return ITEM_IDS.every((id) => {
    const batches = shelf[id];
    const pricesOk = isWhole(prices[id]) && prices[id] > 0;
    if (batches === undefined) return pricesOk;
    return (
      pricesOk &&
      Array.isArray(batches) &&
      batches.every((b) => isObject(b) && isWhole(b.qty) && b.qty > 0 && isWhole(b.cost))
    );
  });
}

function playerValid(state: Json): boolean {
  const player = state.player as Json;
  const pos = player.pos as Json;
  const needs = player.needs as Json;
  return (
    Number.isFinite(pos.x) &&
    Number.isFinite(pos.z) &&
    NEED_IDS.every((need) => inRange(needs[need], 0, 100))
  );
}

/** Hand-written guard for a whole game state (no schema library, brief §9). */
export function isGameState(x: unknown): x is GameState {
  if (!isObject(x) || x.v !== 1) return false;
  if (!sameShape(TEMPLATE, x, '', 2)) return false;
  const clock = x.clock as Json;
  return (
    isUint32(x.seed) &&
    isUint32(x.rng) &&
    isWhole(x.nextId) &&
    isWhole(clock.t) &&
    isWhole(clock.day) &&
    clock.day >= 1 &&
    inRange(x.reputation, 0, 100) &&
    moneyValid(x) &&
    shopValid(x) &&
    playerValid(x)
  );
}

export function isSaveFileV1(x: unknown): x is SaveFileV1 {
  return (
    isObject(x) &&
    x.version === 1 &&
    isDate(x.createdAt) &&
    isDate(x.updatedAt) &&
    isUint32(x.seed) &&
    isGameState(x.state) &&
    x.state.seed === x.seed
  );
}
