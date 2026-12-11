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

/** Where each step happens, for the map's path. */
const STEP_PLACE: Readonly<Partial<Record<TutorialStep, { pos: Vec2; label: TextKey }>>> = {
  unpack: { pos: BOX_SPOT, label: 'tutorial.places.boxes' },
  open: { pos: COUNTER_SPOT, label: 'tutorial.places.counter' },
  serve: { pos: COUNTER_SPOT, label: 'tutorial.places.counter' },
  close: { pos: COUNTER_SPOT, label: 'tutorial.places.counter' },
  sleep: { pos: HOME_SPAWN, label: 'tutorial.places.bed' },
};

const SMALL = 'min-h-11 rounded-xl px-3 text-sm font-extrabold';

/** The first-day guide (brief §10): one step at a time, with a shortcut and a way out. */
export function TutorialCard(): JSX.Element | null {
  const tutorial = useGameStore((s) => s.sim.tutorial);
  const served = useGameStore((s) =>
    s.sim.tutorial.status === 'active' ? tutorialServed(s.sim, s.sim.tutorial).current : 0,
  );
  const covered = useUiStore((s) => s.overlay !== 'none' || s.report !== null);
  /** At the counter the panel fills the bottom of the screen, so the card keeps to the text. */
  const compact = useGameStore((s) => s.sim.player.activity === 'counter');
  const { openPhone, track } = useUiStore.getState();
  const [asking, setAsking] = useState(false);
  if (tutorial.status !== 'active' || covered) return null;

  const { step } = tutorial;
  const place = STEP_PLACE[step];
  return (
    <section
      aria-label={t('tutorial.title')}
      className="pointer-events-auto w-56 max-w-[60vw] space-y-1.5 rounded-2xl border-2 border-sun bg-cream/95 p-3 shadow-md"
    >
      <p className="text-xs font-extrabold text-terracotta-dark">
        {t('tutorial.title')} ·{' '}
        {t('tutorial.progress', {
          n: TUTORIAL_STEPS.indexOf(step) + 1,
          total: TUTORIAL_STEPS.length,
        })}
      </p>
      <h2 className="text-base font-black leading-tight">{t(`tutorial.steps.${step}.title`)}</h2>
      <p className="text-sm leading-snug">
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
          className={`${SMALL} text-ink-soft underline`}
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
