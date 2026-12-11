import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from '../../sim/state';
import { GAME_SEC_PER_TICK } from '../../sim/time';
import { simEvents, useGameStore } from '../gameStore';

beforeEach(() => {
  useGameStore.setState({ sim: createInitialState(42), pauseReasons: [] });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('gameStore', () => {
  it('starts a fresh game with a random seed', () => {
    expect(Number.isInteger(useGameStore.getState().sim.seed)).toBe(true);
  });

  it('step() advances the sim by one tick', () => {
    const before = useGameStore.getState().sim.clock.t;
    useGameStore.getState().step();
    expect(useGameStore.getState().sim.clock.t).toBe(before + GAME_SEC_PER_TICK);
  });

  it('dispatch() applies actions and publishes their events', () => {
    const onToast = vi.fn();
    const off = simEvents.on('toast', onToast);
    useGameStore.getState().dispatch({ type: 'player/sleep' });
    off();
    expect(onToast).toHaveBeenCalledWith({
      type: 'toast',
      key: 'toast.sleepTooEarly',
      tone: 'info',
    });
  });

  it('tracks pause reasons independently', () => {
    const { setPaused } = useGameStore.getState();
    setPaused('hidden', true);
    setPaused('hidden', true);
    expect(useGameStore.getState().pauseReasons).toEqual(['hidden']);
    setPaused('hidden', false);
    expect(useGameStore.getState().pauseReasons).toEqual([]);
  });

  it('notifies selector subscribers only when their slice changes', () => {
    const listener = vi.fn();
    const off = useGameStore.subscribe((s) => s.sim.clock.day, listener);
    useGameStore.getState().step();
    expect(listener).not.toHaveBeenCalled();
    useGameStore.setState({ sim: { ...useGameStore.getState().sim, clock: { day: 2, t: 0 } } });
    expect(listener).toHaveBeenCalledWith(2, 1);
    off();
  });
});
