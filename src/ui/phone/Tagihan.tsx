import type { JSX, ReactNode } from 'react';
import { JAR, RENT, TUITION } from '../../config/game';
import { t } from '../../i18n';
import { walletTotal } from '../../sim/money';
import type { GameState } from '../../sim/state';
import { rentFor, tuitionDueDay, tuitionFor, tuitionOpen } from '../../sim/systems/bills';
import { hasFeature } from '../../sim/systems/modifiers';
import { useGameStore } from '../../store/gameStore';
import { formatRupiah } from '../format';

function Card({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): JSX.Element {
  return (
    <section className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
      <h3 className="font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

const btn =
  'min-h-11 rounded-xl px-3 text-sm font-extrabold shadow disabled:bg-cream-dark disabled:text-ink-soft';

/** The next day a week's rent is added, after today. */
function nextRentDay(day: number): number {
  if (day < RENT.firstDueDay) return RENT.firstDueDay;
  return day + RENT.everyDays - ((day - RENT.firstDueDay) % RENT.everyDays);
}

function RentCard({ sim }: { readonly sim: GameState }): JSX.Element {
  const dispatch = useGameStore((s) => s.dispatch);
  const { rentOwed, rentLate } = sim.bills;
  if (sim.progression.kioskOwned) {
    return (
      <Card title={t('tagihan.rent')}>
        <p className="text-sm">{t('tagihan.rentFree')}</p>
      </Card>
    );
  }
  return (
    <Card title={t('tagihan.rent')}>
      <p
        className={`text-sm font-bold ${rentOwed > 0 ? 'text-terracotta-dark' : 'text-paddy-dark'}`}
      >
        {rentOwed > 0
          ? t('tagihan.rentOwed', { amount: formatRupiah(rentOwed) })
          : t('tagihan.rentClear')}
        {rentLate > 0 && ` · ${t('tagihan.rentLate', { n: rentLate })}`}
      </p>
      <p className="text-xs text-ink-soft">
        {t('tagihan.rentNext', {
          day: nextRentDay(sim.clock.day),
          amount: formatRupiah(rentFor(sim.progression.level)),
        })}
      </p>
      <p className="text-xs text-ink-soft">{t('tagihan.rentHint')}</p>
      {rentOwed > 0 && hasFeature(sim, 'qris') && (
        <button
          type="button"
          onClick={() => dispatch({ type: 'rent/pay' })}
          disabled={walletTotal(sim.wallet) < rentOwed}
          className={`${btn} w-full bg-teal text-cream`}
        >
          {t('tagihan.rentPay')}
        </button>
      )}
    </Card>
  );
}

function TuitionCard({ sim }: { readonly sim: GameState }): JSX.Element {
  const dispatch = useGameStore((s) => s.dispatch);
  const { semester } = sim.bills;
  if (semester > TUITION.semesters) {
    return (
      <Card title={t('tagihan.ukt')}>
        <p className="text-sm font-bold text-paddy-dark">{t('tagihan.uktDone')}</p>
      </Card>
    );
  }
  const amount = tuitionFor(semester);
  const due = tuitionDueDay(semester);
  const left = due - sim.clock.day;
  const open = tuitionOpen(sim);
  const afford = walletTotal(sim.wallet) + sim.wallet.jar >= amount;
  return (
    <Card title={t('tagihan.ukt')}>
      <p className="text-sm font-bold">
        {t('tagihan.semester', { n: semester, total: TUITION.semesters })} ·{' '}
        {t('tagihan.uktAmount', { amount: formatRupiah(amount) })}
      </p>
      <p className={`text-xs ${left < 0 ? 'font-bold text-terracotta-dark' : 'text-ink-soft'}`}>
        {t('tagihan.uktDue', { day: due })} ·{' '}
        {left > 0
          ? t('tagihan.uktDaysLeft', { n: left })
          : left === 0
            ? t('tagihan.uktToday')
            : t('tagihan.uktOverdue', { n: due + TUITION.graceDays + 1 - sim.clock.day })}
      </p>
      {sim.wallet.jar > 0 && (
        <p className="text-xs text-ink-soft">
          {t('tagihan.jarHint', { amount: formatRupiah(sim.wallet.jar) })}
        </p>
      )}
      <button
        type="button"
        onClick={() => dispatch({ type: 'tuition/pay' })}
        disabled={!open || !afford}
        className={`${btn} w-full bg-terracotta text-cream`}
      >
        {open ? t('tagihan.uktPay') : t('tagihan.uktNotYet')}
      </button>
    </Card>
  );
}

function CoopCard({ sim }: { readonly sim: GameState }): JSX.Element {
  const dispatch = useGameStore((s) => s.dispatch);
  const loan = sim.bills.coopLoan;
  const money = walletTotal(sim.wallet);
  return (
    <Card title={t('tagihan.coop')}>
      {loan > 0 ? (
        <>
          <p className="text-sm font-bold text-terracotta-dark">
            {t('tagihan.coopAmount', { amount: formatRupiah(loan) })}
          </p>
          <p className="text-xs text-ink-soft">{t('tagihan.coopInterest')}</p>
          <div className="flex flex-wrap gap-2">
            {JAR.steps
              .filter((step) => step < loan)
              .map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => dispatch({ type: 'coop/repay', amount: step })}
                  disabled={money < step}
                  className={`${btn} flex-1 bg-cream-dark`}
                >
                  {t('tagihan.coopRepay', { amount: formatRupiah(step) })}
                </button>
              ))}
            <button
              type="button"
              onClick={() => dispatch({ type: 'coop/repay', amount: loan })}
              disabled={money < loan}
              className={`${btn} flex-1 bg-paddy text-cream`}
            >
              {t('tagihan.coopRepayAll', { amount: formatRupiah(loan) })}
            </button>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-soft">{t('tagihan.coopNone')}</p>
      )}
    </Card>
  );
}

/** Rent, Raka's UKT and the koperasi loan in one place. */
export function Tagihan(): JSX.Element {
  const sim = useGameStore((s) => s.sim);
  const paid = sim.bills.tuitionPaid;
  return (
    <div className="h-full space-y-3 overflow-y-auto px-3 pb-6">
      <TuitionCard sim={sim} />
      <RentCard sim={sim} />
      <CoopCard sim={sim} />
      {paid.length > 0 && (
        <Card title={t('tagihan.history')}>
          <ul className="space-y-1 text-sm">
            {[...paid].reverse().map((p) => (
              <li key={p.semester} className="flex items-center gap-2">
                <span className="flex-1">
                  {t('tagihan.historyRow', { n: p.semester, day: p.day })}
                </span>
                {p.late && (
                  <span className="rounded-full bg-terracotta-light px-2 text-[11px] font-bold">
                    {t('tagihan.late')}
                  </span>
                )}
                {p.coop && (
                  <span className="rounded-full bg-cream-dark px-2 text-[11px] font-bold">
                    {t('tagihan.coopTag')}
                  </span>
                )}
                <span className="font-bold tabular-nums">{formatRupiah(p.amount)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
