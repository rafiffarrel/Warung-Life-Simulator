import { useEffect, useRef, useState, type JSX } from 'react';
import { MINIGAMES } from '../../config/game';
import { t } from '../../i18n';
import {
  advanceRhythm,
  createRhythm,
  nextBeat,
  rhythmDone,
  rhythmScore,
  tapRhythm,
  type Grade,
  type RhythmState,
} from './rhythm';
import { useTicker } from './useTicker';

const GRADE_CLASS: Readonly<Record<Grade, string>> = {
  perfect: 'bg-paddy',
  good: 'bg-paddy-light',
  miss: 'bg-terracotta-light',
};

/** Planting seedlings on the beat: tap as the ring closes on the seedling. */
export function RhythmGame({ onDone }: { readonly onDone: (score: number) => void }): JSX.Element {
  const [game, setGame] = useState<RhythmState>(createRhythm);
  const [last, setLast] = useState<Grade | null>(null);
  const reported = useRef(false);
  const done = rhythmDone(game);

  useTicker((dt) => setGame((s) => advanceRhythm(s, dt)), !done);

  useEffect(() => {
    if (!done || reported.current) return;
    reported.current = true;
    onDone(rhythmScore(game));
  }, [done, game, onDone]);

  const tap = (): void => {
    const result = tapRhythm(game);
    setGame(result.state);
    if (result.grade) setLast(result.grade);
  };

  const i = nextBeat(game);
  const due = i === -1 ? 0 : (game.beats[i] ?? 0) - game.time;
  // The ring starts wide one beat ahead and closes on the seedling when it is due.
  const ring = Math.max(0, Math.min(1, due / MINIGAMES.rhythm.interval));
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-center text-sm text-ink-soft">{t('jobs.rhythm.hint')}</p>
      <div className="flex gap-1.5" aria-hidden>
        {game.grades.map((g, n) => (
          <span
            key={n}
            className={`h-3 w-6 rounded-full ${g ? GRADE_CLASS[g] : n === i ? 'bg-sun' : 'bg-cream-dark'}`}
          />
        ))}
      </div>
      <div className="relative flex h-40 w-40 items-center justify-center rounded-full bg-paddy-light/50">
        <span
          className="absolute rounded-full border-4 border-terracotta"
          style={{ width: `${30 + ring * 70}%`, height: `${30 + ring * 70}%` }}
        />
        <svg width="44" height="44" viewBox="0 0 32 32" aria-hidden>
          <path d="M16 28V12" stroke="#4f7f33" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M16 18c-5-1-8-5-8-9 5 0 8 4 8 9zM16 15c4-1 7-4 7-8-4 0-7 3-7 8z"
            fill="#6fa84a"
          />
        </svg>
      </div>
      <p className="h-6 font-extrabold" aria-live="polite">
        {last ? t(`jobs.rhythm.${last}`) : ''}
      </p>
      <button
        type="button"
        onPointerDown={tap}
        className="min-h-14 w-48 touch-none select-none rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md active:scale-95"
      >
        {t('jobs.rhythm.tap')}
      </button>
    </div>
  );
}
