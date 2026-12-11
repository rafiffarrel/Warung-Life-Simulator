import { describe, expect, it } from 'vitest';
import { ECONOMY, PRICING } from '../../../config/game';
import { ITEMS } from '../../../content/items';
import { createInitialState } from '../../state';
import { isValidPrice, maxPrice, minPrice, priceBand, purchaseChance, setPrice } from '../pricing';

const fresh = createInitialState(2);

describe('purchaseChance (D-56)', () => {
  it('follows the retuned curve at reputation 50', () => {
    const table = [
      [0.8, 0.98],
      [1, 0.95],
      [1.1, 0.775],
      [1.2, 0.6],
      [1.3, 0.425],
      [1.5, 0.075],
      [2, 0.05],
    ] as const;
    for (const [ratio, expected] of table) {
      expect(purchaseChance(ratio * 10_000, 10_000, 50)).toBeCloseTo(expected, 5);
    }
  });

  it('gets kinder with reputation and friendship, within the clamps', () => {
    const fair = (rep: number, affinity = 0): number => purchaseChance(3_500, 3_500, rep, affinity);
    expect(fair(100)).toBeGreaterThan(fair(50));
    expect(fair(0)).toBeLessThan(fair(50));
    expect(fair(40, 100)).toBeGreaterThan(fair(40));
    expect(purchaseChance(1, 1_000, 100, 100)).toBe(PRICING.pMax);
    expect(purchaseChance(100_000, 1_000, 0)).toBe(PRICING.pMin);
  });

  it('only ever falls as the price rises', () => {
    let last = 1;
    for (let price = 500; price <= 10_500; price += 500) {
      const p = purchaseChance(price, 3_500, 40);
      expect(p).toBeLessThanOrEqual(last);
      last = p;
    }
  });
});

describe('price bands', () => {
  it('labels prices against the fair price', () => {
    expect(priceBand(3_000, 3_500)).toBe('murah');
    expect(priceBand(3_500, 3_500)).toBe('wajar');
    expect(priceBand(3_850, 3_500)).toBe('wajar');
    expect(priceBand(4_500, 3_500)).toBe('mahal');
    expect(priceBand(5_000, 3_500)).toBe('kemahalan');
  });
});

describe('setPrice', () => {
  it('accepts multiples of the step between the limits', () => {
    const { state } = setPrice(fresh, 'kopi_sachet', 2_500);
    expect(state.shop.prices.kopi_sachet).toBe(2_500);
    expect(maxPrice('kopi_sachet')).toBe(ITEMS.kopi_sachet.refPrice * ECONOMY.maxPriceRatio);
    expect(minPrice()).toBe(ECONOMY.priceStep);
  });

  it('refuses odd, too low or too high prices with a toast', () => {
    for (const price of [2_300, 0, 100_000, Number.NaN]) {
      const result = setPrice(fresh, 'kopi_sachet', price);
      expect(result.state).toBe(fresh);
      expect(result.events).toEqual([{ type: 'toast', key: 'toast.priceInvalid', tone: 'info' }]);
    }
    expect(isValidPrice('permen', 1_500)).toBe(true);
    expect(isValidPrice('permen', 2_000)).toBe(false);
  });

  it('does nothing when the price is unchanged', () => {
    expect(setPrice(fresh, 'garam', fresh.shop.prices.garam).state).toBe(fresh);
  });
});
