import type { JSX } from 'react';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { lazyScreen } from '../lazyScreen';
import { LoadingPanel } from '../screens/LoadingScreen';
import { storyView } from './storyView';

/** The scenes' art and text load with the first scene (a cutscene, brief §12). */
const StoryCard = lazyScreen(
  () => import('./StoryCard').then((m) => m.StoryCard),
  <LoadingPanel />,
);

/** Raka's semester scenes and the ending, shown over everything once the day report is read. */
export function StoryScene(): JSX.Element | null {
  const view = useGameStore((s) => storyView(s.sim));
  const pending = useGameStore((s) => s.sim.story.pending);
  const blocked = useUiStore((s) => s.report !== null || s.levelUp !== null);
  if (view === null || blocked) return null;
  const label = pending ? t(`story.beatTitle.${pending.beat}`) : t('story.ending.title');
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-ink/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="w-full max-w-md animate-pop-in overflow-hidden rounded-[1.75rem] border-4 border-ink bg-cream shadow-2xl"
      >
        <StoryCard />
      </section>
    </div>
  );
}
