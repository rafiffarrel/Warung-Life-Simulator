import type { JSX } from 'react';
import { t } from '../../i18n';
import { useUiStore } from '../../store/uiStore';
import { Sheet } from '../components/Sheet';
import { DaySheet } from '../phone/BukuKas';

const oneDecimal = (n: number): string => n.toFixed(1).replace('.', ',');

/** The end-of-day summary shown after Pak Darmo sleeps (or dozes off). */
export function DayReport(): JSX.Element | null {
  const shown = useUiStore((s) => s.report);
  const showReport = useUiStore((s) => s.showReport);
  if (!shown) return null;
  const { report, dozedOff } = shown;
  const close = (): void => showReport(null);
  return (
    <Sheet title={t('report.title', { day: report.day })} onClose={close}>
      <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {dozedOff && (
          <p className="rounded-2xl bg-terracotta-light px-3 py-2 text-sm font-semibold">
            {t('report.dozed')}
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
