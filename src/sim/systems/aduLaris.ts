import { ADU_LARIS } from '../../config/game';
import { refuse, toast, type SimResult } from '../events';
import { createRng, deriveSeed } from '../rng';
import type { DayIndex, GameState } from '../state';
import { weekOf } from './market';
import { addToday } from './stats';

export const RIVAL_IDS = ['buTati', 'mangDadang', 'tehRina'] as const;
export type RivalId = (typeof RIVAL_IDS)[number];

export interface Rival {
  readonly id: RivalId;
  readonly score: number;
}

/**
 * Where the other warungs' scores come from (D-13). Today they are simulated
 * from the seed; a real leaderboard could implement this interface instead.
 */
export interface RivalProvider {
  rivals(seed: number, day: DayIndex, level: number): readonly Rival[];
}

const RIVAL_STREAM = 0xad0;

export const simulatedRivals: RivalProvider = {
  rivals(seed, day, level) {
    const rng = createRng(deriveSeed(seed, RIVAL_STREAM, day));
    const base = ADU_LARIS.rivalBase + ADU_LARIS.rivalPerLevel * level;
    return RIVAL_IDS.map((id) => ({
      id,
      score: Math.round(base * (1 + ADU_LARIS.rivalSpread * (2 * rng.next() - 1))),
    }));
  },
};

/** Score of a sprint: customers served times their average stars (brief §8). */
export function sprintScore(served: number, avgStars: number): number {
  const n = Number.isFinite(served)
    ? Math.min(ADU_LARIS.maxServed, Math.max(0, Math.floor(served)))
    : 0;
  if (n === 0) return 0;
  const stars = Number.isFinite(avgStars) ? Math.min(5, Math.max(1, avgStars)) : 1;
  return Math.round(n * stars);
}

export const sprintedToday = (state: GameState): boolean =>
  state.aduLaris.last?.day === state.clock.day;

/**
 * Takes the sprint's result from the mini-game, ranks it against the rivals
 * and pays the prize into savings. A weekly title goes to a first place that
 * is the best score of the week.
 */
export function finishAduLaris(
  state: GameState,
  served: number,
  avgStars: number,
  provider: RivalProvider = simulatedRivals,
): SimResult {
  if (sprintedToday(state)) return refuse(state, 'toast.aduLaris.done');
  const day = state.clock.day;
  const score = sprintScore(served, avgStars);
  const rivals = provider.rivals(state.seed, day, state.progression.level);
  const rank = 1 + rivals.filter((r) => r.score > score).length;
  const prize = ADU_LARIS.prizes[rank - 1] ?? 0;
  const week = weekOf(day);
  const best = week === state.aduLaris.week ? state.aduLaris.weekBest : 0;
  const titled = rank === 1 && !state.aduLaris.titles.includes(week);
  const next: GameState = {
    ...state,
    wallet: { ...state.wallet, savings: state.wallet.savings + prize },
    aduLaris: {
      last: { day, score, rank, prize },
      week,
      weekBest: Math.max(best, score),
      titles: titled ? [...state.aduLaris.titles, week] : state.aduLaris.titles,
    },
  };
  return {
    state: addToday(next, { rewards: prize }),
    events: [toast('toast.aduLaris.result', rank === 1 ? 'good' : 'info', { rank, amount: prize })],
  };
}
