import { describe, expect, it } from 'vitest';
import type { TaskSpec } from '../../../content/tasks';
import { bareState, withStock } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import type { GameState } from '../../state';
import { dayStartTime } from '../../time';
import { addToday } from '../stats';
import { distinctStocked, sinceMorning, sinceNow, taskProgress, totals } from '../tasks';

const base = (): GameState => atTime(bareState(), 10);

describe('totals and starting points', () => {
  it('adds today to every day before it', () => {
    const state = addToday(
      { ...base(), stats: { ...base().stats, lifetime: { ...base().stats.lifetime, served: 30 } } },
      { served: 5 },
    );
    expect(totals(state).served).toBe(35);
    expect(sinceNow(state)).toEqual({ at: state.clock.t, base: totals(state) });
    expect(sinceMorning(state)).toEqual({
      at: dayStartTime(state.clock.day),
      base: state.stats.lifetime,
    });
  });
});

describe('distinctStocked', () => {
  it('counts shelf goods with units, never digital goods', () => {
    const state = withStock(base(), { kopi_sachet: 3, garam: 0, gula_pasir: 1, pulsa_10k: 4 });
    expect(distinctStocked(state)).toBe(2);
  });
});

describe('taskProgress', () => {
  const from = (state: GameState) => sinceNow(state);

  it('counts served customers, stars, chats, gifts and sweeps since the goal was set', () => {
    const start = base();
    const since = from(start);
    const later = addToday(start, { served: 7, fiveStars: 2, talks: 3, gifts: 1, sweeps: 4 });
    const check = (task: TaskSpec) => taskProgress(later, task, since);
    expect(check({ kind: 'serve', count: 7 })).toEqual({ current: 7, target: 7, done: true });
    expect(check({ kind: 'fiveStars', count: 3 }).done).toBe(false);
    expect(check({ kind: 'talks', count: 3 }).current).toBe(3);
    expect(check({ kind: 'gifts', count: 1 }).done).toBe(true);
    expect(check({ kind: 'sweeps', count: 5 }).current).toBe(4);
  });

  it('measures profit made since the goal was set', () => {
    const start = addToday(base(), { revenue: 50_000, cogs: 30_000 });
    const since = from(start);
    const later = addToday(start, { revenue: 40_000, cogs: 10_000, fees: 5_000 });
    expect(taskProgress(later, { kind: 'profit', amount: 25_000 }, since)).toEqual({
      current: 25_000,
      target: 25_000,
      done: true,
    });
  });

  it('reads the current shelf, reputation, renovations and friendships', () => {
    const state = withStock({ ...base(), reputation: 61.8 }, { kopi_sachet: 2 });
    const since = from(state);
    expect(taskProgress(state, { kind: 'distinctStocked', count: 2 }, since).current).toBe(1);
    expect(taskProgress(state, { kind: 'reputation', min: 61 }, since)).toEqual({
      current: 61,
      target: 61,
      done: true,
    });
    expect(taskProgress(state, { kind: 'ownUpgrade', upgradeId: 'kipas' }, since).done).toBe(false);
    const owned = { ...state, progression: { ...state.progression, upgrades: ['kipas' as const] } };
    expect(taskProgress(owned, { kind: 'ownUpgrade', upgradeId: 'kipas' }, since).done).toBe(true);
    const friend = {
      ...state,
      npcs: { ...state.npcs, dede: { ...state.npcs.dede, affinity: 40 } },
    };
    expect(taskProgress(friend, { kind: 'affinity', npcId: 'dede', min: 40 }, since).done).toBe(
      true,
    );
  });

  it('needs a chat with the resident after the goal was set', () => {
    const state = base();
    const since = from(state);
    const task: TaskSpec = { kind: 'talkTo', npcId: 'dede' };
    const chat = (at: number | null): GameState => ({
      ...state,
      npcs: { ...state.npcs, dede: { ...state.npcs.dede, lastTalkAt: at } },
    });
    expect(taskProgress(chat(null), task, since).done).toBe(false);
    expect(taskProgress(chat(since.at - 1), task, since).done).toBe(false);
    expect(taskProgress(chat(since.at), task, since).done).toBe(true);
  });

  it('never finishes a delivery by itself', () => {
    const state = withStock(base(), { kopi_sachet: 20 });
    expect(
      taskProgress(
        state,
        { kind: 'deliver', npcId: 'dede', itemId: 'kopi_sachet', qty: 2 },
        from(state),
      ),
    ).toEqual({ current: 0, target: 2, done: false });
  });
});
