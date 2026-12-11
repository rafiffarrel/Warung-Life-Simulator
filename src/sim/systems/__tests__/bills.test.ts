import { describe, expect, it } from 'vitest';
import { COOP, RENT, TUITION } from '../../../config/game';
import { LANDLORD_SPOT } from '../../../content/village';
import { bareState } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import { emptyDenoms, walletTotal } from '../../money';
import type { GameState } from '../../state';
import {
  atHome,
  billsMorning,
  depositJar,
  payRent,
  payTuition,
  rentFor,
  repayCoop,
  semesterOfDay,
  topUpDigital,
  tuitionDueDay,
  tuitionFor,
  tuitionOpen,
  withdrawJar,
} from '../bills';

/** Day `day` at 06:00 with `savings` in the bank and an empty drawer. */
function onDay(day: number, savings = 0): GameState {
  const state = bareState();
  return atTime(
    {
      ...state,
      clock: { ...state.clock, day },
      wallet: { ...state.wallet, savings, drawer: emptyDenoms() },
    },
    6,
  );
}

const keys = (events: readonly { readonly type: string }[]): string[] =>
  events.flatMap((e) => ('key' in e && typeof e.key === 'string' ? [e.key] : []));

describe('tables', () => {
  it('rent follows the level, UKT grows each semester', () => {
    expect(rentFor(1)).toBe(RENT.weeklyByLevel[0]);
    expect(rentFor(10)).toBe(RENT.weeklyByLevel[9]);
    expect(rentFor(42)).toBe(RENT.weeklyByLevel[9]);
    expect(tuitionFor(1)).toBe(TUITION.base);
    expect(tuitionFor(2)).toBeGreaterThan(tuitionFor(1));
    expect(tuitionFor(3) % TUITION.rounding).toBe(0);
    expect(tuitionDueDay(1)).toBe(TUITION.everyDays);
    expect(semesterOfDay(1)).toBe(1);
    expect(semesterOfDay(TUITION.everyDays + 1)).toBe(2);
  });
});

describe('rent', () => {
  it('falls due on rent day only, and not once the kiosk is owned', () => {
    expect(billsMorning(onDay(RENT.firstDueDay - 1)).state.bills.rentOwed).toBe(0);
    const due = billsMorning(onDay(RENT.firstDueDay));
    expect(due.state.bills.rentOwed).toBe(rentFor(1));
    expect(keys(due.events)).toContain('toast.rent.due');
    const owned = onDay(RENT.firstDueDay);
    const kiosk = { ...owned, progression: { ...owned.progression, kioskOwned: true } };
    expect(billsMorning(kiosk).state.bills.rentOwed).toBe(0);
  });

  it('gets a letter the first late week, then costs reputation', () => {
    const owing = (late: number): GameState => {
      const state = onDay(RENT.firstDueDay + RENT.everyDays);
      return { ...state, bills: { ...state.bills, rentOwed: rentFor(1), rentLate: late } };
    };
    const letter = billsMorning(owing(0));
    expect(letter.state.bills.rentLate).toBe(1);
    expect(letter.state.bills.rentOwed).toBe(2 * rentFor(1));
    expect(letter.state.story.messages.map((m) => m.id)).toContain('sewaSurat');
    expect(keys(letter.events)).toContain('toast.rent.letter');
    const late = billsMorning(owing(1));
    expect(late.state.reputation).toBe(owing(1).reputation + RENT.lateRepPenalty);
    expect(keys(late.events)).toContain('toast.rent.late');
  });

  it('is paid at Haji Rohman’s door, or anywhere with QRIS', () => {
    const owing = (state: GameState): GameState => ({
      ...state,
      bills: { ...state.bills, rentOwed: 50_000, rentLate: 1 },
    });
    expect(keys(payRent(onDay(3, 100_000)).events)).toEqual(['toast.rent.none']);
    expect(keys(payRent(owing(onDay(3, 100_000))).events)).toEqual(['toast.rent.far']);
    const door = (state: GameState): GameState => ({
      ...state,
      player: { ...state.player, pos: LANDLORD_SPOT },
    });
    expect(keys(payRent(door(owing(onDay(3)))).events)).toEqual(['toast.broke']);
    const paid = payRent(door(owing(onDay(3, 100_000))));
    expect(paid.state.bills).toMatchObject({ rentOwed: 0, rentLate: 0 });
    expect(paid.state.wallet.savings).toBe(50_000);
    expect(paid.state.stats.today.rent).toBe(50_000);
    const qris = owing(onDay(3, 100_000));
    const remote = { ...qris, progression: { ...qris.progression, upgrades: ['qris' as const] } };
    expect(payRent(remote).state.bills.rentOwed).toBe(0);
  });
});

