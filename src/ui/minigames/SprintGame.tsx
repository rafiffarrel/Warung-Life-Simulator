import { useEffect, useRef, useState, type JSX } from 'react';
import { t } from '../../i18n';
import { ItemIcon } from '../components/ItemIcon';
import {
  SPRINT_GOODS,
  advanceSprint,
  createSprint,
  secondsLeft,
  sprintDone,
  sprintResult,
  tapSprint,
  type SprintState,
} from './sprint';
import { useTicker } from './useTicker';

/** The one-minute Adu Laris sprint: tap what each customer asks for, as fast as you can. */
export function SprintGame({
  onDone,
}: {
  readonly onDone: (result: { served: number; avgStars: number }) => void;
}): JSX.Element {
  const [game, setGame] = useState<SprintState>(() => createSprint(Math.random));
  const [shake, setShake] = useState(0);
  const reported = useRef(false);
  const done = sprintDone(game);

  useTicker((dt) => setGame((s) => advanceSprint(s, dt, Math.random)), !done);

  useEffect(() => {
    if (!done || reported.current) return;
    reported.current = true;
    onDone(sprintResult(game));
  }, [done, game, onDone]);

  const c = game.customer;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between text-sm font-extrabold tabular-nums">
        <span>{t('aduLaris.time', { s: secondsLeft(game) })}</span>
        <span>{t('aduLaris.served', { n: game.served })}</span>
      </div>
      <div
        key={shake}
        className={`flex min-h-20 items-center justify-center gap-2 rounded-2xl bg-white p-2 shadow-sm ${
          shake > 0 ? 'animate-wobble' : ''
        }`}
        aria-live="polite"
      >
        {c ? (
          <>
            <span className="text-sm font-bold">{t('aduLaris.wants')}</span>
            {c.wants.map((id) => (
              <span key={id} className={c.bagged.includes(id) ? 'opacity-30' : ''}>
                <ItemIcon itemId={id} size={44} label={t(`items.${id}`)} />
              </span>
            ))}
          </>
        ) : (
          <span className="text-sm text-ink-soft">{t('aduLaris.waiting')}</span>
        )}
      </div>
      <p className="text-center text-xs text-ink-soft">{t('aduLaris.tapHint')}</p>
      <div className="grid grid-cols-3 gap-2">
        {SPRINT_GOODS.map((id) => (
          <button
            key={id}
            type="button"
            disabled={done}
            onClick={() => {
              const result = tapSprint(game, id);
              setGame(result.state);
              if (!result.ok && c) setShake((n) => n + 1);
            }}
            className="flex flex-col items-center gap-1 rounded-2xl bg-cream-dark p-2 text-xs font-bold active:scale-95 disabled:opacity-50"
          >
            <ItemIcon itemId={id} size={44} />
            {t(`items.${id}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
