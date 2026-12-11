import { COOP, RENT, TUITION } from '../../config/game';
import { ITEM_LIST } from '../../content/items';
import { beatForSemester } from '../../content/story';
import { buildingAt } from '../../content/village';
import { pipe, refuse, toast, type SimEvent, type SimResult } from '../events';
import { pay, roundTo, type Rupiah } from '../money';
import type { DayIndex, GameState, TuitionPayment } from '../state';
import { isDigitalSellable } from './market';
import { hasFeature } from './modifiers';
import { checkWin, nearLandlord } from './progression';
import { addToday, changeReputation } from './stats';
import { addMessage } from './story';

const none = (state: GameState): SimResult => ({ state, events: [] });

/** Weekly rent at a warung level. */
export function rentFor(level: number): Rupiah {
  const table = RENT.weeklyByLevel;
  return table[Math.min(table.length, Math.max(1, level)) - 1] ?? 0;
}

/** Raka's UKT for a semester (1-based). */
export function tuitionFor(semester: number): Rupiah {
  return roundTo(TUITION.base * (1 + TUITION.growth) ** (semester - 1), TUITION.rounding);
}

/** The last day of a semester, when its UKT is due. */
export const tuitionDueDay = (semester: number): DayIndex => semester * TUITION.everyDays;

/** The semester a day falls in, by the calendar (1-based). */
export const semesterOfDay = (day: DayIndex): number => Math.ceil(day / TUITION.everyDays);

const isRentDay = (day: DayIndex): boolean =>
  day >= RENT.firstDueDay && (day - RENT.firstDueDay) % RENT.everyDays === 0;

/**
 * Rent day: a new week's rent is added. If last week's is still unpaid it
 * counts as late; the first time Haji Rohman writes, after that the
 * village talks (D-96).
 */
function chargeRent(state: GameState): SimResult {
  if (state.progression.kioskOwned || !isRentDay(state.clock.day)) return none(state);
  const amount = rentFor(state.progression.level);
  const events: SimEvent[] = [];
  let next = state;
  let rentLate = state.bills.rentLate;
  if (state.bills.rentOwed > 0) {
    rentLate += 1;
    if (rentLate === 1) {
      next = addMessage(next, 'sewaSurat', 'warm');
      events.push(toast('toast.rent.letter', 'warn'));
    } else {
      next = changeReputation(next, RENT.lateRepPenalty);
      events.push(toast('toast.rent.late', 'warn'));
    }
  }
  events.push(toast('toast.rent.due', 'info', { amount }));
  return {
    state: {
      ...next,
      bills: { ...next.bills, rentOwed: next.bills.rentOwed + amount, rentLate },
    },
    events,
  };
}

/** Pays all rent owed, at Haji Rohman's door or from anywhere once QRIS is installed. */
export function payRent(state: GameState): SimResult {
  const owed = state.bills.rentOwed;
  if (owed <= 0) return refuse(state, 'toast.rent.none');
  if (!nearLandlord(state) && !hasFeature(state, 'qris')) return refuse(state, 'toast.rent.far');
  const paid = pay(state.wallet, owed);
  if (!paid) return refuse(state, 'toast.broke');
  return {
    state: addToday(
      {
        ...state,
        wallet: { ...state.wallet, ...paid },
        bills: { ...state.bills, rentOwed: 0, rentLate: 0 },
      },
      { rent: owed },
    ),
    events: [toast('toast.rent.paid', 'good', { amount: owed })],
  };
}

/** Koperasi interest, added every Senin while a loan is open (D-23). */
function chargeInterest(state: GameState): SimResult {
  const { day } = state.clock;
  const loan = state.bills.coopLoan;
  if (loan <= 0 || day <= 1 || (day - 1) % 7 !== 0) return none(state);
  const interest = Math.ceil((loan * COOP.weeklyRate) / COOP.rounding) * COOP.rounding;
  return {
    state: { ...state, bills: { ...state.bills, coopLoan: loan + interest } },
    events: [toast('toast.coop.interest', 'warn', { amount: interest })],
  };
}

/** UKT can be sent once its semester has started. */
export const tuitionOpen = (state: GameState): boolean =>
  state.bills.semester <= TUITION.semesters &&
  state.clock.day > tuitionDueDay(state.bills.semester - 1);

/**
 * Records a semester as paid and queues its story scene: a late payment or a
 * koperasi loan shows the sad version. `cash` is what left Pak Darmo's hands.
 */
function settleTuition(state: GameState, cash: Rupiah, coop: boolean): SimResult {
  const { semester } = state.bills;
  const { day } = state.clock;
  const amount = tuitionFor(semester);
  const late = day > tuitionDueDay(semester);
  const payment: TuitionPayment = { semester, day, amount, late, coop };
  const beat = beatForSemester(semester);
  const paid = addToday(
    {
      ...state,
      bills: {
        ...state.bills,
        semester: semester + 1,
        tuitionPaid: [...state.bills.tuitionPaid, payment],
      },
      story: {
        ...state.story,
        pending: beat
          ? { beat: beat.id, variant: late || coop ? 'sad' : 'normal' }
          : state.story.pending,
      },
    },
    { tuition: cash },
  );
  const won = checkWin(paid);
  return {
    state: won.state,
    events: [toast('toast.tuition.paid', 'good', { amount, semester }), ...won.events],
  };
}

