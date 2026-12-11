import { useState, type JSX } from 'react';
import { BEATS, type BeatId, type Variant } from '../../content/story';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { Typewriter } from '../components/Typewriter';
import { Confetti } from '../juice/Confetti';
import { Scenery } from './Scenery';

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
      <Confetti />
      {/* Positioned, so it paints over the confetti. */}
      <div className="relative">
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
      </div>
    </>
  );
}

/** The scene for the waiting story beat, or the ending once Raka has graduated. */
export function StoryCard(): JSX.Element {
  const pending = useGameStore((s) => s.sim.story.pending);
  return pending ? (
    <Beat key={pending.beat} beatId={pending.beat} variant={pending.variant} />
  ) : (
    <Ending />
  );
}
