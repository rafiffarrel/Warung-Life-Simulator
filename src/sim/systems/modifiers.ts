import { CALENDAR_EVENTS, RANDOM_EVENTS, type EventId } from '../../content/events';
import { CATEGORIES, type Category, type ItemId } from '../../content/items';
import { UPGRADES, type EffectSpec, type Feature, type UpgradeId } from '../../content/upgrades';
import type { GameState } from '../state';
import { calendarEventsNow } from './calendar';

/** Everything the installed upgrades and the events running right now change, added up (brief §6.2, §8). */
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
  /** Added chance that a customer picks up one more item. */
  readonly extraLine: number;
  readonly categoryDemand: Readonly<Record<Category, number>>;
  /** Demand multipliers for single goods (candles in a power cut, kerupuk on 17 Agustus). */
  readonly itemDemand: Readonly<Partial<Record<ItemId, number>>>;
  readonly features: ReadonlySet<Feature>;
}

function build(effects: readonly EffectSpec[]): Modifiers {
  const categoryDemand = Object.fromEntries(CATEGORIES.map((c) => [c, 1])) as Record<
    Category,
    number
  >;
  const itemDemand: Partial<Record<ItemId, number>> = {};
  const enabled = new Set<Feature>();
  const disabled = new Set<Feature>();
  const totals = {
    shelfSlots: 0,
    queueSlots: 0,
    patienceMult: 1,
    arrivalMult: 1,
    eveningArrivalMult: 1,
    counterDecayMult: 1,
    perishMult: 1,
    honestyBonus: 0,
    extraLine: 0,
  };
  for (const effect of effects) {
    switch (effect.kind) {
      case 'shelfSlots':
      case 'queueSlots':
      case 'honestyBonus':
      case 'extraLine':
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
      case 'itemDemand':
        itemDemand[effect.itemId] = (itemDemand[effect.itemId] ?? 1) * effect.value;
        break;
      case 'enable':
        enabled.add(effect.feature);
        break;
      case 'disable':
        disabled.add(effect.feature);
        break;
    }
  }
  const features = new Set([...enabled].filter((f) => !disabled.has(f)));
  return { ...totals, categoryDemand, itemDemand, features };
}

/** Calendar events running now plus lasting random events (a power cut). */
export function activeEventIds(state: GameState): readonly EventId[] {
  const lasting = state.world.events.filter((e) => e.until > state.clock.t).map((e) => e.id);
  return [...calendarEventsNow(state.clock), ...lasting];
}

const effectsOf = (id: EventId): readonly EffectSpec[] =>
  id in CALENDAR_EVENTS
    ? CALENDAR_EVENTS[id as keyof typeof CALENDAR_EVENTS].effects
    : RANDOM_EVENTS[id as keyof typeof RANDOM_EVENTS].effects;

const cache = new WeakMap<readonly UpgradeId[], Map<string, Modifiers>>();

/** The one place upgrade and event effects are combined; cached per upgrade list and event set. */
export function computeModifiers(state: GameState): Modifiers {
  const { upgrades } = state.progression;
  const events = activeEventIds(state);
  const key = events.join(',');
  const byEvents = cache.get(upgrades) ?? new Map<string, Modifiers>();
  cache.set(upgrades, byEvents);
  const hit = byEvents.get(key);
  if (hit) return hit;
  const mods = build([
    ...upgrades.flatMap((id) => UPGRADES[id].effects),
    ...events.flatMap(effectsOf),
  ]);
  byEvents.set(key, mods);
  return mods;
}

export const hasFeature = (state: GameState, feature: Feature): boolean =>
  computeModifiers(state).features.has(feature);

export const owns = (state: GameState, upgradeId: UpgradeId): boolean =>
  state.progression.upgrades.includes(upgradeId);

/** An event is running right now (a calendar event, or a power cut). */
export const eventRunning = (state: GameState, id: EventId): boolean =>
  activeEventIds(state).includes(id);
