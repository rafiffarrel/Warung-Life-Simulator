import { DEBT, ECONOMY, REPUTATION } from '../../config/game';
import { NPCS, type NpcId } from '../../content/npcs';
import type { CollectTone } from '../actions';
import { refuse, toast, type SimEvent, type SimResult } from '../events';
import { addDenoms, exactNotes, type Rupiah } from '../money';
import { withRng, type Rng } from '../rng';
import type { DayIndex, DebtEntry, EntityId, GameState, OrderLine, SettledDebt } from '../state';
import { canTalkTo, changeAffinity } from './social';
import { addToday, changeReputation } from './stats';

const between = (rng: Rng, [min, max]: readonly [number, number]): number =>
  min + Math.floor(rng.next() * (max - min + 1));

export const owedBy = (state: GameState, npcId: NpcId): Rupiah =>
  state.debts.filter((d) => d.npcId === npcId).reduce((sum, d) => sum + d.remaining, 0);

export const totalOwed = (state: GameState): Rupiah =>
  state.debts.reduce((sum, d) => sum + d.remaining, 0);

function settle(state: GameState, settled: readonly SettledDebt[]): GameState {
  if (settled.length === 0) return state;
  return { ...state, debtHistory: [...state.debtHistory, ...settled].slice(-DEBT.historyKept) };
}

/** Money paid back goes into the drawer as the notes a neighbour would hand over. */
function receive(state: GameState, amount: Rupiah): GameState {
  if (amount <= 0) return state;
  const paid = {
    ...state,
    wallet: { ...state.wallet, drawer: addDenoms(state.wallet.drawer, exactNotes(amount)) },
  };
  return addToday(paid, { debtCollected: amount });
}

/** Writes a sale in the Buku Utang, with a payback day the resident promises. */
export function writeDebt(
  state: GameState,
  npcId: NpcId,
  lines: readonly OrderLine[],
  amount: Rupiah,
): GameState {
  const { value: days, rng } = withRng(state.rng, (r) => between(r, DEBT.promiseDays));
  const entry: DebtEntry = {
    id: state.nextId,
    npcId,
    lines,
    amount,
    remaining: amount,
    createdDay: state.clock.day,
    promisedDay: state.clock.day + days,
    asks: 0,
  };
  return { ...state, rng, nextId: state.nextId + 1, debts: [...state.debts, entry] };
}

/** Part of a debt, rounded down to whole coins and never more than what is left. */
export function partOf(remaining: Rupiah): Rupiah {
  const step = ECONOMY.priceStep;
  const part = Math.floor((remaining * DEBT.partialShare) / step) * step;
  return Math.min(remaining, Math.max(step, part));
}

type PromiseOutcome = 'paid' | 'partial' | 'excuse';

function promiseOutcome(rng: Rng, reliability: number): PromiseOutcome {
  if (rng.chance(reliability)) return 'paid';
  return rng.chance(0.5) ? 'partial' : 'excuse';
}

/**
 * The morning a payback falls due: reliable residents come by and pay, others
 * pay part or ask for a few more days (plan §6.4).
 */
export function resolvePromises(state: GameState, day: DayIndex): SimResult {
  const due = state.debts.filter((d) => d.promisedDay <= day);
  if (due.length === 0) return { state, events: [] };
  let next = state;
  const events: SimEvent[] = [];
  const settled: SettledDebt[] = [];
  const debts: DebtEntry[] = [];
  for (const debt of state.debts) {
    if (debt.promisedDay > day) {
      debts.push(debt);
      continue;
    }
    const { value, rng } = withRng(next.rng, (r) => ({
      outcome: promiseOutcome(r, NPCS[debt.npcId].reliability),
      extend: between(r, DEBT.extendDays),
    }));
    next = { ...next, rng };
    const vars = { npc: debt.npcId };
    if (value.outcome === 'paid') {
      next = receive(next, debt.remaining);
      settled.push({ npcId: debt.npcId, amount: debt.amount, day, how: 'paid' });
      events.push(toast('toast.debt.repaid', 'good', { ...vars, amount: debt.remaining }));
      continue;
    }
    const part = value.outcome === 'partial' ? partOf(debt.remaining) : 0;
    next = receive(next, part);
    if (part >= debt.remaining) {
      settled.push({ npcId: debt.npcId, amount: debt.amount, day, how: 'paid' });
      events.push(toast('toast.debt.repaid', 'good', { ...vars, amount: part }));
      continue;
    }
    debts.push({ ...debt, remaining: debt.remaining - part, promisedDay: day + value.extend });
    events.push(
      part > 0
        ? toast('toast.debt.partial', 'info', { ...vars, amount: part })
        : toast('toast.debt.excuse', 'info', vars),
    );
  }
  return { state: settle({ ...next, debts }, settled), events };
}

