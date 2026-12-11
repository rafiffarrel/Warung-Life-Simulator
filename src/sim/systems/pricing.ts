import { ECONOMY, PRICING } from '../../config/game';
import { ITEMS, type ItemId } from '../../content/items';
import { refuse, type SimResult } from '../events';
import type { Rupiah } from '../money';
import type { GameState } from '../state';

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Chance that a customer accepts a line at `price` (brief §5.3, retuned in D-56):
 * cheaper than fair helps a little, dearer hurts quickly; thrifty residents
 * feel the gap more, and reputation and friendship shift the whole curve.
 */
export function purchaseChance(
  price: Rupiah,
  refPrice: Rupiah,
  reputation: number,
  affinity = 0,
  sensitivity = 1,
): number {
  const ratio = price / refPrice;
  const base = clamp(
    PRICING.atFair - PRICING.slope * sensitivity * (ratio - 1),
    PRICING.baseMin,
    PRICING.baseMax,
  );
  const social =
    (reputation - PRICING.repCenter) / PRICING.repDivisor + affinity / PRICING.affinityDivisor;
  return clamp(base + social, PRICING.pMin, PRICING.pMax);
}

export type PriceBand = 'murah' | 'wajar' | 'mahal' | 'kemahalan';

/** Label for the price editor chips. */
export function priceBand(price: Rupiah, refPrice: Rupiah): PriceBand {
  const ratio = price / refPrice;
  if (ratio < PRICING.bands.murah) return 'murah';
  if (ratio <= PRICING.bands.wajar) return 'wajar';
  if (ratio <= PRICING.bands.mahal) return 'mahal';
  return 'kemahalan';
}

export function minPrice(): Rupiah {
  return ECONOMY.priceStep;
}

export function maxPrice(itemId: ItemId): Rupiah {
  const step = ECONOMY.priceStep;
  return Math.max(step, Math.floor((ITEMS[itemId].refPrice * ECONOMY.maxPriceRatio) / step) * step);
}

export function isValidPrice(itemId: ItemId, price: Rupiah): boolean {
  return (
    Number.isInteger(price) &&
    price % ECONOMY.priceStep === 0 &&
    price >= minPrice() &&
    price <= maxPrice(itemId)
  );
}

export function setPrice(state: GameState, itemId: ItemId, price: Rupiah): SimResult {
  if (!(itemId in ITEMS) || !isValidPrice(itemId, price))
    return refuse(state, 'toast.priceInvalid');
  if (state.shop.prices[itemId] === price) return { state, events: [] };
  return {
    state: { ...state, shop: { ...state.shop, prices: { ...state.shop.prices, [itemId]: price } } },
    events: [],
  };
}
