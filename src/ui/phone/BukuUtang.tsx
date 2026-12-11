import { useState, type JSX } from 'react';
import { t } from '../../i18n';
import type { DebtEntry } from '../../sim/state';
import { totalOwed } from '../../sim/systems/debt';
import { useGameStore } from '../../store/gameStore';
import { formatRupiah, npcName } from '../format';

function DebtRow({
  debt,
  today,
  confirming,
  onAsk,
  onCancel,
}: {
  readonly debt: DebtEntry;
  readonly today: number;
  readonly confirming: boolean;
  readonly onAsk: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const dispatch = useGameStore((s) => s.dispatch);
  const name = npcName(debt.npcId);
  const overdue = debt.promisedDay < today;
  return (
    <li className="rounded-xl bg-white p-2 shadow-sm">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <p className="font-bold">{name}</p>
          <p className="text-xs text-ink-soft">
            {t('bukuUtang.since', { day: debt.createdDay })} ·{' '}
            {t('bukuUtang.promised', { day: debt.promisedDay })}
          </p>
          {overdue && (
            <span className="mt-0.5 inline-block rounded-full bg-terracotta-light px-2 text-[11px] font-bold">
              {t('bukuUtang.overdue')}
            </span>
          )}
        </div>
        <p className="font-extrabold tabular-nums">{formatRupiah(debt.remaining)}</p>
      </div>
      {confirming ? (
        <div className="mt-2 space-y-2 rounded-lg bg-cream p-2">
          <p className="text-sm">
            {t('bukuUtang.confirm', { name, amount: formatRupiah(debt.remaining) })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'debt/forgive', debtId: debt.id });
                onCancel();
              }}
              className="min-h-11 flex-1 rounded-xl bg-paddy px-2 text-sm font-bold text-cream"
            >
              {t('bukuUtang.yes')}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-11 flex-1 rounded-xl bg-cream-dark px-2 text-sm font-bold"
            >
              {t('bukuUtang.no')}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onAsk}
          className="mt-1 min-h-11 rounded-xl bg-cream-dark px-3 text-sm font-bold"
        >
          {t('bukuUtang.forgive')}
        </button>
      )}
    </li>
  );
}

/** Who owes the warung what, when they promised to pay, and what was settled lately. */
export function BukuUtang(): JSX.Element {
  const sim = useGameStore((s) => s.sim);
  const [confirming, setConfirming] = useState<number | null>(null);
  const debts = [...sim.debts].sort((a, b) => a.promisedDay - b.promisedDay);
  const history = [...sim.debtHistory].reverse();
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
      <div className="flex items-center justify-between rounded-xl bg-terracotta-light/50 px-3 py-2">
        <span className="font-bold">{t('bukuUtang.total')}</span>
        <span className="text-lg font-extrabold tabular-nums">{formatRupiah(totalOwed(sim))}</span>
      </div>
      {debts.length === 0 ? (
        <p className="p-2 text-sm text-ink-soft">{t('bukuUtang.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {debts.map((debt) => (
            <DebtRow
              key={debt.id}
              debt={debt}
              today={sim.clock.day}
              confirming={confirming === debt.id}
              onAsk={() => setConfirming(debt.id)}
              onCancel={() => setConfirming(null)}
            />
          ))}
        </ul>
      )}
      {history.length > 0 && (
        <section>
          <h3 className="mb-1 text-sm font-extrabold">{t('bukuUtang.history')}</h3>
          <ul className="space-y-1">
            {history.map((entry, i) => (
              <li
                key={`${entry.npcId}-${entry.day}-${i}`}
                className="flex items-center gap-2 rounded-lg bg-white/70 px-2 py-1 text-sm"
              >
                <span className="flex-1">
                  {npcName(entry.npcId)}
                  <span className="text-xs text-ink-soft">
                    {' '}
                    · {t('bukuUtang.historyRow', { day: entry.day })}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2 text-[11px] font-bold ${
                    entry.how === 'paid' ? 'bg-paddy-light' : 'bg-cream-dark'
                  }`}
                >
                  {entry.how === 'paid' ? t('bukuUtang.paid') : t('bukuUtang.forgiven')}
                </span>
                <span className="tabular-nums">{formatRupiah(entry.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
