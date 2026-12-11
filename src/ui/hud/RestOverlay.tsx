import type { JSX } from 'react';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';

/** While Pak Darmo naps on a bale-bale the clock runs fast; he can get up any time. */
export function RestOverlay(): JSX.Element | null {
  const resting = useGameStore((s) => s.sim.player.activity === 'resting');
  const energi = useGameStore((s) => Math.round(s.sim.player.needs.energi));
  const dispatch = useGameStore((s) => s.dispatch);
  if (!resting) return null;
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] mx-auto flex w-[min(20rem,90%)] flex-col items-center gap-2 rounded-3xl bg-cream/95 p-4 shadow-xl">
      <p className="font-extrabold">{t('rest.title')}</p>
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-cream-dark"
        role="meter"
        aria-label={t('hud.needValue', { need: t('hud.needs.energi'), value: energi })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={energi}
      >
        <div className="h-full rounded-full bg-[#e8a92a]" style={{ width: `${energi}%` }} />
      </div>
      <button
        type="button"
        onClick={() => dispatch({ type: 'player/wake' })}
        className="min-h-12 w-full rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md"
      >
        {t('rest.wake')}
      </button>
    </div>
  );
}
