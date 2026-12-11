import type { JSX } from 'react';
import { t } from '../../i18n';
import { calendarEventsNow, eventEnd } from '../../sim/systems/calendar';
import { useGameStore } from '../../store/gameStore';
import { categoryName, formatGameTime } from '../format';

const CHIP = 'rounded-2xl px-2.5 py-1 text-xs font-extrabold shadow-md';

/** What is going on in the village right now: gatherings, a power cut, dearer goods. */
export function EventChips(): JSX.Element | null {
  const clock = useGameStore((s) => s.sim.clock);
  const active = useGameStore((s) => s.sim.world.events);
  const spikes = useGameStore((s) => s.sim.market.spikes);
  const now = calendarEventsNow(clock);
  if (now.length === 0 && active.length === 0 && spikes.length === 0) return null;
  return (
    <ul className="flex max-w-[12rem] flex-col items-end gap-1.5" aria-label={t('misi.tabs.acara')}>
      {now.map((id) => (
        <li key={id} className={`${CHIP} bg-paddy-light text-ink`}>
          {t(`events.names.${id}`)} ·{' '}
          {t('events.until', { time: formatGameTime(eventEnd(id, clock.day)) })}
        </li>
      ))}
      {active.map((e) => (
        <li key={e.id} className={`${CHIP} bg-ink text-cream`}>
          {t('events.power', { time: formatGameTime(e.until) })}
        </li>
      ))}
      {spikes.map((s) => (
        <li key={s.category} className={`${CHIP} bg-terracotta-light text-ink`}>
          {t('events.spike', {
            category: categoryName(s.category),
            pct: Math.round((s.mult - 1) * 100),
          })}
        </li>
      ))}
    </ul>
  );
}

/** Banjir warning: the water is coming; lift the low goods before it gets in. */
export function FloodCard(): JSX.Element | null {
  const flood = useGameStore((s) => s.sim.world.flood);
  const dispatch = useGameStore((s) => s.dispatch);
  if (!flood) return null;
  return (
    <section
      className="pointer-events-auto absolute left-1/2 top-[max(9.5rem,calc(env(safe-area-inset-top)+9rem))] z-10 flex w-[min(20rem,88%)] -translate-x-1/2 flex-col gap-1 rounded-3xl border-4 border-teal bg-cream/95 p-3 text-center shadow-xl"
      role="alert"
    >
      <p className="font-extrabold text-teal-dark">{t('events.flood.title')}</p>
      {flood.lifted ? (
        <p className="text-sm font-bold text-paddy-dark">{t('events.flood.lifted')}</p>
      ) : (
        <>
          <p className="text-sm">{t('events.flood.body')}</p>
          <p className="text-xs text-ink-soft">
            {t('events.flood.timeLeft', { time: formatGameTime(flood.deadline) })}
          </p>
          <button
            type="button"
            onClick={() => dispatch({ type: 'flood/lift' })}
            className="mt-1 min-h-11 rounded-2xl bg-teal font-extrabold text-cream shadow-md active:scale-95"
          >
            {t('events.flood.lift')}
          </button>
        </>
      )}
    </section>
  );
}
