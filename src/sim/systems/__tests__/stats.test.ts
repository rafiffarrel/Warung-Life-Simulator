import { describe, expect, it } from 'vitest';
import { emptyDayStats } from '../../state';
import { bareState } from '../../__tests__/support/fixtures';
import {
  addToday,
  averageStars,
  bestSellerOf,
  buildReport,
  changeReputation,
  profitOf,
  recordItemSale,
} from '../stats';

describe('profit', () => {
  it('takes every cost of the warung off the sales, but not his personal spending', () => {
    const stats = {
      ...emptyDayStats(50),
      revenue: 100_000,
      cogs: 60_000,
      fees: 5_000,
      spoiled: 4_000,
      changeLost: 1_000,
      ownUse: 3_000,
      debtForgiven: 2_000,
      personal: 12_000,
      restock: 80_000,
      creditSales: 10_000,
      debtCollected: 7_000,
    };
    expect(profitOf(stats)).toBe(25_000);
  });
});

describe('best seller', () => {
  it('is the item sold most today, the first listed on a tie, and none on a quiet day', () => {
    expect(bestSellerOf({})).toBeNull();
    expect(bestSellerOf({ garam: 2, kopi_sachet: 5, roti: 1 })).toBe('kopi_sachet');
    expect(bestSellerOf({ roti: 3, garam: 3 })).toBe(bestSellerOf({ garam: 3, roti: 3 }));
  });

  it('counts units sold through the day and lands in the report', () => {
    let state = recordItemSale(bareState(), 'garam', 2, 6_000, 4_000);
    state = recordItemSale(state, 'garam', 1, 3_000, 2_000);
    state = recordItemSale(state, 'roti', 2, 10_000, 8_000);
    expect(state.stats.todayItems).toEqual({ garam: 3, roti: 2 });
    expect(state.stats.items.garam).toEqual({ sold: 3, revenue: 9_000, cogs: 6_000 });
    const report = buildReport(addToday(state, { revenue: 19_000, cogs: 14_000 }));
    expect(report).toMatchObject({ bestSeller: 'garam', profit: 5_000, day: 1 });
  });
});

describe('reputation and stars', () => {
  it('keeps reputation within 0..100 at two decimals', () => {
    const s = bareState();
    expect(changeReputation(s, 0)).toBe(s);
    expect(changeReputation(s, 500).reputation).toBe(100);
    expect(changeReputation(s, -500).reputation).toBe(0);
    expect(changeReputation({ ...s, reputation: 40 }, 0.333).reputation).toBe(40.33);
  });

  it('averages stars only once someone was served', () => {
    expect(averageStars(emptyDayStats(40))).toBeNull();
    expect(averageStars({ ...emptyDayStats(40), served: 4, starsTotal: 18 })).toBe(4.5);
  });
});
