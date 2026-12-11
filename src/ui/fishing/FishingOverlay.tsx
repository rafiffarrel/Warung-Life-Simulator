import { useCallback, type JSX } from 'react';
import { FISH, FISH_IDS } from '../../content/fish';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { FishIcon } from '../components/Icons';
import { lazyScreen } from '../lazyScreen';
import { LoadingPanel } from '../screens/LoadingScreen';

/** The reel mini-game loads with the first bite. */
const ReelGame = lazyScreen(
  () => import('../minigames/ReelGame').then((m) => m.ReelGame),
  <LoadingPanel />,
);

/** What he has caught so far, as small chips. */
export function PantryChips(): JSX.Element | null {
  const pantry = useGameStore((s) => s.sim.player.pantry);
  const caught = FISH_IDS.filter((id) => (pantry[id] ?? 0) > 0);
  if (caught.length === 0) return null;
  return (
    <ul className="flex flex-wrap justify-center gap-1" aria-label={t('fishing.pantry')}>
      {caught.map((id) => (
        <li key={id} className="rounded-full bg-teal-light/40 px-2 text-xs font-bold">
          {t(`fishing.names.${id}`)} ×{pantry[id]}
        </li>
      ))}
    </ul>
  );
}

/**
 * On the dock: waiting for a bite on the fast fishing clock, then the reel
 * mini-game with the clock paused (D-58) until the fish is landed or lost.
 */
export function FishingOverlay(): JSX.Element | null {
  const fishing = useGameStore((s) => s.sim.player.fishing);
  const dispatch = useGameStore((s) => s.dispatch);
  const resolve = useCallback(
    (success: boolean) => dispatch({ type: 'fishing/resolve', success }),
    [dispatch],
  );
  if (!fishing) return null;
  if (fishing.bitten) {
    return (
      <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-ink/30 p-4">
        <section
          role="dialog"
          aria-label={t('fishing.bite')}
          className="flex w-[min(22rem,100%)] flex-col items-center gap-2 rounded-3xl bg-cream p-4 shadow-2xl"
        >
          <p className="text-lg font-extrabold">{t('fishing.bite')}</p>
          <ReelGame difficulty={FISH[fishing.fish].difficulty} onDone={resolve} />
        </section>
      </div>
    );
  }
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] mx-auto flex w-[min(20rem,90%)] flex-col items-center gap-2 rounded-3xl bg-cream/95 p-4 shadow-xl">
      <p className="flex items-center gap-2 font-extrabold">
        <FishIcon size={26} className="animate-wobble" />
        {t('fishing.waiting')}
      </p>
      <PantryChips />
      <button
        type="button"
        onClick={() => dispatch({ type: 'fishing/stop' })}
        className="min-h-12 w-full rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md"
      >
        {t('fishing.stop')}
      </button>
    </div>
  );
}
