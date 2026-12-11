/**
 * Goals shared by warung levels, missions and daily tasks (plan §4.5). Count
 * goals measure what happened since the goal was set; the others read the
 * state as it is now.
 */
import type { ItemId } from './items';
import type { NpcId } from './npcs';
import type { UpgradeId } from './upgrades';

/** Running totals a count goal can measure. */
export type CountKind =
  'serve' | 'fiveStars' | 'talks' | 'gifts' | 'sweeps' | 'fish' | 'jobs' | 'joined';

export type TaskSpec =
  | { readonly kind: CountKind; readonly count: number }
  /** Warung profit (plan's profit formula, D-84). */
  | { readonly kind: 'profit'; readonly amount: number }
  /** Different shelf goods in stock right now. */
  | { readonly kind: 'distinctStocked'; readonly count: number }
  | { readonly kind: 'reputation'; readonly min: number }
  | { readonly kind: 'ownUpgrade'; readonly upgradeId: UpgradeId }
  | { readonly kind: 'affinity'; readonly npcId: NpcId; readonly min: number }
  /** A chat with this resident after the goal was set. */
  | { readonly kind: 'talkTo'; readonly npcId: NpcId }
  /** Hand over goods from the shelf in a chat; they pay the fair price. */
  | {
      readonly kind: 'deliver';
      readonly npcId: NpcId;
      readonly itemId: ItemId;
      readonly qty: number;
    };

export type TaskKind = TaskSpec['kind'];
