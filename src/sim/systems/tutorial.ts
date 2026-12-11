import { TUTORIAL } from '../../config/game';
import { TUTORIAL_STEPS } from '../../content/tutorial';
import { toast, type SimEvent, type SimResult } from '../events';
import type { GameState, TutorialState } from '../state';
import { sinceNow, taskProgress, type TaskProgress } from './tasks';

export type ActiveTutorial = Extract<TutorialState, { readonly status: 'active' }>;

/** Customers served since the serving step began. */
export const tutorialServed = (state: GameState, tutorial: ActiveTutorial): TaskProgress =>
  taskProgress(state, { kind: 'serve', count: TUTORIAL.serve }, tutorial.since);

/**
 * Whether the player has done what the step asks. Unpacking waits for an ojek
 * order to arrive and be shelved; a kurir order only comes tomorrow, so it does not hold the day up.
 */
export function stepDone(state: GameState, tutorial: ActiveTutorial): boolean {
  switch (tutorial.step) {
    case 'order':
      return state.orders.length > 0 || state.boxes.length > 0;
    case 'unpack':
      return state.boxes.length === 0 && state.orders.every((o) => o.method === 'kurir');
    case 'open':
      return state.shop.open;
    case 'serve':
      return tutorialServed(state, tutorial).done;
    case 'close':
      return !state.shop.open;
    case 'sleep':
      return state.clock.day > tutorial.day;
  }
}

/** Moves the guided first day along as the player does each step. */
export function updateTutorial(state: GameState): SimResult {
  let tutorial = state.tutorial;
  const events: SimEvent[] = [];
  while (tutorial.status === 'active' && stepDone(state, tutorial)) {
    if (tutorial.step === 'unpack' && state.orders.length > 0) {
      events.push(toast('toast.tutorial.kurirLater', 'info'));
    }
    const next = TUTORIAL_STEPS[TUTORIAL_STEPS.indexOf(tutorial.step) + 1];
    if (next === undefined) {
      tutorial = { status: 'done' };
      events.push(toast('toast.tutorial.done', 'good'));
    } else {
      tutorial = { status: 'active', step: next, since: sinceNow(state), day: state.clock.day };
    }
  }
  return tutorial === state.tutorial
    ? { state, events }
    : { state: { ...state, tutorial }, events };
}

/** The player can leave the guide at any time. */
export function skipTutorial(state: GameState): SimResult {
  if (state.tutorial.status !== 'active') return { state, events: [] };
  return {
    state: { ...state, tutorial: { status: 'skipped' } },
    events: [toast('toast.tutorial.skipped', 'info')],
  };
}
