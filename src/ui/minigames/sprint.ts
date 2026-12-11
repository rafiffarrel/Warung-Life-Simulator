/**
 * The Adu Laris sprint (brief §8): one minute of customers at a counter with
 * six goods. Each wants one to three of them; tapping the right ones serves
 * them, and the quicker and cleaner, the more stars. Only the totals go to
 * the sim. Pure, so it can be tested.
 */
import { ADU_LARIS, MINIGAMES } from '../../config/game';
import type { ItemId } from '../../content/items';
import type { Random } from './reel';

const S = MINIGAMES.sprint;

/** What is on the sprint counter: everyday goods with easy-to-tell icons. */
export const SPRINT_GOODS: readonly ItemId[] = [
  'mi_instan_goreng',
  'telur',
  'kopi_sachet',
  'air_mineral',
  'roti',
  'sabun_mandi',
];

export interface SprintCustomer {
  readonly wants: readonly ItemId[];
  readonly bagged: readonly ItemId[];
  /** Seconds since this customer stepped up, and wrong items handed over. */
  readonly waited: number;
  readonly mistakes: number;
}

export interface SprintState {
  readonly time: number;
  /** Null between customers. */
  readonly customer: SprintCustomer | null;
  /** Seconds until the next customer steps up. */
  readonly gap: number;
  readonly served: number;
  readonly stars: number;
}

function newCustomer(random: Random): SprintCustomer {
  const lines = 1 + Math.floor(random() * S.maxLines);
  const pool = [...SPRINT_GOODS];
  const wants: ItemId[] = [];
  for (let i = 0; i < lines; i += 1) {
    const [item] = pool.splice(Math.floor(random() * pool.length), 1);
    if (item) wants.push(item);
  }
  return { wants, bagged: [], waited: 0, mistakes: 0 };
}

export function createSprint(random: Random): SprintState {
  return { time: 0, customer: newCustomer(random), gap: 0, served: 0, stars: 0 };
}

export const sprintDone = (s: SprintState): boolean => s.time >= ADU_LARIS.seconds;

export const secondsLeft = (s: SprintState): number =>
  Math.max(0, Math.ceil(ADU_LARIS.seconds - s.time));

/** Stars a customer would give now: five, less one per few seconds waited and per wrong item. */
export const starsFor = (c: SprintCustomer): number =>
  Math.min(5, Math.max(1, 5 - Math.floor(c.waited / S.starEvery) - c.mistakes));

export function advanceSprint(s: SprintState, dt: number, random: Random): SprintState {
  if (sprintDone(s)) return s;
  const time = Math.min(ADU_LARIS.seconds, s.time + dt);
  if (s.customer) {
    return { ...s, time, customer: { ...s.customer, waited: s.customer.waited + dt } };
  }
  const gap = s.gap - dt;
  return gap > 0 ? { ...s, time, gap } : { ...s, time, gap: 0, customer: newCustomer(random) };
}

/** Hands over an item: right ones go in the bag, a wrong one costs a star. */
export function tapSprint(s: SprintState, itemId: ItemId): { state: SprintState; ok: boolean } {
  const c = s.customer;
  if (!c || sprintDone(s)) return { state: s, ok: false };
  const ok = c.wants.includes(itemId) && !c.bagged.includes(itemId);
  if (!ok) return { state: { ...s, customer: { ...c, mistakes: c.mistakes + 1 } }, ok };
  const bagged = [...c.bagged, itemId];
  if (bagged.length < c.wants.length) return { state: { ...s, customer: { ...c, bagged } }, ok };
  return {
    state: {
      ...s,
      customer: null,
      gap: S.gap,
      served: s.served + 1,
      stars: s.stars + starsFor(c),
    },
    ok,
  };
}

/** What the sim is told when the minute is up. */
export function sprintResult(s: SprintState): { served: number; avgStars: number } {
  return { served: s.served, avgStars: s.served > 0 ? s.stars / s.served : 0 };
}
