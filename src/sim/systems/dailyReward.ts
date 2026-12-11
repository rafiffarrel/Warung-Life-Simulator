import { DAILY_REWARD } from '../../config/game';
import { rewardForDay } from '../../content/rewards';
import { refuse, toast, type SimEvent, type SimResult } from '../events';
import type { GameState, RewardsState } from '../state';
import { addToday } from './stats';

/** Days since 1970-01-01 for a `YYYY-MM-DD` date, or null if it isn't one (proleptic Gregorian). */
export function dayNumber(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (m < 1 || m > 12 || d < 1 || d > (lengths[m - 1] ?? 0)) return null;
  // Days from civil (H. Hinnant's algorithm): March-based years make leap days fall last.
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146_097 + doe - 719_468;
}

/**
 * The calendar day a check-in on `date` would get: the next one after
 * yesterday's, back to day 1 after a missed day, or null if already claimed.
 */
export function nextRewardDay(rewards: RewardsState, date: string): number | null {
  const today = dayNumber(date);
  if (today === null) return null;
  const last = rewards.lastClaim === null ? null : dayNumber(rewards.lastClaim);
  if (last !== null && today <= last) return null;
  if (last !== null && today - last === 1) return (rewards.streak % DAILY_REWARD.trackDays) + 1;
  return 1;
}

/** Checks in for today's real date (D-14): pays into savings and, on day 30, gives the sarung. */
export function claimReward(state: GameState, date: string): SimResult {
  if (dayNumber(date) === null) return { state, events: [] };
  const day = nextRewardDay(state.rewards, date);
  if (day === null) return refuse(state, 'toast.reward.already');
  const reward = rewardForDay(day);
  const { cosmetics } = state.player;
  const gift =
    reward.cosmetic !== null && !cosmetics.includes(reward.cosmetic) ? reward.cosmetic : null;
  const claimed: GameState = {
    ...state,
    rewards: { lastClaim: date, streak: day },
    wallet: { ...state.wallet, savings: state.wallet.savings + reward.amount },
    player: gift
      ? { ...state.player, cosmetics: [...cosmetics, gift], outfit: gift }
      : state.player,
  };
  const events: SimEvent[] = [
    toast('toast.reward.claimed', 'good', { amount: reward.amount, day }),
  ];
  if (gift) events.push(toast('toast.reward.sarung', 'good'));
  return { state: addToday(claimed, { rewards: reward.amount }), events };
}

/** Puts on or takes off a cosmetic he owns. */
export function setOutfit(state: GameState, outfit: GameState['player']['outfit']): SimResult {
  if (outfit !== null && !state.player.cosmetics.includes(outfit)) return { state, events: [] };
  return { state: { ...state, player: { ...state.player, outfit } }, events: [] };
}
