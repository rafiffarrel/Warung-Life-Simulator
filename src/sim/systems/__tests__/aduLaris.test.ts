import { describe, expect, it } from 'vitest';
import { ADU_LARIS } from '../../../config/game';
import { bareState } from '../../__tests__/support/fixtures';
import type { GameState } from '../../state';
import {
  RIVAL_IDS,
  finishAduLaris,
  simulatedRivals,
  sprintScore,
  sprintedToday,
  type RivalProvider,
} from '../aduLaris';

/** Rivals with fixed scores, so a test can place the player exactly. */
const fixed = (...scores: number[]): RivalProvider => ({
  rivals: () => RIVAL_IDS.map((id, i) => ({ id, score: scores[i] ?? 0 })),
});

const onDay = (state: GameState, day: number): GameState => ({
  ...state,
  clock: { ...state.clock, day },
});

describe('simulatedRivals', () => {
  it('scores the same rivals the same way for a seed and day', () => {
    const a = simulatedRivals.rivals(1, 3, 2);
    expect(a.map((r) => r.id)).toEqual([...RIVAL_IDS]);
    expect(simulatedRivals.rivals(1, 3, 2)).toEqual(a);
    expect(simulatedRivals.rivals(1, 4, 2)).not.toEqual(a);
  });

  it('keeps scores around the base for the level and grows with it', () => {
    const spread = (level: number): number[] => {
      const scores: number[] = [];
      for (let day = 1; day <= 50; day += 1) {
        scores.push(...simulatedRivals.rivals(7, day, level).map((r) => r.score));
      }
      return scores;
    };
    const base = ADU_LARIS.rivalBase + ADU_LARIS.rivalPerLevel * 1;
    for (const score of spread(1)) {
      expect(score).toBeGreaterThanOrEqual(Math.floor(base * (1 - ADU_LARIS.rivalSpread)));
      expect(score).toBeLessThanOrEqual(Math.ceil(base * (1 + ADU_LARIS.rivalSpread)));
    }
    const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(mean(spread(6))).toBeGreaterThan(mean(spread(1)));
  });
});

describe('sprintScore', () => {
  it('multiplies customers served by their average stars', () => {
    expect(sprintScore(10, 4.5)).toBe(45);
    expect(sprintScore(0, 5)).toBe(0);
  });

  it('clamps to the sprint limits and ignores nonsense', () => {
    expect(sprintScore(999, 5)).toBe(ADU_LARIS.maxServed * 5);
    expect(sprintScore(-3, 5)).toBe(0);
    expect(sprintScore(4.9, 3)).toBe(12);
    expect(sprintScore(4, 9)).toBe(20);
    expect(sprintScore(4, 0)).toBe(4);
    expect(sprintScore(Number.NaN, 4)).toBe(0);
    expect(sprintScore(4, Number.POSITIVE_INFINITY)).toBe(4);
  });
});

describe('finishAduLaris', () => {
  it('ranks the sprint, pays the prize and gives the week title to a winner', () => {
    const start = onDay(bareState(), 3);
    const { state, events } = finishAduLaris(start, 10, 5, fixed(40, 30, 20));
    const prize = ADU_LARIS.prizes[0] ?? 0;
    expect(state.aduLaris.last).toEqual({ day: 3, score: 50, rank: 1, prize });
    expect(state.wallet.savings).toBe(start.wallet.savings + prize);
    expect(state.stats.today.rewards).toBe(prize);
    expect(state.aduLaris.titles).toEqual([0]);
    expect(state.aduLaris.weekBest).toBe(50);
    expect(events).toEqual([
      {
        type: 'toast',
        key: 'toast.aduLaris.result',
        tone: 'good',
        vars: { rank: 1, amount: prize },
      },
    ]);
  });

  it('places behind every rival with a higher score', () => {
    const { state, events } = finishAduLaris(bareState(), 5, 4, fixed(40, 30, 10));
    expect(state.aduLaris.last?.rank).toBe(3);
    expect(state.aduLaris.last?.prize).toBe(ADU_LARIS.prizes[2]);
    expect(state.aduLaris.titles).toEqual([]);
    expect(events[0]).toMatchObject({ tone: 'info', vars: { rank: 3 } });
    const last = finishAduLaris(bareState(), 0, 0, fixed(40, 30, 10)).state.aduLaris.last;
    expect(last?.rank).toBe(4);
  });

  it('runs once a day', () => {
    const once = finishAduLaris(bareState(), 10, 5, fixed(1, 1, 1)).state;
    expect(sprintedToday(once)).toBe(true);
    expect(finishAduLaris(once, 10, 5).events[0]).toMatchObject({ key: 'toast.aduLaris.done' });
    expect(sprintedToday(onDay(once, 2))).toBe(false);
  });

  it('keeps the best score of the week and starts over in a new week', () => {
    const first = finishAduLaris(onDay(bareState(), 1), 10, 5, fixed(99, 99, 99)).state;
    const second = finishAduLaris(onDay(first, 2), 4, 5, fixed(99, 99, 99)).state;
    expect(second.aduLaris.weekBest).toBe(50);
    const nextWeek = finishAduLaris(onDay(second, 8), 4, 5, fixed(99, 99, 99)).state;
    expect(nextWeek.aduLaris.week).toBe(1);
    expect(nextWeek.aduLaris.weekBest).toBe(20);
  });

  it('titles a week only once', () => {
    const won = finishAduLaris(onDay(bareState(), 1), 10, 5, fixed(1, 1, 1)).state;
    const again = finishAduLaris(onDay(won, 2), 10, 5, fixed(1, 1, 1)).state;
    expect(again.aduLaris.titles).toEqual([0]);
  });

  it('uses the simulated rivals by default', () => {
    const { state } = finishAduLaris(bareState(), ADU_LARIS.maxServed, 5);
    expect(state.aduLaris.last?.rank).toBe(1);
  });
});
