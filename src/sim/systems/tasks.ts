import { ITEMS, type ItemId } from '../../content/items';
import type { CountKind, TaskSpec } from '../../content/tasks';
import type { GameState, Since, Totals } from '../state';
import { dayStartTime } from '../time';
import { unitsOf } from './inventory';
import { owns } from './modifiers';
import { addTotals, profitOf, type DayCounter } from './stats';

/** Every finished day plus today so far. */
export const totals = (state: GameState): Totals =>
  addTotals(state.stats.lifetime, state.stats.today);

/** A goal set now counts from this moment. */
export const sinceNow = (state: GameState): Since => ({ at: state.clock.t, base: totals(state) });

/** Daily tasks count from this morning: lifetime holds every day before today. */
export const sinceMorning = (state: GameState): Since => ({
  at: dayStartTime(state.clock.day),
  base: state.stats.lifetime,
});

const COUNT_FIELD: Readonly<Record<CountKind, DayCounter>> = {
  serve: 'served',
  fiveStars: 'fiveStars',
  talks: 'talks',
  gifts: 'gifts',
  sweeps: 'sweeps',
  fish: 'fish',
  jobs: 'jobs',
  joined: 'joined',
};

/** Different shelf goods with at least one unit in stock. */
export function distinctStocked(state: GameState): number {
  return (Object.keys(state.shop.shelf) as ItemId[]).filter(
    (id) => ITEMS[id].category !== 'digital' && unitsOf(state.shop.shelf, id) > 0,
  ).length;
}

export interface TaskProgress {
  readonly current: number;
  readonly target: number;
  readonly done: boolean;
}

const progress = (current: number, target: number): TaskProgress => ({
  current,
  target,
  done: current >= target,
});

/**
 * How far a goal is, counted from `from`. Deliveries only move when goods
 * are handed over in a chat, so they never finish here.
 */
export function taskProgress(
  state: GameState,
  task: TaskSpec,
  from: Since,
  now: Totals = totals(state),
): TaskProgress {
  switch (task.kind) {
    case 'serve':
    case 'fiveStars':
    case 'talks':
    case 'gifts':
    case 'sweeps':
    case 'fish':
    case 'jobs':
    case 'joined': {
      const field = COUNT_FIELD[task.kind];
      return progress(now[field] - from.base[field], task.count);
    }
    case 'profit':
      return progress(profitOf(now) - profitOf(from.base), task.amount);
    case 'distinctStocked':
      return progress(distinctStocked(state), task.count);
    case 'reputation':
      return progress(Math.floor(state.reputation), task.min);
    case 'ownUpgrade':
      return progress(owns(state, task.upgradeId) ? 1 : 0, 1);
    case 'affinity':
      return progress(Math.floor(state.npcs[task.npcId].affinity), task.min);
    case 'talkTo': {
      const at = state.npcs[task.npcId].lastTalkAt;
      return progress(at !== null && at >= from.at ? 1 : 0, 1);
    }
    case 'deliver':
      return { current: 0, target: task.qty, done: false };
  }
}
