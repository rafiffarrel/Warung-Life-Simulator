import { useState, type JSX } from 'react';
import { TUTORIAL } from '../../config/game';
import { TUTORIAL_STEPS, type TutorialStep } from '../../content/tutorial';
import { BOX_SPOT, COUNTER_SPOT, HOME_SPAWN } from '../../content/village';
import { t, type TextKey } from '../../i18n';
import type { Vec2 } from '../../sim/state';
import { tutorialServed } from '../../sim/systems/tutorial';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { Confirm } from '../components/Confirm';
import { ChevronIcon } from '../components/Icons';

/** Where each step happens, for the map's path. */
const STEP_PLACE: Readonly<Partial<Record<TutorialStep, { pos: Vec2; label: TextKey }>>> = {
  unpack: { pos: BOX_SPOT, label: 'tutorial.places.boxes' },
  open: { pos: COUNTER_SPOT, label: 'tutorial.places.counter' },
  serve: { pos: COUNTER_SPOT, label: 'tutorial.places.counter' },
  close: { pos: COUNTER_SPOT, label: 'tutorial.places.counter' },
  sleep: { pos: HOME_SPAWN, label: 'tutorial.places.bed' },
};

const SMALL = 'pointer-events-auto min-h-11 rounded-xl px-3 text-sm font-extrabold';
/** The open card is never wider than the gap left of Pak Darmo, who stands mid-screen. */
const WIDTH = 'max-w-[calc(50vw-1.75rem)]';

/** Short screens (small phones, any phone held sideways) start with the card folded. */
function startsUnfolded(): boolean {
  if (typeof window.matchMedia !== 'function') return true;
  return !window.matchMedia(`(max-height: ${TUTORIAL.foldBelowHeight}px)`).matches;
}

/**
 * The first-day guide (brief §10): one step at a time, with a shortcut and a way out.
 * It folds to a small pill while Pak Darmo walks, or whenever the player folds it.
 */
export function TutorialCard(): JSX.Element | null {
  const tutorial = useGameStore((s) => s.sim.tutorial);
  const served = useGameStore((s) =>
    s.sim.tutorial.status === 'active' ? tutorialServed(s.sim, s.sim.tutorial).current : 0,
  );
  const covered = useUiStore((s) => s.overlay !== 'none' || s.report !== null);
  const walking = useUiStore((s) => s.walking);
  /** At the counter the panel fills the bottom of the screen, so the card keeps to the text. */
  const compact = useGameStore((s) => s.sim.player.activity === 'counter');
  const { openPhone, track } = useUiStore.getState();
  const [unfolded, setUnfolded] = useState(startsUnfolded);
  const [asking, setAsking] = useState(false);
  if (tutorial.status !== 'active' || covered) return null;

  const { step } = tutorial;
  const place = STEP_PLACE[step];
  const n = TUTORIAL_STEPS.indexOf(step) + 1;
  const total = TUTORIAL_STEPS.length;
  const title = t(`tutorial.steps.${step}.title`);

  if (!unfolded || walking) {
    return (
      <button
        type="button"
        onClick={() => setUnfolded(true)}
        aria-expanded={false}
        aria-label={`${t('tutorial.unfold')}: ${t('tutorial.progress', { n, total })}, ${title}`}
        className={`pointer-events-auto flex min-h-11 max-w-[min(15rem,calc(100vw-1.5rem))] items-center gap-1.5 rounded-2xl border-2 border-sun bg-cream/95 px-3 text-sm font-extrabold shadow-md`}
      >
        <span className="shrink-0 text-terracotta-dark">
          {t('tutorial.progressShort', { n, total })}
        </span>
        <span className="truncate">{title}</span>
        <ChevronIcon className="shrink-0 text-ink-soft" />
      </button>
    );
  }

  return (
    // Only the buttons take taps: a thumb landing on the text goes to the joystick below.
    <section
      aria-label={t('tutorial.title')}
      className={`w-56 ${WIDTH} space-y-1.5 rounded-2xl border-2 border-sun bg-cream/95 p-3 shadow-md`}
    >
      <div className="flex items-start justify-between gap-1">
        <p className="text-xs font-extrabold text-terracotta-dark">
          {t('tutorial.title')} ·{' '}
          <span aria-hidden>{t('tutorial.progressShort', { n, total })}</span>
          <span className="sr-only">{t('tutorial.progress', { n, total })}</span>
        </p>
        <button
          type="button"
          onClick={() => setUnfolded(false)}
          aria-expanded
          aria-label={t('tutorial.fold')}
          className="pointer-events-auto -m-3 flex h-11 w-11 shrink-0 items-center justify-center text-ink-soft"
        >
          <ChevronIcon up />
        </button>
      </div>
      <h2 className="text-base font-black leading-tight">{title}</h2>
      <p className="text-[13px] leading-snug">
        {t(`tutorial.steps.${step}.body`, { current: served, target: TUTORIAL.serve })}
      </p>
      <div className={`flex flex-wrap items-center gap-1.5 pt-0.5 ${compact ? 'hidden' : ''}`}>
        {step === 'order' && (
          <button
            type="button"
            onClick={() => openPhone('belanja')}
            className={`${SMALL} bg-teal text-cream shadow`}
          >
            {t('tutorial.openShop')}
          </button>
        )}
        {place && (
          <button
            type="button"
            onClick={() => {
              track({ kind: 'place', pos: place.pos, label: place.label });
              openPhone('peta');
            }}
            className={`${SMALL} bg-teal text-cream shadow`}
          >
            {t('tutorial.show')}
          </button>
        )}
        <button
          type="button"
          onClick={() => setAsking(true)}
          className={`${SMALL} whitespace-nowrap px-1 text-xs text-ink-soft underline`}
        >
          {t('tutorial.skip')}
        </button>
      </div>
      {asking && (
        <Confirm
          title={t('tutorial.skipTitle')}
          confirmLabel={t('tutorial.skipConfirm')}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            useGameStore.getState().dispatch({ type: 'tutorial/skip' });
          }}
        >
          {t('tutorial.skipBody')}
        </Confirm>
      )}
    </section>
  );
}
