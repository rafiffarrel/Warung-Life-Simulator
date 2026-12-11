import { describe, expect, it } from 'vitest';
import { STATS } from '../../config/game';
import { ITEM_IDS } from '../../content/items';
import { DENOMS, walletTotal } from '../money';
import { createInitialState, type DayReport, type GameState } from '../state';
import { averageStars } from '../systems/stats';
import { shopBot } from './support/bot';
import { hashState } from './support/hash';
import { runSim } from './support/run';

/** Two semesters: the M5 acceptance run (plan §12). */
const DAYS = 60;

/** Ticks until the clock reaches day `day`, with the bot playing. */
function playUntilDay(start: GameState, day: number): ReturnType<typeof runSim> {
  const bot = shopBot();
  let state = start;
  const events = [];
  while (state.clock.day < day) {
    const chunk = runSim(state, 2_000, bot);
    state = chunk.state;
    events.push(...chunk.events);
  }
  return { state, events };
}

const isWholeNonNegative = (n: number): boolean => Number.isInteger(n) && n >= 0;

function checkInvariants(state: GameState): void {
  expect(isWholeNonNegative(state.wallet.savings)).toBe(true);
  expect(isWholeNonNegative(state.wallet.jar)).toBe(true);
  expect(isWholeNonNegative(state.wallet.digital)).toBe(true);
  expect(isWholeNonNegative(state.bills.rentOwed)).toBe(true);
  expect(isWholeNonNegative(state.bills.coopLoan)).toBe(true);
  for (const d of DENOMS) expect(isWholeNonNegative(state.wallet.drawer[d])).toBe(true);
  for (const id of ITEM_IDS) {
    for (const batch of state.shop.shelf[id] ?? []) {
      expect(batch.qty).toBeGreaterThan(0);
      expect(isWholeNonNegative(batch.cost)).toBe(true);
    }
  }
  for (const box of state.boxes) {
    for (const line of box.lines) expect(isWholeNonNegative(line.units)).toBe(true);
  }
  expect(state.reputation).toBeGreaterThanOrEqual(0);
  expect(state.reputation).toBeLessThanOrEqual(100);
  expect(JSON.stringify(state)).not.toMatch(/NaN|null,null|Infinity/);
  expect(JSON.parse(JSON.stringify(state))).toEqual(state);
}

describe(`headless ${DAYS} days with the shop bot`, () => {
  const run = playUntilDay(createInitialState(20_260_801), DAYS + 1);
  const days: readonly DayReport[] = run.state.stats.days;

  it('runs every day without breaking any invariant', () => {
    expect(days).toHaveLength(Math.min(DAYS, STATS.daysKept));
    checkInvariants(run.state);
    for (const report of days) {
      for (const key of ['revenue', 'cogs', 'fees', 'spoiled', 'changeLost', 'restock'] as const) {
        expect(isWholeNonNegative(report[key])).toBe(true);
      }
      expect(Number.isInteger(report.profit)).toBe(true);
    }
  });

  it('serves a busy warung with good ratings and earns its keep', () => {
    const served = days.reduce((sum, d) => sum + d.served, 0);
    expect(served / days.length).toBeGreaterThan(10);
    for (const d of days) if (d.served > 0) expect(averageStars(d)).toBeGreaterThan(4);
    const start = walletTotal(createInitialState(20_260_801).wallet);
    // Money spent on UKT and renovations still counts as earned.
    const { lifetime, today } = run.state.stats;
    const spentWell = lifetime.tuition + today.tuition + lifetime.investment + today.investment;
    expect(walletTotal(run.state.wallet) + run.state.wallet.jar + spentWell).toBeGreaterThan(start);
    expect(days.reduce((sum, d) => sum + d.profit, 0)).toBeGreaterThan(0);
  });

  it('moves the warung up to level 3 and pays two semesters of UKT on time', () => {
    expect(run.state.progression.level).toBeGreaterThanOrEqual(3);
    const paid = run.state.bills.tuitionPaid;
    expect(paid.map((p) => p.semester)).toEqual(expect.arrayContaining([1, 2]));
    for (const p of paid) expect(p).toMatchObject({ late: false, coop: false });
    expect(run.state.bills.coopLoan).toBe(0);
    expect(run.state.story.pending?.beat ?? run.state.story.seen.at(-1)).toBeDefined();
  });

  it('prints the balance table for tuning config/game.ts', () => {
    const table = days.map((d) => ({
      day: d.day,
      served: d.served,
      revenue: d.revenue,
      profit: d.profit,
      rejected: d.rejectedPrice + d.rejectedStockout + d.rejectedPatience,
      stars: averageStars(d)?.toFixed(2) ?? '-',
      rep: d.repEnd.toFixed(1),
      rent: d.rent,
      ukt: d.tuition,
      reno: d.investment,
    }));
    console.table(table);
    console.log(`money after ${DAYS} days: Rp ${walletTotal(run.state.wallet)}`);
    console.log(
      `level ${run.state.progression.level}, upgrades ${run.state.progression.upgrades.join(', ')}`,
    );
    console.log(JSON.stringify(run.state.bills.tuitionPaid));
    expect(table).toHaveLength(days.length);
  });

  it('is deterministic, also across a save/load in the middle of a busy day', () => {
    const seed = 99;
    const whole = runSim(createInitialState(seed), 30_000, shopBot());
    const half = runSim(createInitialState(seed), 9_000, shopBot());
    expect(half.state.customers.length + half.state.orders.length).toBeGreaterThan(0);
    const reloaded = JSON.parse(JSON.stringify(half.state)) as GameState;
    const rest = runSim(reloaded, 21_000, shopBot());
    expect(hashState(rest.state)).toBe(hashState(whole.state));
    expect(whole.state.clock.day).toBeGreaterThan(2);
  });
});
