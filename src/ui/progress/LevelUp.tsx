import { useEffect, type JSX } from 'react';
import { t } from '../../i18n';
import { simEvents } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { StarIcon } from '../components/Icons';
import { Confetti } from '../juice/Confetti';

/** Shows the celebration card whenever the warung moves up a level. */
export function useLevelUp(): void {
  useEffect(
    () => simEvents.on('level/up', (event) => useUiStore.getState().showLevelUp(event.level)),
    [],
  );
}

export function LevelUp(): JSX.Element | null {
  const level = useUiStore((s) => s.levelUp);
  const showLevelUp = useUiStore((s) => s.showLevelUp);
  if (level === null) return null;
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-ink/50 p-6">
      <Confetti key={level} />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={t('level.celebrate', { level })}
        className="relative flex w-full max-w-sm animate-pop-in flex-col items-center gap-3 rounded-[1.75rem] border-4 border-ink bg-cream p-6 text-center shadow-2xl"
      >
        <div className="flex gap-1" aria-hidden>
          <StarIcon size={28} />
          <StarIcon size={40} />
          <StarIcon size={28} />
        </div>
        <p className="text-6xl font-black text-terracotta">{t('level.chip', { level })}</p>
        <h2 className="text-xl font-extrabold">{t('level.celebrate', { level })}</h2>
        <p className="text-sm text-ink-soft">{t('level.celebrateHint')}</p>
        <button
          type="button"
          onClick={() => showLevelUp(null)}
          className="mt-2 min-h-12 w-full rounded-2xl bg-paddy text-lg font-extrabold text-cream shadow-md"
        >
          {t('level.ok')}
        </button>
      </section>
    </div>
  );
}