/** Sends this semester's UKT: from the celengan first, then savings, then the drawer. */
export function payTuition(state: GameState): SimResult {
  if (state.bills.semester > TUITION.semesters) return none(state);
  if (!tuitionOpen(state)) return refuse(state, 'toast.tuition.notYet');
  const amount = tuitionFor(state.bills.semester);
  const fromJar = Math.min(state.wallet.jar, amount);
  const paid = pay(state.wallet, amount - fromJar);
  if (!paid) return refuse(state, 'toast.tuition.broke', { amount });
  return settleTuition(
    { ...state, wallet: { ...state.wallet, ...paid, jar: state.wallet.jar - fromJar } },
    amount,
    false,
  );
}

/**
 * Past the grace days the koperasi pays the campus (D-23): the celengan and
 * savings go first and the rest becomes a loan. The drawer is left alone.
 */
function coverTuition(state: GameState): SimResult {
  const { semester } = state.bills;
  if (semester > TUITION.semesters) return none(state);
  if (state.clock.day <= tuitionDueDay(semester) + TUITION.graceDays) return none(state);
  const amount = tuitionFor(semester);
  const fromJar = Math.min(state.wallet.jar, amount);
  const fromSavings = Math.min(Math.max(0, state.wallet.savings), amount - fromJar);
  const loan = amount - fromJar - fromSavings;
  const covered = settleTuition(
    {
      ...state,
      wallet: {
        ...state.wallet,
        jar: state.wallet.jar - fromJar,
        savings: state.wallet.savings - fromSavings,
      },
      bills: { ...state.bills, coopLoan: state.bills.coopLoan + loan },
    },
    fromJar + fromSavings,
    loan > 0,
  );
  const note =
    loan > 0
      ? toast('toast.coop.covered', 'warn', { amount: loan })
      : toast('toast.tuition.autoPaid', 'warn', { amount });
  return { state: covered.state, events: [note, ...covered.events] };
}

/** Morning reminders while the UKT is close to due or overdue. */
function remindTuition(state: GameState): SimResult {
  const { semester } = state.bills;
  if (semester > TUITION.semesters) return none(state);
  const due = tuitionDueDay(semester);
  const days = due - state.clock.day;
  if (days > TUITION.remindDays) return none(state);
  const amount = tuitionFor(semester);
  const event =
    days >= 0
      ? toast('toast.tuition.remind', 'info', { amount, days })
      : toast('toast.tuition.overdue', 'warn', {
          amount,
          days: due + TUITION.graceDays + 1 - state.clock.day,
        });
  return { state, events: [event] };
}

/** Everything about bills that happens as a new day starts. */
export const billsMorning = (state: GameState): SimResult =>
  pipe(state, chargeRent, chargeInterest, coverTuition, remindTuition);

/** Pays back some of the koperasi loan; repayments count as UKT money. */
export function repayCoop(state: GameState, amount: Rupiah): SimResult {
  const loan = state.bills.coopLoan;
  if (loan <= 0) return refuse(state, 'toast.coop.none');
  if (!Number.isInteger(amount) || amount <= 0) return none(state);
  const sum = Math.min(amount, loan);
  const paid = pay(state.wallet, sum);
  if (!paid) return refuse(state, 'toast.broke');
  return {
    state: addToday(
      {
        ...state,
        wallet: { ...state.wallet, ...paid },
        bills: { ...state.bills, coopLoan: loan - sum },
      },
      { tuition: sum },
    ),
    events: [
      toast(sum === loan ? 'toast.coop.cleared' : 'toast.coop.repaid', 'good', { amount: sum }),
    ],
  };
}

/** The celengan is on the table at home. */
export const atHome = (state: GameState): boolean =>
  buildingAt(state.player.pos)?.id === 'rumahDarmo';

/** Puts money in the celengan for Raka's UKT. */
export function depositJar(state: GameState, amount: Rupiah): SimResult {
  if (!atHome(state)) return refuse(state, 'toast.jar.notHome');
  if (!Number.isInteger(amount) || amount <= 0) return none(state);
  const paid = pay(state.wallet, amount);
  if (!paid) return refuse(state, 'toast.broke');
  return {
    state: addToday(
      { ...state, wallet: { ...state.wallet, ...paid, jar: state.wallet.jar + amount } },
      { jarIn: amount },
    ),
    events: [toast('toast.jar.in', 'good', { amount })],
  };
}

/** Takes money back out of the celengan into savings. */
export function withdrawJar(state: GameState, amount: Rupiah): SimResult {
  if (!atHome(state)) return refuse(state, 'toast.jar.notHome');
  if (!Number.isInteger(amount) || amount <= 0) return none(state);
  const sum = Math.min(amount, state.wallet.jar);
  if (sum <= 0) return refuse(state, 'toast.jar.empty');
  return {
    state: addToday(
      {
        ...state,
        wallet: {
          ...state.wallet,
          savings: state.wallet.savings + sum,
          jar: state.wallet.jar - sum,
        },
      },
      { jarIn: -sum },
    ),
    events: [toast('toast.jar.out', 'info', { amount: sum })],
  };
}

/** Tops up the prepaid deposit for pulsa, data and token sales (D-22). */
export function topUpDigital(state: GameState, amount: Rupiah): SimResult {
  if (!ITEM_LIST.some((item) => isDigitalSellable(item, state))) {
    return refuse(state, 'toast.digital.locked');
  }
  if (!Number.isInteger(amount) || amount <= 0) return none(state);
  const paid = pay(state.wallet, amount);
  if (!paid) return refuse(state, 'toast.broke');
  return {
    state: addToday(
      {
        ...state,
        wallet: { ...state.wallet, ...paid, digital: state.wallet.digital + amount },
      },
      { restock: amount },
    ),
    events: [toast('toast.digital.topUp', 'good', { amount })],
  };
}
