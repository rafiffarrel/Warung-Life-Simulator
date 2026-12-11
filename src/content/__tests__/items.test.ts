import { describe, expect, it } from 'vitest';
import { ECONOMY } from '../../config/game';
import { t } from '../../i18n';
import { id } from '../../i18n/id';
import { CATEGORIES, ITEM_IDS, ITEM_LIST, ITEMS, isItemId } from '../items';

describe('items', () => {
  it('has unique ids, one definition each, and a name and category for every item', () => {
    expect(new Set(ITEM_IDS).size).toBe(ITEM_IDS.length);
    expect(ITEM_LIST.map((i) => i.id)).toEqual([...ITEM_IDS]);
    for (const item of ITEM_LIST) {
      expect(ITEMS[item.id]).toBe(item);
      expect(t(`items.${item.id}`)).toBe(id.items[item.id]);
      expect(CATEGORIES).toContain(item.category);
    }
    for (const category of CATEGORIES) expect(t(`categories.${category}`)).not.toContain('.');
  });

  it('prices every item sensibly', () => {
    for (const item of ITEM_LIST) {
      expect(item.refPrice % ECONOMY.priceStep, item.id).toBe(0);
      expect(item.buyPrice, item.id).toBeLessThan(item.refPrice);
      expect(Number.isInteger(item.buyPrice), item.id).toBe(true);
      expect(item.packSize, item.id).toBeGreaterThan(0);
      expect(item.unlockLevel, item.id).toBeGreaterThanOrEqual(1);
      expect(item.demandWeight, item.id).toBeGreaterThan(0);
      if (item.category === 'digital') expect(item.shelfSlots, item.id).toBe(0);
      else expect(item.shelfSlots, item.id).toBeGreaterThan(0);
    }
  });

  it('only stocks known items at the start', () => {
    for (const itemId of Object.keys(ECONOMY.starterPacks)) expect(isItemId(itemId)).toBe(true);
    expect(isItemId('rokok')).toBe(false);
  });

  it('draws icons with valid colours', () => {
    for (const item of ITEM_LIST) {
      expect(item.icon.fg).toMatch(/^#[0-9a-f]{6}$/);
      expect(item.icon.bg).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
