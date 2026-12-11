import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../../../config/game';
import { HOME_SPAWN } from '../../../content/village';
import { bareState, serving } from '../../__tests__/support/fixtures';
import { shopBot } from '../../__tests__/support/bot';
import { runSim, ticksPerHour } from '../../__tests__/support/run';
import { applyAction } from '../../reducer';
import {
  createInitialState,
  type DeliveryMethod,
  type GameState,
  type SupplierOrder,
} from '../../state';
import { tick, tickStepFor } from '../../tick';
import { sinceNow } from '../tasks';
import { stepDone, tutorialServed, updateTutorial, type ActiveTutorial } from '../tutorial';
import type { TutorialStep } from '../../../content/tutorial';

const order = (id: number, method: DeliveryMethod): SupplierOrder => ({
  id,
  lines: [{ itemId: 'teh_celup', qty: 1 }],
  method,
  eta: 0,
  lineCosts: [10_000],
  fee: 0,
});

/** The guide on `step`, counting from now. */
function onStep(state: GameState, step: TutorialStep): GameState {
  return {
    ...state,
    tutorial: { status: 'active', step, since: sinceNow(state), day: state.clock.day },
  };
}

const stepOf = (state: GameState): string =>
  state.tutorial.status === 'active' ? state.tutorial.step : state.tutorial.status;

const served = (state: GameState, n: number): GameState => ({
  ...state,
  stats: { ...state.stats, today: { ...state.stats.today, served: state.stats.today.served + n } },
});

describe('tutorial', () => {
  it('starts a new game on the first step', () => {
    expect(createInitialState(9).tutorial).toMatchObject({
      status: 'active',
      step: 'order',
      day: 1,
    });
  });

  it('waits on a step until the player does it, without touching the state', () => {
    const state = bareState();
    const result = updateTutorial(state);
    expect(result.state).toBe(state);
    expect(result.events).toEqual([]);
  });

  it('moves to unpacking once an ojek order is on its way, and on once it is shelved', () => {
    const ordered = updateTutorial({ ...bareState(), orders: [order(1, 'ojek')] }).state;
    expect(stepOf(ordered)).toBe('unpack');

    const arrived = { ...ordered, orders: [], boxes: [{ id: 2, lines: [] }] };
    expect(stepOf(updateTutorial(arrived).state)).toBe('unpack');

    const shelved = updateTutorial({ ...arrived, boxes: [] });
    expect(stepOf(shelved.state)).toBe('open');
    expect(shelved.events).toEqual([]);
  });

  it('does not hold the day up for a kurir order, and says it comes tomorrow', () => {
    const state = onStep({ ...bareState(), orders: [order(1, 'kurir')] }, 'unpack');
    const result = updateTutorial(state);
    expect(stepOf(result.state)).toBe('open');
    expect(result.events).toEqual([
      { type: 'toast', key: 'toast.tutorial.kurirLater', tone: 'info' },
    ]);
  });

  it('skips straight past steps that are already done', () => {
    const base = bareState();
    const open = { ...base, shop: { ...base.shop, open: true } };
    expect(stepOf(updateTutorial(onStep(open, 'unpack')).state)).toBe('serve');
  });

  it('counts only customers served after the serving step began', () => {
    const base = bareState();
    const start = onStep(served({ ...base, shop: { ...base.shop, open: true } }, 5), 'serve');
    const tutorial = start.tutorial as ActiveTutorial;
    expect(tutorialServed(start, tutorial)).toEqual({
      current: 0,
      target: TUTORIAL.serve,
      done: false,
    });

    const two = served(start, TUTORIAL.serve - 1);
    expect(stepDone(two, tutorial)).toBe(false);
    expect(stepOf(updateTutorial(two).state)).toBe('serve');

    const three = served(start, TUTORIAL.serve);
    expect(stepOf(updateTutorial(three).state)).toBe('close');
  });

  it('asks to close and then to sleep, and finishes on the next day', () => {
    const base = bareState();
    const closed = updateTutorial(
      onStep({ ...base, shop: { ...base.shop, open: false } }, 'close'),
    );
    expect(stepOf(closed.state)).toBe('sleep');

    expect(stepOf(updateTutorial(closed.state).state)).toBe('sleep');
    const morning = { ...closed.state, clock: { ...closed.state.clock, day: 2 } };
    const done = updateTutorial(morning);
    expect(done.state.tutorial).toEqual({ status: 'done' });
    expect(done.events).toEqual([{ type: 'toast', key: 'toast.tutorial.done', tone: 'good' }]);

    const later = updateTutorial(done.state);
    expect(later.state).toBe(done.state);
  });

  it('can be skipped once', () => {
    const skipped = applyAction(bareState(), { type: 'tutorial/skip' });
    expect(skipped.state.tutorial).toEqual({ status: 'skipped' });
    expect(skipped.events).toEqual([
      { type: 'toast', key: 'toast.tutorial.skipped', tone: 'info' },
    ]);
    const again = applyAction(skipped.state, { type: 'tutorial/skip' });
    expect(again.state).toBe(skipped.state);
    expect(again.events).toEqual([]);
  });

  it('advances during the tick', () => {
    const state = { ...bareState(), orders: [order(1, 'ojek')] };
    expect(stepOf(tick(state, tickStepFor(state)).state)).toBe('unpack');
  });

  it('is finished by a bot that plays the first days its own way', () => {
    const { state } = runSim(createInitialState(11), Math.round(ticksPerHour * 24 * 4), shopBot());
    expect(state.tutorial).toEqual({ status: 'done' });
  });
});

describe('stuck rescue', () => {
  it('teleports a free Pak Darmo home', () => {
    const base = bareState();
    const lost = { ...base, player: { ...base.player, pos: { x: 40, z: -40 } } };
    const result = applyAction(lost, { type: 'player/rescue' });
    expect(result.state.player.pos).toEqual(HOME_SPAWN);
    expect(result.state.player.teleportSeq).toBe(lost.player.teleportSeq + 1);
    expect(result.events).toEqual([{ type: 'toast', key: 'toast.rescue.done', tone: 'good' }]);
  });

  it('refuses while he is busy', () => {
    const busy = serving(bareState());
    const result = applyAction(busy, { type: 'player/rescue' });
    expect(result.state).toBe(busy);
    expect(result.events).toEqual([{ type: 'toast', key: 'toast.rescue.busy', tone: 'info' }]);
  });
});
