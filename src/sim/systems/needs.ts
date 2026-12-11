import { NEEDS } from '../../config/game';
import { FOOD, NEED_IDS, type FoodEffect, type NeedId } from '../../content/food';
import type { ItemId } from '../../content/items';
import { buildingAt } from '../../content/village';
import { refuse, toast, type SimEvent, type SimResult } from '../events';
import { pay } from '../money';
import type { GameState, Needs } from '../state';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE, secondsIntoDay } from '../time';
import { takeUnits, unitsOf } from './inventory';
import { computeModifiers } from './modifiers';
import { addToday } from './stats';

const clampNeed = (n: number): number => Math.min(100, Math.max(0, n));
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** Adds what a meal, drink, rest or a pet cat gives, capped at 100. */
export function restore(state: GameState, effect: FoodEffect): GameState {
  const needs: Record<NeedId, number> = { ...state.player.needs };
  for (const id of NEED_IDS) needs[id] = round2(clampNeed(needs[id] + (effect[id] ?? 0)));
  return { ...state, player: { ...state.player, needs } };
}

export const isLow = (needs: Needs, id: NeedId): boolean => needs[id] < NEEDS.low;

/** Any need below the low mark: Pak Darmo walks slower and his hands wobble. */
export const anyLow = (needs: Needs): boolean => NEED_IDS.some((id) => isLow(needs, id));

/**
 * Decay per game hour right now: faster at the counter (less with a kipas),
 * Energi faster still on an empty stomach.
 */
export function decayRates(state: GameState): Needs {
  const { needs, activity } = state.player;
  const work =
    activity === 'counter' ? NEEDS.counterMult * computeModifiers(state).counterDecayMult : 1;
  const empty = needs.lapar <= 0 || needs.haus <= 0 ? NEEDS.emptyMult : 1;
  const resting = activity === 'resting';
  return {
    energi: resting ? -NEEDS.restPerHour : NEEDS.decayPerHour.energi * work * empty,
    lapar: NEEDS.decayPerHour.lapar * work,
    haus: NEEDS.decayPerHour.haus * work,
  };
}

/**
 * Wears Pak Darmo down as the game clock runs, warns once when a need drops
 * below the low mark, and ends a rest when its time is up.
 */
export function updateNeeds(state: GameState, gameDtSec: number): SimResult {
  const hours = gameDtSec / SECONDS_PER_HOUR;
  const rates = decayRates(state);
  const before = state.player.needs;
  const needs: Record<NeedId, number> = { ...before };
  const events: SimEvent[] = [];
  for (const id of NEED_IDS) {
    needs[id] = round2(clampNeed(before[id] - rates[id] * hours));
    if (!isLow(before, id) && isLow(needs, id)) events.push(toast(`toast.needs.${id}`, 'warn'));
  }
  let player = { ...state.player, needs };
  const { restUntil } = player;
  if (player.activity === 'resting' && restUntil !== null && state.clock.t >= restUntil) {
    player = { ...player, activity: 'free', restUntil: null };
    events.push(toast('toast.rest.done', 'good'));
  }
  return { state: { ...state, player }, events };
}

export const fainted = (state: GameState): boolean => state.player.needs.energi <= 0;

// ---------------------------------------------------------------------------
// Looking after himself

/** Eating from his own shelf happens at the warung or at home, not in the street. */
export function canEatHere(state: GameState): boolean {
  const here = buildingAt(state.player.pos)?.id;
  return here === 'warung' || here === 'rumahDarmo';
}

/** Units of an item free to eat: on the shelf and not already in a customer's kresek. */
export function spareUnits(state: GameState, itemId: ItemId): number {
  return unitsOf(state.shop.shelf, itemId) - (state.checkout?.bag[itemId] ?? 0);
}

/** Eats or drinks one unit of his own stock; its cost goes on the sheet as own use. */
export function eatFromStock(state: GameState, itemId: ItemId): SimResult {
  const effect = FOOD[itemId];
  if (!effect) return refuse(state, 'toast.eat.notEdible');
  if (!canEatHere(state)) return refuse(state, 'toast.eat.notHere');
  if (spareUnits(state, itemId) <= 0) return refuse(state, 'toast.eat.none');
  const taken = takeUnits(state.shop.shelf, itemId, 1);
  if (!taken) return refuse(state, 'toast.eat.none');
  const fed = restore({ ...state, shop: { ...state.shop, shelf: taken.shelf } }, effect);
  return {
    state: addToday(fed, { ownUse: taken.cost }),
    events: [toast('toast.eat.done', 'good', { itemId })],
  };
}

export function mealOpen(state: GameState): boolean {
  const hour = (secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;
  return hour >= NEEDS.meal.openHour && hour < NEEDS.meal.closeHour;
}

/** A plate of nasi at Teh Imas's warung nasi, paid from his own money. */
export function buyMeal(state: GameState): SimResult {
  if (!mealOpen(state)) return refuse(state, 'toast.meal.closed');
  const paid = pay(state.wallet, NEEDS.meal.price);
  if (!paid) return refuse(state, 'toast.meal.broke');
  const fed = restore(
    { ...state, wallet: { ...state.wallet, savings: paid.savings, drawer: paid.drawer } },
    { lapar: NEEDS.meal.lapar, haus: NEEDS.meal.haus },
  );
  return {
    state: addToday(fed, { personal: NEEDS.meal.price }),
    events: [toast('toast.meal.bought', 'good', { amount: NEEDS.meal.price })],
  };
}

/** Lies down on a bale-bale: the clock runs fast while Energi comes back. */
export function startRest(state: GameState): SimResult {
  if (state.player.activity !== 'free') return { state, events: [] };
  return {
    state: {
      ...state,
      player: {
        ...state.player,
        activity: 'resting',
        restUntil: state.clock.t + NEEDS.restMinutes * SECONDS_PER_MINUTE,
      },
    },
    events: [toast('toast.rest.start', 'info')],
  };
}

export function stopRest(state: GameState): SimResult {
  if (state.player.activity !== 'resting') return { state, events: [] };
  return {
    state: { ...state, player: { ...state.player, activity: 'free', restUntil: null } },
    events: [],
  };
}
