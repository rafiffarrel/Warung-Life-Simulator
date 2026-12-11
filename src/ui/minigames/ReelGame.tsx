import { useEffect, useRef, useState, type JSX } from 'react';
import { t } from '../../i18n';
import { FishIcon } from '../components/Icons';
import { createReel, onFish, stepReel, type ReelState } from './reel';
import { useTicker } from './useTicker';

/** Hold the button (or Space) to lift the green box; keep the fish in it until the meter is full. */
export function ReelGame({
  difficulty,
  onDone,
}: {
  readonly difficulty: number;
  readonly onDone: (landed: boolean) => void;
}): JSX.Element {
  const [reel, setReel] = useState<ReelState>(() => createReel(difficulty, Math.random));
  const holding = useRef(false);
  const reported = useRef(false);

  useTicker((dt) => setReel((s) => stepReel(s, dt, holding.current, Math.random)), !reel.outcome);

  useEffect(() => {
    if (!reel.outcome || reported.current) return;
    reported.current = true;
    onDone(reel.outcome === 'landed');
  }, [reel.outcome, onDone]);

  useEffect(() => {
    const set =
      (down: boolean) =>
      (e: KeyboardEvent): void => {
        if (e.code !== 'Space') return;
        e.preventDefault();
        holding.current = down;
      };
    const keyDown = set(true);
    const keyUp = set(false);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
    };
  }, []);

  const press = (): void => {
    holding.current = true;
  };
  const release = (): void => {
    holding.current = false;
  };
  const inside = onFish(reel);
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-center text-sm text-ink-soft">{t('fishing.hint')}</p>
      <div className="flex items-stretch gap-3">
        <div className="relative h-64 w-16 overflow-hidden rounded-2xl border-4 border-ink bg-teal-light/60">
          <div
            className={`absolute inset-x-1 rounded-lg ${inside ? 'bg-paddy/80' : 'bg-paddy-light/80'}`}
            style={{
              height: `${reel.boxSize * 100}%`,
              bottom: `${(reel.box - reel.boxSize / 2) * 100}%`,
            }}
          />
          <div
            className="absolute left-1/2 -translate-x-1/2 translate-y-1/2"
            style={{ bottom: `${reel.fish * 100}%` }}
          >
            <FishIcon size={30} />
          </div>
        </div>
        <div
          className="relative w-4 overflow-hidden rounded-full border-2 border-ink bg-cream-dark"
          role="meter"
          aria-label={t('fishing.catch')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(reel.progress * 100)}
        >
          <div
            className="absolute inset-x-0 bottom-0 bg-sun"
            style={{ height: `${reel.progress * 100}%` }}
          />
        </div>
      </div>
      <button
        type="button"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        className="min-h-14 w-48 touch-none select-none rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md active:scale-95"
      >
        {t('fishing.hold')}
      </button>
    </div>
  );
}
