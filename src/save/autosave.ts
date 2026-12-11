/**
 * When the autosave slot is written (brief §9): at every day end, after major
 * actions such as purchases and level-ups, every minute, and when the tab is hidden.
 */
import type { Action } from '../sim/actions';
import type { SimEvent } from '../sim/events';

/** Sim events that trigger an autosave. */
export const AUTOSAVE_EVENTS = [
  'day/ended',
  'level/up',
  'upgrade/bought',
  'game/won',
] as const satisfies readonly SimEvent['type'][];

const MAJOR_ACTIONS: ReadonlySet<Action['type']> = new Set<Action['type']>([
  'market/order',
  'upgrade/buy',
  'kiosk/buy',
  'level/up',
  'tuition/pay',
  'rent/pay',
  'coop/repay',
  'reward/claim',
]);

/** Purchases, payments and level-ups are worth saving right away. */
export const isMajorAction = (type: Action['type']): boolean => MAJOR_ACTIONS.has(type);
