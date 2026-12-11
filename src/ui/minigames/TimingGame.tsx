import { useEffect, useRef, useState, type JSX } from 'react';
import { MINIGAMES } from '../../config/game';
import { t } from '../../i18n';
import {
  advanceTiming,
  createTiming,
  needleAt,
  tapTiming,
  timingDone,
  timingScore,
  type TimingState,
} from './timing';
import { useTicker } from './useTicker';

/** Lifting gas tubes: tap while the needle crosses the green zone. */
export function TimingGame({ onDone }: { readonly onDone: (score: number) => void }): JSX.Element {
  const [game, setGame] = useState<TimingState>(() => createTiming(Math.random));
  const reported = useRef(false);
  const done = timingDone(game);

  useTicker((dt) => setGame((s) => advanceTiming(s, dt)), !done);

  useEffect(() => {
    if (!done || reported.current) return;
    reported.current = true;
    onDone(timingScore(game));
  }, [done, game, onDone]);

  const zone = MINIGAMES.timing.zone;
  const tubes = MINIGAMES.timing.tubes;
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-center text-sm text-ink-soft">{t('jobs.timing.hint')}</p>
      <p className="font-bold">
        {t('jobs.timing.tube', { n: Math.min(tubes, game.results.length + 1), total: tubes })}
      </p>
      <div className="relative h-10 w-full max-w-xs rounded-full border-4 border-ink bg-cream-dark">
        <div
          className="absolute inset-y-0 bg-paddy"
          style={{ left: `${(game.zone - zone / 2) * 100}%`, width: `${zone * 100}%` }}
        />
        <div
          className="absolute -inset-y-2 w-1.5 -translate-x-1/2 rounded-full bg-terracotta-dark"
          style={{ left: `${needleAt(game) * 100}%` }}
        />
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: tubes }, (_, n) => {
          const r = game.results[n];
          const tint =
            r === undefined
              ? 'bg-cream-dark'
              : r >= 1
                ? 'bg-paddy'
                : r > 0
                  ? 'bg-sun'
                  : 'bg-terracotta-light';
          return <span key={n} className={`h-8 w-5 rounded-t-full ${tint}`} />;
        })}
      </div>
      <button
        type="button"
        onPointerDown={() => setGame((s) => tapTiming(s, Math.random).state)}
        className="min-h-14 w-48 touch-none select-none rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md active:scale-95"
      >
        {t('jobs.timing.lift')}
      </button>
    </div>
  );
}
