import { describe, expect, it } from 'vitest';
import { DEBT, REPUTATION } from '../../../config/game';
import type { NpcId } from '../../../content/npcs';
import { denomTotal } from '../../money';
import type { GameState } from '../../state';
import { bareState } from '../../__tests__/support/fixtures';
import {
  collectChance,
  collectDebt,
  forgiveDebt,
  owedBy,
  partOf,
  resolvePromises,
  totalOwed,
  writeDebt,
} from '../debt';

const LINES = [{ itemId: 'beras_liter' as const, qty: 1 }];

function owing(npcId: NpcId, amount: number, state: GameState = bareState()): GameState {
  return writeDebt(state, npcId, LINES, amount);
}

/** Pak Darmo standing next to `npcId`, who is outside. */
function besides(npcId: NpcId, state: GameState): GameState {
  const npc = { ...state.npcs[npcId], indoors: false, shopping: false };
  return {
    ...state,
    npcs: { ...state.npcs, [npcId]: npc },
    player: { ...state.player, pos: npc.pos },
  };
}

describe('the Buku Utang', () => {
  it('writes a debt with a promised payback day a few days out', () => {
    const state = owing('kangAsep', 7_000);
    const [debt] = state.debts;
    expect(debt).toMatchObject({ npcId: 'kangAsep', amount: 7_000, remaining: 7_000, asks: 0 });
    expect(debt?.promisedDay).toBeGreaterThanOrEqual(1 + DEBT.promiseDays[0]);
    expect(debt?.promisedDay).toBeLessThanOrEqual(1 + DEBT.promiseDays[1]);
    expect(state.nextId).toBe(bareState().nextId + 1);
    expect(owedBy(owing('kangAsep', 3_000, state), 'kangAsep')).toBe(10_000);
    expect(totalOwed(owing('dede', 500, state))).toBe(7_500);
  });

  it('pays in parts of whole coins', () => {
    expect(partOf(7_000)).toBe(3_500);
    expect(partOf(1_500)).toBe(500);
    expect(partOf(500)).toBe(500);
  });
});

describe('payback mornings', () => {
  it('leave debts that are not due yet alone', () => {
    const state = owing('kangAsep', 7_000);
    expect(resolvePromises(state, 1)).toEqual({ state, events: [] });
  });

  it('bring the money from reliable residents into the drawer', () => {
    const state = owing('hajiRohman', 8_000);
    const day = state.debts[0]?.promisedDay ?? 0;
    const { state: after, events } = resolvePromises(state, day);
    expect(after.debts).toEqual([]);
    expect(denomTotal(after.wallet.drawer)).toBe(denomTotal(state.wallet.drawer) + 8_000);
    expect(after.stats.today.debtCollected).toBe(8_000);
    expect(after.debtHistory.at(-1)).toMatchObject({ npcId: 'hajiRohman', how: 'paid', day });
    expect(events[0]).toMatchObject({ key: 'toast.debt.repaid', vars: { amount: 8_000 } });
  });

  it('sometimes bring only part, or an excuse and a new date', () => {
    const outcomes = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      const state = owing('kangAsep', 7_000, bareState(seed));
      const day = state.debts[0]?.promisedDay ?? 0;
      const { state: after, events } = resolvePromises(state, day);
      const key = events[0]?.type === 'toast' ? events[0].key : '';
      outcomes.add(key);
      if (key === 'toast.debt.partial') expect(after.debts[0]?.remaining).toBe(3_500);
      if (key === 'toast.debt.excuse') expect(after.debts[0]?.remaining).toBe(7_000);
      if (key !== 'toast.debt.repaid') {
        expect(after.debts[0]?.promisedDay).toBeGreaterThanOrEqual(day + DEBT.extendDays[0]);
      }
    }
    expect(outcomes).toEqual(
      new Set(['toast.debt.repaid', 'toast.debt.partial', 'toast.debt.excuse']),
    );
  });

  it('settle the last coin of a small debt paid in part', () => {
    let found = false;
    for (let seed = 1; seed <= 80 && !found; seed += 1) {
      const state = owing('kangAsep', 500, bareState(seed));
      const day = state.debts[0]?.promisedDay ?? 0;
      const { state: after, events } = resolvePromises(state, day);
      if (after.debts.length === 0) {
        expect(events[0]).toMatchObject({ key: 'toast.debt.repaid', vars: { amount: 500 } });
        found = after.debtHistory.length === 1;
      }
    }
    expect(found).toBe(true);
  });
});

