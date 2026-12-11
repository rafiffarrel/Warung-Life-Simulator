import { useState, type JSX } from 'react';
import { BEATS, type BeatId, type Variant } from '../../content/story';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { Typewriter } from '../components/Typewriter';
import { Scenery } from './Scenery';
import { storyView } from './storyView';

const SPEAKER_TINT = { raka: 'bg-teal', darmo: 'bg-terracotta', narrator: '' } as const;

function Beat({
  beatId,
  variant,
}: {
  readonly beatId: BeatId;
  readonly variant: Variant;
}): JSX.Element {
  const dispatch = useGameStore((s) => s.dispatch);
  const [index, setIndex] = useState(0);
  const beat = BEATS[beatId];
  const lines = beat.lines[variant];
  const line = lines[Math.min(index, lines.length - 1)];
  const last = index >= lines.length - 1;
  return (
    <>
      <Scenery id={beat.scene} className="block aspect-video w-full border-b-4 border-ink" />
      <div className="space-y-3 p-4">
        <h2 className="text-center text-lg font-black text-terracotta-dark">
          {t(`story.beatTitle.${beatId}`)}
        </h2>
        {line && (
          <div className="min-h-24" aria-live="polite">
            {line.speaker !== 'narrator' && (
              <p
                className={`mb-1 inline-block rounded-full px-3 py-0.5 text-sm font-extrabold text-cream ${SPEAKER_TINT[line.speaker]}`}
              >
                {t(`story.speaker.${line.speaker}`)}
              </p>
            )}
            <p
              className={`text-base leading-relaxed ${line.speaker === 'narrator' ? 'italic text-ink-soft' : 'font-semibold'}`}
            >
              <Typewriter text={t(line.key)} />
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <p className="flex-1 text-xs font-bold tabular-nums text-ink-soft">
            {index + 1}/{lines.length}
          </p>
          <button
            type="button"
            onClick={() => (last ? dispatch({ type: 'story/seen' }) : setIndex(index + 1))}
            className="min-h-12 rounded-2xl bg-paddy px-6 text-base font-extrabold text-cream shadow-md transition-transform active:scale-95"
          >
            {last ? t('story.done') : t('story.continue')}
          </button>
        </div>
      </div>
    </>
  );
}

function Ending(): JSX.Element {
  const dispatch = useGameStore((s) => s.dispatch);
  return (
    <>
      <Scenery id="wisuda" className="block aspect-video w-full border-b-4 border-ink" />
      <div className="space-y-3 p-5 text-center">
        <h2 className="text-3xl font-black text-terracotta">{t('story.ending.title')}</h2>
        <p className="text-base leading-relaxed">{t('story.ending.body')}</p>
        <button
          type="button"
          onClick={() => dispatch({ type: 'story/seen' })}
          className="min-h-12 w-full rounded-2xl bg-paddy text-lg font-extrabold text-cream shadow-md transition-transform active:scale-95"
        >
          {t('story.ending.freePlay')}
        </button>
      </div>
    </>
  );
}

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
        {pending ? (
          <Beat key={pending.beat} beatId={pending.beat} variant={pending.variant} />
        ) : (
          <Ending />
        )}
      </section>
    </div>
  );
}
