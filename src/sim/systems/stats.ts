import { STATS } from '../../config/game';
import type { ItemId } from '../../content/items';
import type { Rupiah } from '../money';
import type { CustomerLogEntry, DayReport, DayStats, GameState } from '../state';

export type DayCounter = Exclude<keyof DayStats, 'repStart'>;

/** Adds to today's counters. */
export function addToday(state: GameState, delta: Partial<Record<DayCounter, number>>): GameState {
  const today = { ...state.stats.today };
  for (const [key, value] of Object.entries(delta) as [DayCounter, number][]) today[key] += value;
  return { ...state, stats: { ...state.stats, today } };
}

export function recordItemSale(
  state: GameState,
  itemId: ItemId,
  units: number,
  revenue: Rupiah,
  cogs: Rupiah,
): GameState {
  const prev = state.stats.items[itemId] ?? { sold: 0, revenue: 0, cogs: 0 };
  const items = {
    ...state.stats.items,
    [itemId]: { sold: prev.sold + units, revenue: prev.revenue + revenue, cogs: prev.cogs + cogs },
  };
  return { ...state, stats: { ...state.stats, items } };
}

export function logCustomer(state: GameState, entry: CustomerLogEntry): GameState {
  const customerLog = [...state.stats.customerLog, entry].slice(-STATS.customerLogKept);
  return { ...state, stats: { ...state.stats, customerLog } };
}

/** Moves reputation by `delta`, kept within 0..100 and to two decimals. */
export function changeReputation(state: GameState, delta: number): GameState {
  if (delta === 0) return state;
  const next = Math.min(100, Math.max(0, state.reputation + delta));
  return { ...state, reputation: Math.round(next * 100) / 100 };
}

export function profitOf(stats: DayStats): Rupiah {
  return stats.revenue - stats.cogs - stats.fees - stats.spoiled - stats.changeLost;
}

/** The finished day as shown in the report and kept for Buku Kas. */
export function buildReport(state: GameState): DayReport {
  const { today } = state.stats;
  return { ...today, day: state.clock.day, repEnd: state.reputation, profit: profitOf(today) };
}

/** Average star rating of a day, or null before anyone was served. */
export function averageStars(stats: DayStats): number | null {
  return stats.served === 0 ? null : stats.starsTotal / stats.served;
}
