import type { BufferGeometry } from 'three';
import { ITEM_LIST, ITEMS, type ItemId } from '../../content/items';
import { FURNITURE } from '../../content/village';
import type { Shelf } from '../../sim/state';
import { slotsFor, unitsOf } from '../../sim/systems/inventory';
import { Parts } from '../geo';

/** Tops of the three lower boards of the shelf rack (see `interiors.ts`), eye level first. */
const LEVELS = [0.725, 1.275, 0.175] as const;
/** Packs per bay on one board; the rack has two bays. */
const PER_BAY = 7;
const BAYS = 2;
const UPRIGHT = 0.08;
const PACK_WIDTH = 0.3;
const PACK_DEPTH = 0.42;

/** Number of packs the rack can show. */
export const SHELF_SPOTS = LEVELS.length * BAYS * PER_BAY;

/** One entry per shelf slot in use, in catalogue order, at most `SHELF_SPOTS` long. */
export function shelfLayout(shelf: Shelf): ItemId[] {
  const spots: ItemId[] = [];
  for (const item of ITEM_LIST) {
    const slots = slotsFor(item.id, unitsOf(shelf, item.id));
    for (let i = 0; i < slots && spots.length < SHELF_SPOTS; i += 1) spots.push(item.id);
  }
  return spots;
}

/** Height of a pack: varied by item so a full shelf doesn't look like a wall of bricks. */
function packHeight(itemId: ItemId): number {
  return 0.18 + (ITEM_LIST.findIndex((i) => i.id === itemId) % 3) * 0.06;
}

/** Coloured packs on the warung's shelf rack, one per slot in use; null when it is empty. */
export function buildShelfGoods(layout: readonly ItemId[]): BufferGeometry | null {
  const rack = FURNITURE.find((f) => f.kind === 'shelfRack');
  if (!rack || layout.length === 0) return null;
  const { minX, maxX, minZ, maxZ } = rack.rect;
  const midX = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const firstBay = minX + 0.05 + UPRIGHT / 2;
  const bayStart = [firstBay, midX + UPRIGHT / 2] as const;
  const bayWidth = midX - UPRIGHT / 2 - firstBay;
  const step = bayWidth / PER_BAY;
  const parts = new Parts();
  layout.forEach((itemId, index) => {
    const level = LEVELS[Math.floor(index / (BAYS * PER_BAY))] ?? LEVELS[0];
    const bay = Math.floor(index / PER_BAY) % BAYS;
    const x = (bayStart[bay] ?? firstBay) + step * ((index % PER_BAY) + 0.5);
    const h = packHeight(itemId);
    const { bg, fg } = ITEMS[itemId].icon;
    parts
      .box([PACK_WIDTH, h, PACK_DEPTH], bg, [x, level + h / 2, cz])
      .box([PACK_WIDTH * 0.6, h * 0.4, 0.02], fg, [
        x,
        level + h * 0.55,
        cz - PACK_DEPTH / 2 - 0.01,
      ]);
  });
  return parts.build();
}
