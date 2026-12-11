import type { UpgradeId } from './upgrades';

/**
 * Everything the warung can sell. Names live in i18n (`items.<id>`); prices are
 * integer Rupiah per unit and get tuned by the balance test.
 */

export const CATEGORIES = [
  'sembako',
  'minuman',
  'snack',
  'rumah_tangga',
  'gas',
  'digital',
  'musiman',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const ITEM_IDS = [
  'mi_instan_goreng',
  'mi_instan_kuah',
  'beras_liter',
  'minyak_goreng',
  'gula_pasir',
  'garam',
  'kopi_sachet',
  'teh_celup',
  'kecap_sachet',
  'telur',
  'air_mineral',
  'teh_kemasan',
  'susu_kotak',
  'minuman_dingin',
  'es_teh_plastik',
  'es_batu',
  'kerupuk',
  'roti',
  'permen',
  'keripik_singkong',
  'biskuit_sachet',
  'wafer',
  'sabun_mandi',
  'sampo_sachet',
  'deterjen_sachet',
  'lilin',
  'korek_api',
  'pasta_gigi',
  'baterai_aa',
  'obat_nyamuk',
  'gas_lpg',
  'pulsa_10k',
  'pulsa_25k',
  'paket_data',
  'token_20k',
  'token_50k',
  'sirup_botol',
  'biskuit_kaleng',
  'bendera_kecil',
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

export type IconShape =
  | 'pillow'
  | 'bag'
  | 'bottle'
  | 'sachet'
  | 'box'
  | 'carton'
  | 'cup'
  | 'egg'
  | 'bar'
  | 'candle'
  | 'can'
  | 'tube'
  | 'battery'
  | 'coil'
  | 'gas'
  | 'card'
  | 'flag'
  | 'cube'
  | 'bread'
  | 'candy'
  | 'matches';

/** How the item's inline SVG icon is drawn: a shape in two colours. */
export interface IconSpec {
  readonly shape: IconShape;
  readonly fg: string;
  readonly bg: string;
}

export type TimeCurve = 'flat' | 'morning' | 'noon' | 'evening';

export interface ItemDef {
  readonly id: ItemId;
  readonly category: Category;
  /** Supplier cost per unit, before the weekly market multiplier. */
  readonly buyPrice: number;
  /** Fair price customers expect; a multiple of Rp 500. */
  readonly refPrice: number;
  /** Units in one supplier pack. */
  readonly packSize: number;
  /** Shelf space one pack takes up. */
  readonly shelfSlots: number;
  readonly unlockLevel: number;
  /** Spoils this many days after being shelved. */
  readonly perishableDays?: number;
  /** Only sold around this season. */
  readonly season?: 'lebaran' | 'agustusan';
  /** Can only be stocked once this upgrade is installed (cold goods need the kulkas). */
  readonly needsUpgrade?: UpgradeId;
  readonly demandWeight: number;
  readonly curve: TimeCurve;
  readonly icon: IconSpec;
}

type Spec = Omit<ItemDef, 'id' | 'curve'> & { readonly curve?: TimeCurve };

const DEFS: Readonly<Record<ItemId, Spec>> = {
  mi_instan_goreng: {
    category: 'sembako',
    buyPrice: 2_600,
    refPrice: 3_500,
    packSize: 10,
    shelfSlots: 2,
    unlockLevel: 1,
    demandWeight: 10,
    curve: 'evening',
    icon: { shape: 'pillow', fg: '#d9312b', bg: '#f6c445' },
  },
  mi_instan_kuah: {
    category: 'sembako',
    buyPrice: 2_500,
    refPrice: 3_500,
    packSize: 10,
    shelfSlots: 2,
    unlockLevel: 1,
    demandWeight: 8,
    curve: 'evening',
    icon: { shape: 'pillow', fg: '#2f7d3a', bg: '#f6c445' },
  },
  beras_liter: {
    category: 'sembako',
    buyPrice: 12_000,
    refPrice: 14_000,
    packSize: 5,
    shelfSlots: 3,
    unlockLevel: 1,
    demandWeight: 5,
    curve: 'morning',
    icon: { shape: 'bag', fg: '#f4efe2', bg: '#7a9a4a' },
  },
  minyak_goreng: {
    category: 'sembako',
    buyPrice: 15_000,
    refPrice: 17_500,
    packSize: 6,
    shelfSlots: 2,
    unlockLevel: 1,
    demandWeight: 4,
    curve: 'morning',
    icon: { shape: 'bottle', fg: '#f2b632', bg: '#2f7d3a' },
  },
  gula_pasir: {
    category: 'sembako',
    buyPrice: 4_500,
    refPrice: 5_500,
    packSize: 10,
    shelfSlots: 2,
    unlockLevel: 1,
    demandWeight: 5,
    curve: 'morning',
    icon: { shape: 'bag', fg: '#ffffff', bg: '#3c7fb8' },
  },
  garam: {
    category: 'sembako',
    buyPrice: 2_000,
    refPrice: 3_000,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 2,
    icon: { shape: 'sachet', fg: '#ffffff', bg: '#3c7fb8' },
  },
  kopi_sachet: {
    category: 'sembako',
    buyPrice: 1_200,
    refPrice: 2_000,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 9,
    curve: 'morning',
    icon: { shape: 'sachet', fg: '#f2d6a2', bg: '#5a3826' },
  },
  teh_celup: {
    category: 'sembako',
    buyPrice: 5_000,
    refPrice: 7_000,
    packSize: 6,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 3,
    curve: 'morning',
    icon: { shape: 'box', fg: '#f6c445', bg: '#2f7d3a' },
  },
  kecap_sachet: {
    category: 'sembako',
    buyPrice: 600,
    refPrice: 1_000,
    packSize: 12,
    shelfSlots: 1,
    unlockLevel: 2,
    demandWeight: 3,
    curve: 'evening',
    icon: { shape: 'sachet', fg: '#f6c445', bg: '#2b1d18' },
  },
  telur: {
    category: 'sembako',
    buyPrice: 2_000,
    refPrice: 2_500,
    packSize: 10,
    shelfSlots: 2,
    unlockLevel: 4,
    perishableDays: 10,
    demandWeight: 6,
    curve: 'morning',
    icon: { shape: 'egg', fg: '#c98a54', bg: '#f6e6cf' },
  },
  air_mineral: {
    category: 'minuman',
    buyPrice: 2_500,
    refPrice: 3_500,
    packSize: 12,
    shelfSlots: 2,
    unlockLevel: 2,
    demandWeight: 8,
    curve: 'noon',
    icon: { shape: 'bottle', fg: '#3c9ed8', bg: '#e6f4fb' },
  },
  teh_kemasan: {
    category: 'minuman',
    buyPrice: 3_000,
    refPrice: 4_500,
    packSize: 12,
    shelfSlots: 2,
    unlockLevel: 2,
    demandWeight: 6,
    curve: 'noon',
    icon: { shape: 'carton', fg: '#2f7d3a', bg: '#d94f2b' },
  },
  susu_kotak: {
    category: 'minuman',
    buyPrice: 3_500,
    refPrice: 5_000,
    packSize: 12,
    shelfSlots: 2,
    unlockLevel: 2,
    demandWeight: 4,
    curve: 'morning',
    icon: { shape: 'carton', fg: '#3c7fb8', bg: '#ffffff' },
  },
  minuman_dingin: {
    category: 'minuman',
    buyPrice: 4_500,
    refPrice: 6_500,
    packSize: 12,
    shelfSlots: 2,
    unlockLevel: 6,
    needsUpgrade: 'kulkas',
    demandWeight: 6,
    curve: 'noon',
    icon: { shape: 'bottle', fg: '#d9312b', bg: '#ffffff' },
  },
  es_teh_plastik: {
    category: 'minuman',
    buyPrice: 1_500,
    refPrice: 3_000,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 6,
    needsUpgrade: 'kulkas',
    perishableDays: 1,
    demandWeight: 7,
    curve: 'noon',
    icon: { shape: 'cup', fg: '#b5651d', bg: '#e6f4fb' },
  },
  es_batu: {
    category: 'minuman',
    buyPrice: 400,
    refPrice: 1_000,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 6,
    needsUpgrade: 'kulkas',
    perishableDays: 1,
    demandWeight: 3,
    curve: 'noon',
    icon: { shape: 'cube', fg: '#bfe6f7', bg: '#3c9ed8' },
  },
  kerupuk: {
    category: 'snack',
    buyPrice: 400,
    refPrice: 1_000,
    packSize: 20,
    shelfSlots: 2,
    unlockLevel: 2,
    demandWeight: 6,
    curve: 'noon',
    icon: { shape: 'bag', fg: '#f6e6cf', bg: '#e08a63' },
  },
  roti: {
    category: 'snack',
    buyPrice: 2_500,
    refPrice: 3_500,
    packSize: 6,
    shelfSlots: 1,
    unlockLevel: 2,
    perishableDays: 4,
    demandWeight: 4,
    curve: 'morning',
    icon: { shape: 'bread', fg: '#c98a54', bg: '#f6e6cf' },
  },
  permen: {
    category: 'snack',
    buyPrice: 300,
    refPrice: 500,
    packSize: 30,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 5,
    icon: { shape: 'candy', fg: '#e0458a', bg: '#fbe1ec' },
  },
  keripik_singkong: {
    category: 'snack',
    buyPrice: 1_200,
    refPrice: 2_000,
    packSize: 10,
    shelfSlots: 2,
    unlockLevel: 2,
    demandWeight: 4,
    curve: 'noon',
    icon: { shape: 'bag', fg: '#f6c445', bg: '#d9312b' },
  },
  biskuit_sachet: {
    category: 'snack',
    buyPrice: 1_500,
    refPrice: 2_500,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 2,
    demandWeight: 4,
    icon: { shape: 'pillow', fg: '#c98a54', bg: '#3c7fb8' },
  },
  wafer: {
    category: 'snack',
    buyPrice: 1_600,
    refPrice: 2_500,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 3,
    demandWeight: 4,
    icon: { shape: 'bar', fg: '#f6e6cf', bg: '#8a4b2a' },
  },
  sabun_mandi: {
    category: 'rumah_tangga',
    buyPrice: 2_800,
    refPrice: 4_000,
    packSize: 6,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 3,
    curve: 'morning',
    icon: { shape: 'bar', fg: '#ffffff', bg: '#2f8f8a' },
  },
  sampo_sachet: {
    category: 'rumah_tangga',
    buyPrice: 700,
    refPrice: 1_000,
    packSize: 12,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 4,
    curve: 'morning',
    icon: { shape: 'sachet', fg: '#ffffff', bg: '#8a4fb8' },
  },
  deterjen_sachet: {
    category: 'rumah_tangga',
    buyPrice: 700,
    refPrice: 1_000,
    packSize: 12,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 4,
    curve: 'morning',
    icon: { shape: 'sachet', fg: '#f6c445', bg: '#3c7fb8' },
  },
  lilin: {
    category: 'rumah_tangga',
    buyPrice: 1_000,
    refPrice: 2_000,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 1,
    curve: 'evening',
    icon: { shape: 'candle', fg: '#f6c445', bg: '#f4efe2' },
  },
  korek_api: {
    category: 'rumah_tangga',
    buyPrice: 1_000,
    refPrice: 1_500,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 1,
    demandWeight: 2,
    curve: 'evening',
    icon: { shape: 'matches', fg: '#d9312b', bg: '#f6c445' },
  },
  pasta_gigi: {
    category: 'rumah_tangga',
    buyPrice: 6_000,
    refPrice: 8_000,
    packSize: 6,
    shelfSlots: 1,
    unlockLevel: 3,
    demandWeight: 2,
    curve: 'morning',
    icon: { shape: 'tube', fg: '#d9312b', bg: '#ffffff' },
  },
  baterai_aa: {
    category: 'rumah_tangga',
    buyPrice: 3_000,
    refPrice: 5_000,
    packSize: 4,
    shelfSlots: 1,
    unlockLevel: 3,
    demandWeight: 1,
    icon: { shape: 'battery', fg: '#f6c445', bg: '#2b2420' },
  },
  obat_nyamuk: {
    category: 'rumah_tangga',
    buyPrice: 2_500,
    refPrice: 3_500,
    packSize: 6,
    shelfSlots: 1,
    unlockLevel: 3,
    demandWeight: 2,
    curve: 'evening',
    icon: { shape: 'coil', fg: '#2f7d3a', bg: '#d8ecd0' },
  },
  gas_lpg: {
    category: 'gas',
    buyPrice: 17_000,
    refPrice: 21_000,
    packSize: 3,
    shelfSlots: 4,
    unlockLevel: 3,
    demandWeight: 3,
    icon: { shape: 'gas', fg: '#ffffff', bg: '#7fb13a' },
  },
  pulsa_10k: {
    category: 'digital',
    buyPrice: 10_500,
    refPrice: 12_000,
    packSize: 1,
    shelfSlots: 0,
    unlockLevel: 5,
    demandWeight: 4,
    icon: { shape: 'card', fg: '#ffffff', bg: '#d9312b' },
  },
  pulsa_25k: {
    category: 'digital',
    buyPrice: 25_500,
    refPrice: 27_500,
    packSize: 1,
    shelfSlots: 0,
    unlockLevel: 5,
    demandWeight: 2,
    icon: { shape: 'card', fg: '#ffffff', bg: '#a52422' },
  },
  paket_data: {
    category: 'digital',
    buyPrice: 22_000,
    refPrice: 25_000,
    packSize: 1,
    shelfSlots: 0,
    unlockLevel: 5,
    demandWeight: 3,
    icon: { shape: 'card', fg: '#ffffff', bg: '#3c7fb8' },
  },
  token_20k: {
    category: 'digital',
    buyPrice: 20_500,
    refPrice: 22_500,
    packSize: 1,
    shelfSlots: 0,
    unlockLevel: 5,
    demandWeight: 2,
    icon: { shape: 'card', fg: '#2b2420', bg: '#f6c445' },
  },
  token_50k: {
    category: 'digital',
    buyPrice: 50_500,
    refPrice: 53_000,
    packSize: 1,
    shelfSlots: 0,
    unlockLevel: 5,
    demandWeight: 1,
    icon: { shape: 'card', fg: '#2b2420', bg: '#e8a92a' },
  },
  sirup_botol: {
    category: 'musiman',
    buyPrice: 11_000,
    refPrice: 15_000,
    packSize: 6,
    shelfSlots: 2,
    unlockLevel: 9,
    season: 'lebaran',
    demandWeight: 5,
    icon: { shape: 'bottle', fg: '#d9312b', bg: '#fbe1ec' },
  },
  biskuit_kaleng: {
    category: 'musiman',
    buyPrice: 35_000,
    refPrice: 45_000,
    packSize: 3,
    shelfSlots: 2,
    unlockLevel: 9,
    season: 'lebaran',
    demandWeight: 3,
    icon: { shape: 'can', fg: '#f6c445', bg: '#2a4d8f' },
  },
  bendera_kecil: {
    category: 'musiman',
    buyPrice: 1_500,
    refPrice: 3_000,
    packSize: 10,
    shelfSlots: 1,
    unlockLevel: 1,
    season: 'agustusan',
    demandWeight: 4,
    icon: { shape: 'flag', fg: '#d9312b', bg: '#ffffff' },
  },
};

export const ITEMS: Readonly<Record<ItemId, ItemDef>> = Object.fromEntries(
  ITEM_IDS.map((id) => [id, { curve: 'flat', ...DEFS[id], id }]),
) as Record<ItemId, ItemDef>;

export const ITEM_LIST: readonly ItemDef[] = ITEM_IDS.map((id) => ITEMS[id]);

export function isItemId(value: string): value is ItemId {
  return (ITEM_IDS as readonly string[]).includes(value);
}
