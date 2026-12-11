import { SHOP } from '../../config/game';
import { ITEM_IDS, ITEMS, type ItemId } from '../../content/items';
import type { Rupiah } from '../money';
import type { DayIndex, Shelf, StockBatch } from '../state';

export function unitsOf(shelf: Shelf, itemId: ItemId): number {
  return (shelf[itemId] ?? []).reduce((sum, b) => sum + b.qty, 0);
}

/** Shelf space taken by `units` of an item: every started pack takes the item's slots. */
export function slotsFor(itemId: ItemId, units: number): number {
  const item = ITEMS[itemId];
  return Math.ceil(units / item.packSize) * item.shelfSlots;
}

export function slotsUsed(shelf: Shelf): number {
  return ITEM_IDS.reduce((sum, id) => sum + slotsFor(id, unitsOf(shelf, id)), 0);
}

export function shelfCapacity(): number {
  return SHOP.shelfSlots;
}

/** Most units of `itemId` that still fit on the shelf. */
export function roomFor(shelf: Shelf, itemId: ItemId): number {
  const item = ITEMS[itemId];
  if (item.shelfSlots === 0) return Number.MAX_SAFE_INTEGER;
  const current = unitsOf(shelf, itemId);
  const free = shelfCapacity() - slotsUsed(shelf) + slotsFor(itemId, current);
  const packs = Math.floor(free / item.shelfSlots);
  return Math.max(0, packs * item.packSize - current);
}

/** Splits `units` off a batch; the cost is shared out in whole Rupiah. */
export function splitBatch(
  batch: StockBatch,
  units: number,
): { taken: StockBatch; rest: StockBatch } {
  const take = Math.min(units, batch.qty);
  const cost = take === batch.qty ? batch.cost : Math.round((batch.cost * take) / batch.qty);
  return {
    taken: { ...batch, qty: take, cost },
    rest: { ...batch, qty: batch.qty - take, cost: batch.cost - cost },
  };
}

/** Adds a batch at the back of the item's queue, merging with the last one when it expires the same day. */
export function addBatch(shelf: Shelf, itemId: ItemId, batch: StockBatch): Shelf {
  if (batch.qty <= 0) return shelf;
  const batches = shelf[itemId] ?? [];
  const last = batches[batches.length - 1];
  const next =
    last && last.expiresDay === batch.expiresDay
      ? [
          ...batches.slice(0, -1),
          { ...last, qty: last.qty + batch.qty, cost: last.cost + batch.cost },
        ]
      : [...batches, batch];
  return { ...shelf, [itemId]: next };
}

function withBatches(shelf: Shelf, itemId: ItemId, batches: readonly StockBatch[]): Shelf {
  const next = { ...shelf };
  if (batches.length > 0) next[itemId] = batches;
  else delete next[itemId];
  return next;
}

/** Takes `units` oldest-first. Null when the shelf holds fewer. */
export function takeUnits(
  shelf: Shelf,
  itemId: ItemId,
  units: number,
): { shelf: Shelf; cost: Rupiah } | null {
  if (units < 0 || unitsOf(shelf, itemId) < units) return null;
  let left = units;
  let cost = 0;
  const remaining: StockBatch[] = [];
  for (const batch of shelf[itemId] ?? []) {
    if (left > 0) {
      const { taken, rest } = splitBatch(batch, left);
      left -= taken.qty;
      cost += taken.cost;
      if (rest.qty > 0) remaining.push(rest);
    } else {
      remaining.push(batch);
    }
  }
  return { shelf: withBatches(shelf, itemId, remaining), cost };
}

export interface SpoiledLine {
  readonly itemId: ItemId;
  readonly units: number;
  readonly cost: Rupiah;
}

/** Throws away every batch that has expired by `day`. */
export function spoil(shelf: Shelf, day: DayIndex): { shelf: Shelf; lost: SpoiledLine[] } {
  let next = shelf;
  const lost: SpoiledLine[] = [];
  for (const itemId of ITEM_IDS) {
    const batches = shelf[itemId];
    if (!batches) continue;
    const fresh = batches.filter((b) => b.expiresDay === null || b.expiresDay > day);
    if (fresh.length === batches.length) continue;
    const gone = batches.filter((b) => !fresh.includes(b));
    lost.push({
      itemId,
      units: gone.reduce((sum, b) => sum + b.qty, 0),
      cost: gone.reduce((sum, b) => sum + b.cost, 0),
    });
    next = withBatches(next, itemId, fresh);
  }
  return { shelf: next, lost };
}

/** The day new stock of `itemId` shelved on `day` will spoil, if it does. */
export function expiryFor(itemId: ItemId, day: DayIndex): DayIndex | null {
  const days = ITEMS[itemId].perishableDays;
  return days === undefined ? null : day + days;
}
