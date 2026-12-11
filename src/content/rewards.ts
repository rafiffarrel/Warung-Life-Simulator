/**
 * The daily check-in calendar (brief §8, D-14) and the cosmetics it gives.
 * Names live in i18n.
 */
import { DAILY_REWARD } from '../config/game';

export const COSMETIC_IDS = ['sarungKotak'] as const;
export type CosmeticId = (typeof COSMETIC_IDS)[number];

export interface DayReward {
  readonly amount: number;
  readonly cosmetic: CosmeticId | null;
}

/** What day `n` (1-based) of the calendar pays: a little, more every 4th day, a sarung on the last. */
export function rewardForDay(n: number): DayReward {
  if (n >= DAILY_REWARD.trackDays) return { amount: DAILY_REWARD.final, cosmetic: 'sarungKotak' };
  return {
    amount: n % DAILY_REWARD.bigEvery === 0 ? DAILY_REWARD.big : DAILY_REWARD.daily,
    cosmetic: null,
  };
}
