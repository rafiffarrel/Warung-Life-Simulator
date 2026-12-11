import { useCallback, useState, type JSX } from 'react';
import { t } from '../../i18n';
import { simulatedRivals, sprintScore, sprintedToday } from '../../sim/systems/aduLaris';
import { weekOf } from '../../sim/systems/market';
import type { GameState } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { TrophyIcon } from '../components/Icons';
import { formatRupiah } from '../format';
import { SprintGame } from '../minigames/SprintGame';

interface Standing {
  readonly name: string;
  readonly score: number;
  readonly you: boolean;
}

/** Today's table: the three rivals and Pak Darmo's warung, best first. */
export function standings(state: GameState, score: number): Standing[] {
  const rivals = simulatedRivals
    .rivals(state.seed, state.clock.day, state.progression.level)
    .map((r) => ({ name: t(`aduLaris.rivals.${r.id}`), score: r.score, you: false }));
  // Ties go to the rivals, as in the sim's ranking.
  return [...rivals, { name: t('aduLaris.you'), score, you: true }].sort(
    (a, b) => b.score - a.score || Number(a.you) - Number(b.you),
  );
}

function Results(): JSX.Element | null {
  const sim = useGameStore((s) => s.sim);
  const last = sim.aduLaris.last;
  if (!last) return null;
  const titledThisWeek = sim.aduLaris.titles.includes(sim.aduLaris.week);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-center text-2xl font-extrabold">
        {t('aduLaris.rank', { rank: last.rank })}
      </p>
      <p className="text-center font-bold text-paddy-dark">
        {t('aduLaris.prize', { amount: formatRupiah(last.prize) })}
      </p>
      {last.rank === 1 && titledThisWeek && (
        <p className="rounded-xl bg-sun/50 p-2 text-center text-sm font-extrabold">
          {t('aduLaris.titleWon')}
        </p>
      )}
      <ol className="space-y-1">
        {standings(sim, last.score).map((row, i) => (
          <li
            key={row.name}
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-bold ${
              row.you ? 'bg-paddy-light' : 'bg-white'
            }`}
          >
            <span>
              {i + 1}. {row.name}
            </span>
            <span className="tabular-nums">{row.score}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

type Phase = 'idle' | 'play' | { readonly served: number; readonly avgStars: number };

/** Adu Laris: a one-minute sales sprint once a day against three rival warungs (brief §8). */
export function AduLaris(): JSX.Element {
  const played = useGameStore((s) => sprintedToday(s.sim));
  const week = useGameStore((s) => s.sim.aduLaris);
  const dispatch = useGameStore((s) => s.dispatch);
  const [phase, setPhase] = useState<Phase>('idle');
  const finish = useCallback((r: { served: number; avgStars: number }) => setPhase(r), []);
  const day = useGameStore((s) => s.sim.clock.day);
  const weekBest = week.week === weekOf(day) ? week.weekBest : 0;

  let body: JSX.Element;
  if (played) {
    body = (
      <>
        <Results />
        <p className="text-center text-sm text-ink-soft">{t('aduLaris.doneToday')}</p>
      </>
    );
  } else if (phase === 'play') {
    body = <SprintGame onDone={finish} />;
  } else if (phase === 'idle') {
    body = (
      <>
        <p className="text-sm text-ink-soft">{t('aduLaris.intro')}</p>
        <button
          type="button"
          onClick={() => setPhase('play')}
          className="min-h-12 rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md active:scale-95"
        >
          {t('aduLaris.start')}
        </button>
      </>
    );
  } else {
    body = (
      <>
        <p className="text-center text-2xl font-extrabold">
          {t('aduLaris.score', { score: sprintScore(phase.served, phase.avgStars) })}
        </p>
        <button
          type="button"
          onClick={() => dispatch({ type: 'aduLaris/finish', ...phase })}
          className="min-h-12 rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md active:scale-95"
        >
          {t('aduLaris.finish')}
        </button>
      </>
    );
  }
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
      <div className="flex items-center justify-center gap-3 text-sm font-bold text-ink-soft">
        <TrophyIcon size={26} />
        <span>{t('aduLaris.weekBest', { score: weekBest })}</span>
        <span>{t('aduLaris.titles', { n: week.titles.length })}</span>
      </div>
      {body}
    </div>
  );
}