/** Chance a resident pays up on the spot when asked. */
export function collectChance(state: GameState, npcId: NpcId, tone: CollectTone): number {
  const chance =
    DEBT.collectBase +
    NPCS[npcId].reliability * DEBT.collectReliability +
    state.npcs[npcId].affinity / DEBT.collectAffinityDivisor +
    (tone === 'tegas' ? DEBT.collectFirmBonus : 0);
  return Math.min(0.95, Math.max(0, chance));
}

/**
 * Asks a resident for what they owe during a chat, once a day. Gently costs a
 * little goodwill, firmly costs more and gets talked about.
 */
export function collectDebt(state: GameState, npcId: NpcId, tone: CollectTone): SimResult {
  const owed = owedBy(state, npcId);
  if (owed <= 0 || !canTalkTo(state, npcId)) return { state, events: [] };
  const npc = state.npcs[npcId];
  if (npc.lastAskDay === state.clock.day)
    return refuse(state, 'toast.debt.askedToday', { npc: npcId });
  const { value: pays, rng } = withRng(state.rng, (r) =>
    r.chance(collectChance(state, npcId, tone)),
  );
  let next: GameState = {
    ...state,
    rng,
    npcs: { ...state.npcs, [npcId]: { ...npc, lastAskDay: state.clock.day } },
    debts: state.debts.map((d) => (d.npcId === npcId ? { ...d, asks: d.asks + 1 } : d)),
  };
  next = changeAffinity(next, npcId, tone === 'tegas' ? DEBT.askFirmly : DEBT.askGently);
  if (tone === 'tegas') next = changeReputation(next, REPUTATION.collectFirmly);
  if (!pays) {
    return {
      state: next,
      events: [
        {
          type: 'npc/said',
          npcId,
          key: tone === 'tegas' ? 'dialogue.debt.firmNotYet' : 'dialogue.debt.notYet',
        },
      ],
    };
  }
  const settled = next.debts
    .filter((d) => d.npcId === npcId)
    .map((d): SettledDebt => ({ npcId, amount: d.amount, day: state.clock.day, how: 'paid' }));
  next = settle(
    receive({ ...next, debts: next.debts.filter((d) => d.npcId !== npcId) }, owed),
    settled,
  );
  return {
    state: next,
    events: [
      {
        type: 'npc/said',
        npcId,
        key: tone === 'tegas' ? 'dialogue.debt.firmPay' : 'dialogue.debt.pay',
      },
      toast('toast.debt.collected', 'good', { npc: npcId, amount: owed }),
    ],
  };
}

/** "Diikhlaskan": lets a debt go. A loss on the sheet, but the village remembers kindness. */
export function forgiveDebt(state: GameState, debtId: EntityId): SimResult {
  const debt = state.debts.find((d) => d.id === debtId);
  if (!debt) return { state, events: [] };
  const npc = state.npcs[debt.npcId];
  let next: GameState = {
    ...state,
    debts: state.debts.filter((d) => d.id !== debtId),
    npcs: { ...state.npcs, [debt.npcId]: { ...npc, forgiven: npc.forgiven + debt.remaining } },
  };
  next = changeAffinity(next, debt.npcId, DEBT.forgive);
  next = changeReputation(next, REPUTATION.forgiveDebt);
  next = addToday(next, { debtForgiven: debt.remaining });
  next = settle(next, [
    { npcId: debt.npcId, amount: debt.remaining, day: state.clock.day, how: 'forgiven' },
  ]);
  return { state: next, events: [toast('toast.debt.forgiven', 'good', { npc: debt.npcId })] };
}
