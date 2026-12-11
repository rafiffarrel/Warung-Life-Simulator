import type { JSX } from 'react';
import { t, type TextKey } from '../../i18n';
import type { DayReport as Report } from '../../sim/state';
import { averageStars } from '../../sim/systems/stats';
import { useUiStore } from '../../store/uiStore';
import { ItemIcon } from '../components/ItemIcon';
import { Sheet } from '../components/Sheet';
import { DaySheet } from '../phone/BukuKas';

const oneDecimal = (n: number): string => n.toFixed(1).replace('.', ',');

/** A closing thought on the day, from profit and how happy the customers were. */
export function reflection(report: Report): TextKey {
  if (report.profit < 0) return 'report.reflect.loss';
  const stars = averageStars(report) ?? 0;
  if (report.served >= 12 && stars >= 4) return 'report.reflect.great';
  return report.profit > 0 ? 'report.reflect.good' : 'report.reflect.flat';
}

/** The end-of-day summary shown after Pak Darmo sleeps, dozes off or faints. */
export function DayReport(): JSX.Element | null {
  const shown = useUiStore((s) => s.report);
  const showReport = useUiStore((s) => s.showReport);
  if (!shown) return null;
  const { report, cause } = shown;
  const close = (): void => showReport(null);
  return (
    <Sheet title={t('report.title', { day: report.day })} onClose={close}>
      <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {cause !== 'sleep' && (
          <p className="rounded-2xl bg-terracotta-light px-3 py-2 text-sm font-semibold">
            {cause === 'faint' ? t('report.fainted') : t('report.dozed')}
          </p>
        )}
        <p className="text-center font-semibold">{t(reflection(report))}</p>
        {report.bestSeller && (
          <p className="flex items-center justify-center gap-2 text-sm font-bold">
            <ItemIcon itemId={report.bestSeller} size={28} />
            {t('report.bestSeller', { item: t(`items.${report.bestSeller}`) })}
          </p>
        )}
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <DaySheet stats={report} />
        </div>
        <p className="text-center text-sm font-bold text-ink-soft">
          {t('report.reputation', {
            from: oneDecimal(report.repStart),
            to: oneDecimal(report.repEnd),
          })}
        </p>
        <span className="flex-1" />
        <button
          type="button"
          onClick={close}
          className="min-h-12 rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md"
        >
          {t('report.continue')}
        </button>
      </div>
    </Sheet>
  );
}
