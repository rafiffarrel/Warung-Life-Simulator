/**
 * Warung upgrades (brief §6.2). Each one costs money, needs a warung level,
 * shows up as a prop in the warung and changes the game only through its
 * effects, which `computeModifiers` adds up. Village events use the same
 * effect kinds. Names live in i18n.
 */
import type { Category, ItemId } from './items';

export const UPGRADE_IDS = [
  'rak_1',
  'etalase',
  'lampu_terang',
  'papan_nama',
  'kipas',
  'rak_2',
  'radio',
  'qris',
  'rak_3',
  'kulkas',
  'cctv',
  'wifi',
  'bale_bale',
] as const;
export type UpgradeId = (typeof UPGRADE_IDS)[number];

/** Something the warung can do only with the right upgrade. */
export type Feature = 'qris' | 'cold' | 'cctv';

export type EffectSpec =
  | {
      readonly kind:
        | 'patienceMult'
        | 'arrivalMult'
        | 'eveningArrivalMult'
        | 'counterDecayMult'
        | 'perishMult'
        | 'honestyBonus';
      readonly value: number;
    }
  | { readonly kind: 'shelfSlots' | 'queueSlots'; readonly value: number }
  | { readonly kind: 'categoryDemand'; readonly category: Category; readonly value: number }
  | { readonly kind: 'itemDemand'; readonly itemId: ItemId; readonly value: number }
  /** Added chance that a customer picks up one more item (Lebaran spending). */
  | { readonly kind: 'extraLine'; readonly value: number }
  | { readonly kind: 'enable'; readonly feature: Feature }
  /** Switches a feature off while it lasts (a power cut stops QRIS and the kulkas). */
  | { readonly kind: 'disable'; readonly feature: Feature };

export interface UpgradeDef {
  readonly id: UpgradeId;
  readonly cost: number;
  /** Warung level needed to buy it. */
  readonly level: number;
  readonly effects: readonly EffectSpec[];
}

type Spec = Omit<UpgradeDef, 'id'>;

const DEFS: Readonly<Record<UpgradeId, Spec>> = {
  rak_1: { cost: 150_000, level: 1, effects: [{ kind: 'shelfSlots', value: 12 }] },
  etalase: {
    cost: 250_000,
    level: 2,
    effects: [
      { kind: 'shelfSlots', value: 6 },
      { kind: 'categoryDemand', category: 'snack', value: 1.3 },
    ],
  },
  lampu_terang: {
    cost: 150_000,
    level: 2,
    effects: [{ kind: 'eveningArrivalMult', value: 1.3 }],
  },
  papan_nama: { cost: 200_000, level: 3, effects: [{ kind: 'arrivalMult', value: 1.1 }] },
  kipas: {
    cost: 300_000,
    level: 3,
    effects: [
      { kind: 'patienceMult', value: 1.1 },
      { kind: 'counterDecayMult', value: 0.8 },
    ],
  },
  rak_2: { cost: 300_000, level: 3, effects: [{ kind: 'shelfSlots', value: 12 }] },
  radio: { cost: 350_000, level: 4, effects: [{ kind: 'patienceMult', value: 1.15 }] },
  qris: { cost: 400_000, level: 5, effects: [{ kind: 'enable', feature: 'qris' }] },
  rak_3: { cost: 450_000, level: 5, effects: [{ kind: 'shelfSlots', value: 16 }] },
  kulkas: {
    cost: 1_500_000,
    level: 6,
    effects: [
      { kind: 'enable', feature: 'cold' },
      { kind: 'perishMult', value: 1.5 },
      { kind: 'categoryDemand', category: 'minuman', value: 1.2 },
    ],
  },
  cctv: {
    cost: 1_000_000,
    level: 7,
    effects: [
      { kind: 'honestyBonus', value: 0.25 },
      { kind: 'enable', feature: 'cctv' },
    ],
  },
  wifi: {
    cost: 750_000,
    level: 8,
    effects: [
      { kind: 'patienceMult', value: 1.1 },
      { kind: 'categoryDemand', category: 'snack', value: 1.2 },
      { kind: 'categoryDemand', category: 'minuman', value: 1.2 },
    ],
  },
  bale_bale: {
    cost: 1_200_000,
    level: 9,
    effects: [
      { kind: 'queueSlots', value: 2 },
      { kind: 'patienceMult', value: 1.1 },
      { kind: 'arrivalMult', value: 1.1 },
    ],
  },
};

export const UPGRADES: Readonly<Record<UpgradeId, UpgradeDef>> = Object.fromEntries(
  UPGRADE_IDS.map((id) => [id, { ...DEFS[id], id }]),
) as Record<UpgradeId, UpgradeDef>;

export const UPGRADE_LIST: readonly UpgradeDef[] = UPGRADE_IDS.map((id) => UPGRADES[id]);

export function isUpgradeId(value: string): value is UpgradeId {
  return (UPGRADE_IDS as readonly string[]).includes(value);
}
