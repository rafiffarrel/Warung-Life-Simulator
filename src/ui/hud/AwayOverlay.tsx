import type { JSX } from 'react';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { formatGameTime } from '../format';

/** While Pak Darmo is at a gathering or a side job the clock runs fast until he is back. */
export function AwayOverlay(): JSX.Element | null {
  const away = useGameStore((s) => (s.sim.player.activity === 'away' ? s.sim.player.away : null));
  if (!away) return null;
  const { reason } = away;
  const text =
    reason.kind === 'event'
      ? t('events.away.event', { event: t(`events.names.${reason.id}`) })
      : t('events.away.job', { job: t(`jobs.names.${reason.id}`) });
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] mx-auto flex w-[min(20rem,90%)] flex-col items-center gap-1 rounded-3xl bg-cream/95 p-4 text-center shadow-xl"
      role="status"
    >
      <p className="font-extrabold">{text}</p>
      <p className="text-sm text-ink-soft">
        {t('events.until', { time: formatGameTime(away.until) })}
      </p>
    </div>
  );
}
