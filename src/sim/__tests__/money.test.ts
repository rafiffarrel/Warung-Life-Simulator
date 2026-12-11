import { describe, expect, it } from 'vitest';
import {
  addDenom,
  addDenoms,
  denomList,
  denomTotal,
  denomsFromList,
  emptyDenoms,
  exactNotes,
  makeChange,
  noteCount,
  pay,
  roundTo,
  subtractDenoms,
  tenderFor,
  walletTotal,
  type DenomCounts,
} from '../money';

const drawer = (notes: Partial<Record<keyof DenomCounts, number>>): DenomCounts => ({
  ...emptyDenoms(),
  ...notes,
});

describe('denomination counts', () => {
  it('totals, counts and lists notes', () => {
    const d = drawer({ 500: 2, 1000: 1, 50000: 1 });
    expect(denomTotal(d)).toBe(52_000);
    expect(noteCount(d)).toBe(4);
    expect(denomList(d)).toEqual([50000, 1000, 500, 500]);
    expect(denomsFromList([500, 500, 1000, 50000])).toEqual(d);
  });

  it('adds and subtracts, refusing to go negative', () => {
    const a = drawer({ 1000: 2 });
    const b = drawer({ 1000: 1, 500: 1 });
    expect(addDenoms(a, b)).toEqual(drawer({ 1000: 3, 500: 1 }));
    expect(subtractDenoms(a, drawer({ 1000: 1 }))).toEqual(drawer({ 1000: 1 }));
    expect(subtractDenoms(a, b)).toBeNull();
    expect(addDenom(a, 1000, -2)).toEqual(emptyDenoms());
  });

  it('counts exact money largest notes first', () => {
    expect(exactNotes(18_500)).toEqual(drawer({ 10000: 1, 5000: 1, 2000: 1, 1000: 1, 500: 1 }));
    expect(denomTotal(exactNotes(123_500))).toBe(123_500);
  });
});

describe('makeChange', () => {
  it('returns nothing for zero and refuses negatives', () => {
    expect(makeChange(0, emptyDenoms())).toEqual(emptyDenoms());
    expect(makeChange(-500, drawer({ 500: 5 }))).toBeNull();
  });

  it('uses the fewest notes when greedy works', () => {
    expect(makeChange(7_500, drawer({ 500: 10, 1000: 10, 2000: 10, 5000: 2 }))).toEqual(
      drawer({ 5000: 1, 2000: 1, 500: 1 }),
    );
  });

  it('falls back to bounded DP where greedy gets stuck', () => {
    const notes = makeChange(6_000, drawer({ 5000: 1, 2000: 3 }));
    expect(notes).toEqual(drawer({ 2000: 3 }));
  });

  it('reports drawers that cannot make the amount', () => {
    expect(makeChange(1_500, drawer({ 2000: 5, 1000: 1 }))).toBeNull();
    expect(makeChange(300, drawer({ 500: 5 }))).toBeNull();
    expect(makeChange(20_000, drawer({ 10000: 1, 5000: 1 }))).toBeNull();
  });

  it('never hands out notes the drawer does not hold', () => {
    const d = drawer({ 500: 3, 1000: 2, 2000: 1, 5000: 1, 10000: 1 });
    for (let amount = 500; amount <= denomTotal(d); amount += 500) {
      const notes = makeChange(amount, d);
      if (notes) {
        expect(denomTotal(notes)).toBe(amount);
        expect(subtractDenoms(d, notes)).not.toBeNull();
      }
    }
  });
});

describe('wallet', () => {
  const wallet = { savings: 10_000, drawer: drawer({ 50000: 1, 1000: 3 }) };

  it('spends savings first', () => {
    expect(pay(wallet, 4_000)).toEqual({ ...wallet, savings: 6_000 });
  });

  it('then breaks drawer notes largest-first, returning the overpay to savings', () => {
    expect(pay(wallet, 15_000)).toEqual({ savings: 45_000, drawer: drawer({ 1000: 3 }) });
    expect(walletTotal(wallet)).toBe(63_000);
  });

  it('refuses when the money is not there', () => {
    expect(pay(wallet, 63_500)).toBeNull();
    expect(pay(wallet, -1)).toBeNull();
  });
});

describe('tenderFor', () => {
  it('pays exact, smallest covering note, one note up or with 100k notes', () => {
    expect(tenderFor(7_000, 'exact')).toEqual(drawer({ 5000: 1, 2000: 1 }));
    expect(tenderFor(7_000, 'smallest')).toEqual(drawer({ 10000: 1 }));
    expect(tenderFor(7_000, 'nextUp')).toEqual(drawer({ 20000: 1 }));
    expect(tenderFor(7_000, 'big')).toEqual(drawer({ 100000: 1 }));
    expect(tenderFor(500, 'smallest')).toEqual(drawer({ 1000: 1 }));
  });

  it('copes with totals above the biggest note', () => {
    expect(tenderFor(150_000, 'smallest')).toEqual(drawer({ 100000: 2 }));
    expect(tenderFor(90_000, 'nextUp')).toEqual(drawer({ 100000: 1 }));
  });

  it('always covers the total', () => {
    for (const style of ['exact', 'smallest', 'nextUp', 'big'] as const) {
      for (let total = 500; total <= 250_000; total += 3_500) {
        expect(denomTotal(tenderFor(total, style))).toBeGreaterThanOrEqual(total);
      }
    }
  });
});

describe('roundTo', () => {
  it('rounds to the nearest step, halves up', () => {
    expect(roundTo(2_549, 100)).toBe(2_500);
    expect(roundTo(2_550, 100)).toBe(2_600);
  });
});