describe('asking for it in person', () => {
  it('is likelier from reliable, friendly residents and when firm', () => {
    const s = bareState();
    expect(collectChance(s, 'hajiRohman', 'halus')).toBeGreaterThan(
      collectChance(s, 'kangAsep', 'halus'),
    );
    expect(collectChance(s, 'kangAsep', 'tegas')).toBeGreaterThan(
      collectChance(s, 'kangAsep', 'halus'),
    );
    expect(collectChance(s, 'hajiRohman', 'tegas')).toBeLessThanOrEqual(0.95);
  });

  it('costs some goodwill, and more when firm, once a day', () => {
    let paid = 0;
    let refused = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const scene = besides('kangAsep', owing('kangAsep', 6_000, bareState(seed)));
      const gentle = collectDebt(scene, 'kangAsep', 'halus');
      expect(gentle.state.npcs.kangAsep.affinity).toBe(
        scene.npcs.kangAsep.affinity + DEBT.askGently,
      );
      expect(gentle.state.npcs.kangAsep.lastAskDay).toBe(1);
      if (gentle.state.debts.length === 0) {
        paid += 1;
        expect(gentle.state.stats.today.debtCollected).toBe(6_000);
        expect(gentle.events).toContainEqual({
          type: 'npc/said',
          npcId: 'kangAsep',
          key: 'dialogue.debt.pay',
        });
      } else {
        refused += 1;
        expect(gentle.state.debts[0]?.asks).toBe(1);
        expect(gentle.events).toEqual([
          { type: 'npc/said', npcId: 'kangAsep', key: 'dialogue.debt.notYet' },
        ]);
        expect(collectDebt(gentle.state, 'kangAsep', 'tegas').events[0]).toMatchObject({
          key: 'toast.debt.askedToday',
        });
      }
      const firm = collectDebt(scene, 'kangAsep', 'tegas');
      expect(firm.state.npcs.kangAsep.affinity).toBe(
        Math.max(0, scene.npcs.kangAsep.affinity + DEBT.askFirmly),
      );
      expect(firm.state.reputation).toBe(scene.reputation + REPUTATION.collectFirmly);
      expect(firm.events[0]).toMatchObject({ type: 'npc/said' });
    }
    expect(paid).toBeGreaterThan(0);
    expect(refused).toBeGreaterThan(0);
  });

  it('only happens face to face, with someone who owes', () => {
    const scene = owing('kangAsep', 6_000);
    const far = { ...scene, player: { ...scene.player, pos: { x: 200, z: 200 } } };
    expect(collectDebt(far, 'kangAsep', 'halus').state).toBe(far);
    const nothing = besides('dede', bareState());
    expect(collectDebt(nothing, 'dede', 'halus').state).toBe(nothing);
  });
});

describe('letting a debt go', () => {
  it('is a loss on the sheet but wins the village over', () => {
    const scene = owing('ceuNining', 9_000);
    const id = scene.debts[0]?.id ?? 0;
    const { state, events } = forgiveDebt(scene, id);
    expect(state.debts).toEqual([]);
    expect(state.npcs.ceuNining).toMatchObject({
      affinity: scene.npcs.ceuNining.affinity + DEBT.forgive,
      forgiven: 9_000,
    });
    expect(state.reputation).toBe(scene.reputation + REPUTATION.forgiveDebt);
    expect(state.stats.today.debtForgiven).toBe(9_000);
    expect(state.debtHistory.at(-1)).toMatchObject({ how: 'forgiven', amount: 9_000 });
    expect(events).toEqual([
      { type: 'toast', key: 'toast.debt.forgiven', tone: 'good', vars: { npc: 'ceuNining' } },
    ]);
    expect(forgiveDebt(state, id).state).toBe(state);
  });

  it('keeps only the most recent history', () => {
    let state = bareState();
    for (let i = 0; i < DEBT.historyKept + 5; i += 1) {
      state = owing('dede', 500, state);
      state = forgiveDebt(state, state.debts[0]?.id ?? 0).state;
    }
    expect(state.debtHistory).toHaveLength(DEBT.historyKept);
  });
});
