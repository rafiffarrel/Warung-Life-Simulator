import { describe, expect, it } from 'vitest';
import { DAILY_REWARD } from '../../../config/game';
import { rewardForDay } from '../../../content/rewards';
import { bareState } from '../../__tests__/support/fixtures';
import type { GameState } from '../../state';
import { claimReward, dayNumber, nextRewardDay, setOutfit } from '../dailyReward';

const claimed = (lastClaim: string | null, streak: number): GameState => ({
  ...bareState(),
  rewards: { lastClaim, streak },
});

describe('dayNumber', () => {
  it('counts days since 1970-01-01', () => {
    expect(dayNumber('1970-01-01')).toBe(0);
    expect(dayNumber('1970-01-02')).toBe(1);
    expect(dayNumber('2000-03-01')).toBe(11_017);
    expect(dayNumber('1969-12-31')).toBe(-1);
  });

  it('steps over month, year and leap-day ends', () => {
    const gap = (a: string, b: string): number => (dayNumber(b) ?? 0) - (dayNumber(a) ?? 0);
    expect(gap('2026-12-31', '2027-01-01')).toBe(1);
    expect(gap('2028-02-28', '2028-02-29')).toBe(1);
    expect(gap('2028-02-29', '2028-03-01')).toBe(1);
    expect(gap('2027-02-28', '2027-03-01')).toBe(1);
    expect(gap('2026-01-01', '2027-01-01')).toBe(365);
  });

  it('rejects anything that is not a real date', () => {
    expect(dayNumber('2026-13-01')).toBeNull();
    expect(dayNumber('2026-02-29')).toBeNull();
    expect(dayNumber('1900-02-29')).toBeNull();
    expect(dayNumber('2026-04-31')).toBeNull();
    expect(dayNumber('2026-00-10')).toBeNull();
    expect(dayNumber('11/12/2026')).toBeNull();
    expect(dayNumber('')).toBeNull();
  });
});

describe('nextRewardDay', () => {
  it('starts at day 1, follows on the next day, and restarts after a gap', () => {
    expect(nextRewardDay({ lastClaim: null, streak: 0 }, '2026-12-11')).toBe(1);
    expect(nextRewardDay({ lastClaim: '2026-12-10', streak: 4 }, '2026-12-11')).toBe(5);
    expect(nextRewardDay({ lastClaim: '2026-12-08', streak: 4 }, '2026-12-11')).toBe(1);
  });

  it('wraps round after the last day of the calendar', () => {
    const last = { lastClaim: '2026-12-10', streak: DAILY_REWARD.trackDays };
    expect(nextRewardDay(last, '2026-12-11')).toBe(1);
  });

  it('gives nothing twice a day, for a clock turned back, or for a bad date', () => {
    expect(nextRewardDay({ lastClaim: '2026-12-11', streak: 3 }, '2026-12-11')).toBeNull();
    expect(nextRewardDay({ lastClaim: '2026-12-11', streak: 3 }, '2026-12-01')).toBeNull();
    expect(nextRewardDay({ lastClaim: null, streak: 0 }, 'kemarin')).toBeNull();
    expect(nextRewardDay({ lastClaim: 'rusak', streak: 3 }, '2026-12-11')).toBe(1);
  });
});

describe('claimReward', () => {
  it('pays the day into savings and books it as a bonus', () => {
    const start = claimed('2026-12-10', 3);
    const { state, events } = claimReward(start, '2026-12-11');
    const amount = rewardForDay(4).amount;
    expect(amount).toBe(DAILY_REWARD.big);
    expect(state.wallet.savings).toBe(start.wallet.savings + amount);
    expect(state.rewards).toEqual({ lastClaim: '2026-12-11', streak: 4 });
    expect(state.stats.today.rewards).toBe(amount);
    expect(events).toEqual([
      { type: 'toast', key: 'toast.reward.claimed', tone: 'good', vars: { amount, day: 4 } },
    ]);
  });

  it('gives and puts on the sarung on day 30, once', () => {
    const start = claimed('2026-12-10', DAILY_REWARD.trackDays - 1);
    const { state, events } = claimReward(start, '2026-12-11');
    expect(state.wallet.savings).toBe(start.wallet.savings + DAILY_REWARD.final);
    expect(state.player.cosmetics).toEqual(['sarungKotak']);
    expect(state.player.outfit).toBe('sarungKotak');
    expect(events[1]).toEqual({ type: 'toast', key: 'toast.reward.sarung', tone: 'good' });
    const again: GameState = {
      ...state,
      player: { ...state.player, outfit: null },
      rewards: { lastClaim: '2027-01-08', streak: DAILY_REWARD.trackDays - 1 },
    };
    const second = claimReward(again, '2027-01-09');
    expect(second.state.player.cosmetics).toEqual(['sarungKotak']);
    expect(second.state.player.outfit).toBeNull();
    expect(second.events).toHaveLength(1);
  });

  it('refuses a second claim and ignores a broken date', () => {
    const start = claimed('2026-12-11', 2);
    expect(claimReward(start, '2026-12-11').events[0]).toMatchObject({
      key: 'toast.reward.already',
    });
    expect(claimReward(start, 'besok')).toEqual({ state: start, events: [] });
  });
});

describe('setOutfit', () => {
  it('wears only what he owns and can always take it off', () => {
    const start = bareState();
    expect(setOutfit(start, 'sarungKotak').state).toBe(start);
    const owner: GameState = { ...start, player: { ...start.player, cosmetics: ['sarungKotak'] } };
    const worn = setOutfit(owner, 'sarungKotak').state;
    expect(worn.player.outfit).toBe('sarungKotak');
    expect(setOutfit(worn, null).state.player.outfit).toBeNull();
  });
});