describe('UKT', () => {
  it('opens once the semester has started and is paid from the celengan first', () => {
    const start = onDay(10, 2_000_000);
    expect(tuitionOpen(start)).toBe(true);
    const withJar = { ...start, wallet: { ...start.wallet, jar: 300_000 } };
    const { state, events } = payTuition(withJar);
    expect(state.wallet.jar).toBe(0);
    expect(state.wallet.savings).toBe(2_000_000 - (tuitionFor(1) - 300_000));
    expect(state.bills.semester).toBe(2);
    expect(state.bills.tuitionPaid).toEqual([
      { semester: 1, day: 10, amount: tuitionFor(1), late: false, coop: false },
    ]);
    expect(state.story.pending).toEqual({ beat: 'diterima', variant: 'normal' });
    expect(state.stats.today.tuition).toBe(tuitionFor(1));
    expect(keys(events)).toEqual(['toast.tuition.paid']);
  });

  it('waits for the next semester and refuses when the money is short', () => {
    const paid = { ...onDay(10, 5_000_000) };
    const second = { ...paid, bills: { ...paid.bills, semester: 2 } };
    expect(tuitionOpen(second)).toBe(false);
    expect(keys(payTuition(second).events)).toEqual(['toast.tuition.notYet']);
    expect(keys(payTuition(onDay(10, 1_000)).events)).toEqual(['toast.tuition.broke']);
    const done = { ...paid, bills: { ...paid.bills, semester: TUITION.semesters + 1 } };
    expect(payTuition(done).events).toEqual([]);
  });

  it('paid after the due day plays the sad scene', () => {
    const late = payTuition(onDay(tuitionDueDay(1) + 1, 2_000_000));
    expect(late.state.bills.tuitionPaid[0]?.late).toBe(true);
    expect(late.state.story.pending).toEqual({ beat: 'diterima', variant: 'sad' });
  });

  it('reminds as the due day nears and warns once it has passed', () => {
    const due = tuitionDueDay(1);
    expect(billsMorning(onDay(due - TUITION.remindDays - 1)).events).toEqual([]);
    const soon = billsMorning(onDay(due - 1));
    expect(soon.events).toEqual([
      expect.objectContaining({
        key: 'toast.tuition.remind',
        vars: { amount: tuitionFor(1), days: 1 },
      }),
    ]);
    expect(keys(billsMorning(onDay(due + 1)).events)).toEqual(['toast.tuition.overdue']);
  });

  it('after the grace days the koperasi pays: celengan, savings, then a loan', () => {
    const day = tuitionDueDay(1) + TUITION.graceDays + 1;
    const start = onDay(day, 200_000);
    const state0 = { ...start, wallet: { ...start.wallet, jar: 100_000 } };
    const { state, events } = billsMorning(state0);
    const loan = tuitionFor(1) - 300_000;
    expect(state.wallet).toMatchObject({ jar: 0, savings: 0 });
    expect(state.bills.coopLoan).toBe(loan);
    expect(state.bills.tuitionPaid[0]).toMatchObject({ late: true, coop: true });
    expect(state.story.pending?.variant).toBe('sad');
    expect(state.stats.today.tuition).toBe(300_000);
    expect(keys(events)).toEqual(['toast.coop.covered', 'toast.tuition.paid']);

    const savedUp = billsMorning(onDay(day, 5_000_000));
    expect(savedUp.state.bills.coopLoan).toBe(0);
    expect(keys(savedUp.events)[0]).toBe('toast.tuition.autoPaid');
  });
});

