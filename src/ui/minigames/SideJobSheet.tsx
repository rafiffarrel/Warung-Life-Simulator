import { useCallback, useState, type JSX } from 'react';
import { SIDE_JOBS, type MinigameKind, type SideJobId } from '../../content/sideJobs';
import { t } from '../../i18n';
import { wageFor } from '../../sim/systems/sideJobs';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { Sheet } from '../components/Sheet';
import { formatRupiah } from '../format';
import { lazyScreen, type LazyScreen } from '../lazyScreen';
import { LoadingPanel } from '../screens/LoadingScreen';

/** Each mini-game loads with its first side job. */
const GAMES: Readonly<
  Record<MinigameKind, LazyScreen<{ readonly onDone: (score: number) => void }>>
> = {
  rhythm: lazyScreen(() => import('./RhythmGame').then((m) => m.RhythmGame), <LoadingPanel />),
  timing: lazyScreen(() => import('./TimingGame').then((m) => m.TimingGame), <LoadingPanel />),
  quiz: lazyScreen(() => import('./QuizGame').then((m) => m.QuizGame), <LoadingPanel />),
};

type Phase =
  | { readonly step: 'intro' }
  | { readonly step: 'play' }
  | { readonly step: 'done'; readonly score: number };

function JobFlow({ jobId }: { readonly jobId: SideJobId }): JSX.Element {
  const def = SIDE_JOBS[jobId];
  const [phase, setPhase] = useState<Phase>({ step: 'intro' });
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  const dispatch = useGameStore((s) => s.dispatch);
  const finish = useCallback((score: number) => setPhase({ step: 'done', score }), []);
  const Game = GAMES[def.minigame];

  if (phase.step === 'play') {
    return (
      <div className="px-4 pb-6">
        <Game onDone={finish} />
      </div>
    );
  }
  if (phase.step === 'done') {
    return (
      <div className="flex flex-col items-center gap-3 px-4 pb-6 text-center">
        <p className="text-2xl font-extrabold">
          {t('jobs.score', { pct: Math.round(phase.score * 100) })}
        </p>
        <p className="text-lg font-bold text-paddy-dark">
          {t('jobs.pay', { amount: formatRupiah(wageFor(def, phase.score)) })}
        </p>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'sideJob/finish', jobId, score: phase.score });
            closeOverlay();
          }}
          className="min-h-12 w-full max-w-xs rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md"
        >
          {t('jobs.done')}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 px-4 pb-6 text-center">
      <p>{t(`jobs.about.${jobId}`)}</p>
      <p className="rounded-xl bg-white px-3 py-2 text-sm font-bold shadow-sm">
        {t('jobs.wage', {
          amount: formatRupiah(def.wage),
          energi: def.energi,
          minutes: def.minutes,
        })}
      </p>
      <button
        type="button"
        onClick={() => setPhase({ step: 'play' })}
        className="min-h-12 w-full max-w-xs rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md"
      >
        {t('jobs.start')}
      </button>
      <button type="button" onClick={closeOverlay} className="min-h-11 font-bold text-teal-dark">
        {t('jobs.cancel')}
      </button>
    </div>
  );
}

/**
 * A side job's sheet: what it is and pays, then its mini-game, then the
 * result, which is only sent to the sim when he confirms (D-33).
 */
export function SideJobSheet(): JSX.Element | null {
  const overlay = useUiStore((s) => s.overlay);
  const jobId = useUiStore((s) => s.sideJob);
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  if (overlay !== 'sideJob' || !jobId) return null;
  return (
    <Sheet title={t(`jobs.names.${jobId}`)} onClose={closeOverlay}>
      <div className="h-full overflow-y-auto pt-2">
        <JobFlow key={jobId} jobId={jobId} />
      </div>
    </Sheet>
  );
}
