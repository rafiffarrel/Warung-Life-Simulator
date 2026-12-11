/** What Pak Darmo can eat or drink from his own stock, and what each restores (brief §4). */
import type { ItemId } from './items';

export const NEED_IDS = ['energi', 'lapar', 'haus'] as const;
export type NeedId = (typeof NEED_IDS)[number];

export type FoodEffect = Readonly<Partial<Record<NeedId, number>>>;

export const FOOD: Readonly<Partial<Record<ItemId, FoodEffect>>> = {
  mi_instan_goreng: { lapar: 35 },
  mi_instan_kuah: { lapar: 32, haus: 10 },
  kopi_sachet: { haus: 30, energi: 10 },
  teh_celup: { haus: 35, energi: 3 },
  telur: { lapar: 15 },
  roti: { lapar: 22 },
  biskuit_sachet: { lapar: 12 },
  wafer: { lapar: 10 },
  keripik_singkong: { lapar: 10 },
  kerupuk: { lapar: 6 },
  permen: { energi: 2 },
  air_mineral: { haus: 45 },
  teh_kemasan: { haus: 35, energi: 2 },
  susu_kotak: { lapar: 8, haus: 25 },
  minuman_dingin: { haus: 40, energi: 4 },
  es_teh_plastik: { haus: 35 },
};

export function isEdible(itemId: ItemId): boolean {
  return FOOD[itemId] !== undefined;
}
