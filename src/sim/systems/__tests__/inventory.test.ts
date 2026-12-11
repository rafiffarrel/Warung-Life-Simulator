import { describe, expect, it } from 'vitest';
import { SHOP } from '../../../config/game';
import { ITEMS } from '../../../content/items';
import { createInitialState, type Shelf } from '../../state';
import {
  addBatch,
  expiryFor,
  roomFor,
  shelfCapacity,
  slotsFor,
  slotsUsed,
  spoil,
  splitBatch,
  takeUnits,
  unitsOf,
} from '../inventory';

const empty: Shelf = {};

describe('shelf space', () => {
  it('charges every started pack the item’s slots', () => {
    const mi = ITEMS.mi_instan_goreng;
    expect(slotsFor('mi_instan_goreng', 0)).toBe(0);
    expect(slotsFor('mi_instan_goreng', 1)).toBe(mi.shelfSlots);
    expect(slotsFor('mi_instan_goreng', mi.packSize + 1)).toBe(2 * mi.shelfSlots);
  });

  it('knows how many more units fit', () => {
    expect(shelfCapacity(createInitialState(1))).toBe(SHOP.shelfSlots);
    const mi = ITEMS.mi_instan_goreng;
    const fullPacks = Math.floor(SHOP.shelfSlots / mi.shelfSlots);
    expect(roomFor(empty, 'mi_instan_goreng')).toBe(fullPacks * mi.packSize);
    const some = addBatch(empty, 'mi_instan_goreng', { qty: 3, cost: 0, expiresDay: null });
    expect(roomFor(some, 'mi_instan_goreng')).toBe(fullPacks * mi.packSize - 3);
    expect(slotsUsed(some)).toBe(mi.shelfSlots);
  });

  it('has no room left on a full shelf', () => {
    const packs = SHOP.shelfSlots / ITEMS.kopi_sachet.shelfSlots;
    const full = addBatch(empty, 'kopi_sachet', {
      qty: packs * ITEMS.kopi_sachet.packSize,
      cost: 0,
      expiresDay: null,
    });
    expect(roomFor(full, 'garam')).toBe(0);
    expect(roomFor(full, 'kopi_sachet')).toBe(0);
  });

  it('never limits slot-free goods', () => {
    expect(roomFor(empty, 'pulsa_10k')).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe('batches', () => {
  it('splits cost in whole Rupiah that add back up', () => {
    const { taken, rest } = splitBatch({ qty: 3, cost: 1_000, expiresDay: null }, 1);
    expect(taken).toEqual({ qty: 1, cost: 333, expiresDay: null });
    expect(rest).toEqual({ qty: 2, cost: 667, expiresDay: null });
  });

  it('merges a new batch into the last one when it expires the same day', () => {
    let shelf = addBatch(empty, 'roti', { qty: 4, cost: 10_000, expiresDay: 5 });
    shelf = addBatch(shelf, 'roti', { qty: 2, cost: 5_000, expiresDay: 5 });
    shelf = addBatch(shelf, 'roti', { qty: 3, cost: 7_500, expiresDay: 6 });
    shelf = addBatch(shelf, 'roti', { qty: 0, cost: 0, expiresDay: 7 });
    expect(shelf.roti).toEqual([
      { qty: 6, cost: 15_000, expiresDay: 5 },
      { qty: 3, cost: 7_500, expiresDay: 6 },
    ]);
    expect(unitsOf(shelf, 'roti')).toBe(9);
  });

  it('takes the oldest units first and books their cost', () => {
    let shelf = addBatch(empty, 'roti', { qty: 2, cost: 4_000, expiresDay: 5 });
    shelf = addBatch(shelf, 'roti', { qty: 4, cost: 12_000, expiresDay: 6 });
    const taken = takeUnits(shelf, 'roti', 3);
    expect(taken?.cost).toBe(4_000 + 3_000);
    expect(taken?.shelf.roti).toEqual([{ qty: 3, cost: 9_000, expiresDay: 6 }]);
  });

  it('removes an item once its last unit is gone, and refuses to oversell', () => {
    const shelf = addBatch(empty, 'garam', { qty: 2, cost: 4_000, expiresDay: null });
    expect(takeUnits(shelf, 'garam', 2)?.shelf).toEqual({});
    expect(takeUnits(shelf, 'garam', 3)).toBeNull();
    expect(takeUnits(shelf, 'garam', -1)).toBeNull();
  });
});

describe('spoilage', () => {
  it('throws out batches that expire by the given day and reports their cost', () => {
    let shelf = addBatch(empty, 'roti', { qty: 2, cost: 5_000, expiresDay: 5 });
    shelf = addBatch(shelf, 'roti', { qty: 3, cost: 7_500, expiresDay: 7 });
    shelf = addBatch(shelf, 'garam', { qty: 4, cost: 8_000, expiresDay: null });
    shelf = addBatch(shelf, 'telur', { qty: 2, cost: 4_000, expiresDay: 4 });
    const { shelf: after, lost } = spoil(shelf, 5);
    expect(lost).toEqual([
      { itemId: 'telur', units: 2, cost: 4_000 },
      { itemId: 'roti', units: 2, cost: 5_000 },
    ]);
    expect(after.roti).toEqual([{ qty: 3, cost: 7_500, expiresDay: 7 }]);
    expect(after.telur).toBeUndefined();
    expect(after.garam).toEqual(shelf.garam);
  });

  it('dates perishables from the day they are shelved', () => {
    expect(expiryFor('roti', 3)).toBe(3 + (ITEMS.roti.perishableDays ?? 0));
    expect(expiryFor('garam', 3)).toBeNull();
  });
});
