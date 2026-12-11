import type { JSX } from 'react';
import { JAR, TUITION } from '../../config/game';
import { t } from '../../i18n';
import { walletTotal } from '../../sim/money';
import { tuitionFor } from '../../sim/systems/bills';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { JarIcon } from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { formatRupiah } from '../format';

const btn =
  'min-h-12 flex-1 rounded-xl px-3 text-sm font-extrabold shadow transition-transform active:scale-95 disabled:bg-cream-dark disabled:text-ink-soft';

/** The clay jar on the table at home: money set aside for Raka's UKT. */
export function CelenganSheet(): JSX.Element | null {
  const open = useUiStore((s) => s.overlay === 'jar');
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  const jar = useGameStore((s) => s.sim.wallet.jar);
  const money = useGameStore((s) => walletTotal(s.sim.wallet));
  const semester = useGameStore((s) => s.sim.bills.semester);
  const dispatch = useGameStore((s) => s.dispatch);
  if (!open) return null;
  const finished = semester > TUITION.semesters;
  const need = finished ? 0 : tuitionFor(semester);
  const pct = need > 0 ? Math.min(100, Math.round((jar / need) * 100)) : 100;
  return (
    <Sheet title={t('celengan.title')} onClose={closeOverlay}>
      <div className="space-y-4 p-4">
        <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-terracotta-light">
            <JarIcon size={44} />
          </span>
          <div className="flex-1">
            <p className="text-sm text-ink-soft">{t('celengan.balance')}</p>
            <p className="text-2xl font-black tabular-nums">{formatRupiah(jar)}</p>
          </div>
        </section>
        <section className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
          {finished ? (
            <p className="text-sm font-bold text-paddy-dark">{t('celengan.done')}</p>
          ) : (
            <>
              <p className="text-sm font-bold">
                {t('celengan.next', { n: semester, amount: formatRupiah(need) })}
              </p>
              <div
                className="h-3 overflow-hidden rounded-full bg-cream-dark"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                aria-label={t('celengan.saved', { pct })}
              >
                <div className="h-full rounded-full bg-paddy" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-xs font-bold text-teal-dark">{t('celengan.saved', { pct })}</p>
            </>
          )}
          <p className="text-xs text-ink-soft">{t('celengan.hint')}</p>
        </section>
        <div className="flex gap-2">
          {JAR.steps.map((step) => (
            <button
              key={`in${step}`}
              type="button"
              onClick={() => dispatch({ type: 'jar/deposit', amount: step })}
              disabled={money < step}
              className={`${btn} bg-paddy text-cream`}
            >
              {t('celengan.deposit', { amount: formatRupiah(step) })}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {JAR.steps.map((step) => (
            <button
              key={`out${step}`}
              type="button"
              onClick={() => dispatch({ type: 'jar/withdraw', amount: step })}
              disabled={jar <= 0}
              className={`${btn} bg-cream-dark`}
            >
              {t('celengan.withdraw', {
                amount: formatRupiah(jar > 0 ? Math.min(step, jar) : step),
              })}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
