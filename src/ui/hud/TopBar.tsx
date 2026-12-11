import type { JSX } from 'react';
import { t } from '../../i18n';
import { calendarOf } from '../../sim/time';
import { useGameStore } from '../../store/gameStore';
import { Clock } from './Clock';

/** HUD strip along the top edge: day and date on the left, clock and weather on the right. */
export function TopBar(): JSX.Element {
  const day = useGameStore((s) => s.sim.clock.day);
  const date = calendarOf(day);
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="rounded-2xl bg-cream/90 px-3 py-1.5 shadow-md">
        <p className="text-sm font-extrabold text-terracotta-dark">{t('hud.day', { day })}</p>
        <p className="text-sm text-ink-soft">
          {t('hud.date', {
            weekday: t(`calendar.weekday.${date.weekday}`),
            dayOfMonth: date.dayOfMonth,
            month: t(`calendar.month.${date.month}`),
          })}
        </p>
      </div>
      <Clock />
    </header>
  );
}