describe('koperasi', () => {
  const owing = (day: number, savings: number, loan: number): GameState => {
    const state = onDay(day, savings);
    return { ...state, bills: { ...state.bills, coopLoan: loan } };
  };

  it('adds interest every Senin, rounded up', () => {
    const monday = billsMorning(owing(8, 0, 123_456));
    const interest = Math.ceil((123_456 * COOP.weeklyRate) / COOP.rounding) * COOP.rounding;
    expect(monday.state.bills.coopLoan).toBe(123_456 + interest);
    expect(billsMorning(owing(9, 0, 123_456)).state.bills.coopLoan).toBe(123_456);
  });

  it('is repaid in part or in full, booked as UKT money', () => {
    expect(keys(repayCoop(onDay(3, 1_000_000), 50_000).events)).toEqual(['toast.coop.none']);
    expect(repayCoop(owing(3, 0, 80_000), 0).events).toEqual([]);
    expect(keys(repayCoop(owing(3, 0, 80_000), 50_000).events)).toEqual(['toast.broke']);
    const part = repayCoop(owing(3, 200_000, 80_000), 50_000);
    expect(part.state.bills.coopLoan).toBe(30_000);
    expect(part.state.stats.today.tuition).toBe(50_000);
    expect(keys(part.events)).toEqual(['toast.coop.repaid']);
    const all = repayCoop(owing(3, 200_000, 80_000), 100_000);
    expect(all.state.bills.coopLoan).toBe(0);
    expect(all.state.wallet.savings).toBe(120_000);
    expect(keys(all.events)).toEqual(['toast.coop.cleared']);
  });
});

describe('celengan', () => {
  it('works only at home', () => {
    const home = onDay(3, 200_000);
    expect(atHome(home)).toBe(true);
    const away = { ...home, player: { ...home.player, pos: LANDLORD_SPOT } };
    expect(keys(depositJar(away, 50_000).events)).toEqual(['toast.jar.notHome']);
    expect(keys(withdrawJar(away, 50_000).events)).toEqual(['toast.jar.notHome']);
  });

  it('takes money in and gives it back to savings', () => {
    const home = onDay(3, 200_000);
    expect(depositJar(home, 0).events).toEqual([]);
    expect(keys(depositJar(onDay(3, 10_000), 50_000).events)).toEqual(['toast.broke']);
    const saved = depositJar(home, 100_000).state;
    expect(saved.wallet).toMatchObject({ jar: 100_000, savings: 100_000 });
    expect(saved.stats.today.jarIn).toBe(100_000);
    const back = withdrawJar(saved, 150_000).state;
    expect(back.wallet).toMatchObject({ jar: 0, savings: 200_000 });
    expect(back.stats.today.jarIn).toBe(0);
    expect(withdrawJar(saved, -5).events).toEqual([]);
    expect(keys(withdrawJar(back, 50_000).events)).toEqual(['toast.jar.empty']);
    expect(walletTotal(back.wallet)).toBe(200_000);
  });
});

describe('digital deposit', () => {
  it('opens with the first digital good and is booked as restock', () => {
    expect(keys(topUpDigital(onDay(3, 500_000), 50_000).events)).toEqual(['toast.digital.locked']);
    const start = onDay(3, 500_000);
    const open = { ...start, progression: { ...start.progression, level: 10 } };
    expect(topUpDigital(open, 0).events).toEqual([]);
    expect(
      keys(topUpDigital({ ...open, wallet: { ...open.wallet, savings: 0 } }, 50_000).events),
    ).toEqual(['toast.broke']);
    const { state } = topUpDigital(open, 50_000);
    expect(state.wallet).toMatchObject({ digital: 50_000, savings: 450_000 });
    expect(state.stats.today.restock).toBe(50_000);
  });
});
