import { CATEGORIES, type Category } from '../../content/items';
import { UPGRADES, type Feature, type UpgradeId } from '../../content/upgrades';
import type { GameState } from '../state';

/** Everything the installed upgrades change, added up (brief §6.2). */
export interface Modifiers {
  /** Extra shelf slots and queue places. */
  readonly shelfSlots: number;
  readonly queueSlots: number;
  readonly patienceMult: number;
  readonly arrivalMult: number;
  /** Arrivals in the evening (EVENING hours) on top of `arrivalMult`. */
  readonly eveningArrivalMult: number;
  /** Need decay while serving at the counter. */
  readonly counterDecayMult: number;
  /** Days perishables keep. */
  readonly perishMult: number;
  /** Added to a customer's chance of handing back extra change. */
  readonly honestyBonus: number;
  readonly categoryDemand: Readonly<Record<Category, number>>;
  readonly features: ReadonlySet<Feature>;
}

const cache = new WeakMap<readonly UpgradeId[], Modifiers>();

function build(upgrades: readonly UpgradeId[]): Modifiers {
  const categoryDemand = Object.fromEntries(CATEGORIES.map((c) => [c, 1])) as Record<
    Category,
    number
  >;
  const features = new Set<Feature>();
  const totals = {
    shelfSlots: 0,
    queueSlots: 0,
    patienceMult: 1,
    arrivalMult: 1,
    eveningArrivalMult: 1,
    counterDecayMult: 1,
    perishMult: 1,
    honestyBonus: 0,
  };
  for (const id of upgrades) {
    for (const effect of UPGRADES[id].effects) {
      switch (effect.kind) {
        case 'shelfSlots':
        case 'queueSlots':
        case 'honestyBonus':
          totals[effect.kind] += effect.value;
          break;
        case 'patienceMult':
        case 'arrivalMult':
        case 'eveningArrivalMult':
        case 'counterDecayMult':
        case 'perishMult':
          totals[effect.kind] *= effect.value;
          break;
        case 'categoryDemand':
          categoryDemand[effect.category] *= effect.value;
          break;
        case 'enable':
          features.add(effect.feature);
          break;
      }
    }
  }
  return { ...totals, categoryDemand, features };
}

/** The one place upgrade effects are applied from; cached per upgrade list. */
export function computeModifiers(state: GameState): Modifiers {
  const { upgrades } = state.progression;
  const cached = cache.get(upgrades);
  if (cached) return cached;
  const mods = build(upgrades);
  cache.set(upgrades, mods);
  return mods;
}

export const hasFeature = (state: GameState, feature: Feature): boolean =>
  computeModifiers(state).features.has(feature);

export const owns = (state: GameState, upgradeId: UpgradeId): boolean =>
  state.progression.upgrades.includes(upgradeId);
