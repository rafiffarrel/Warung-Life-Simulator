import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { Action } from '../sim/actions';
import { createEventBus, type SimEvent, type SimResult } from '../sim/events';
import { applyAction } from '../sim/reducer';
import { createInitialState, type GameState } from '../sim/state';
import { tick, tickStepFor } from '../sim/tick';

export type PauseReason = 'hidden' | 'menu';

export interface GameStore {
  readonly sim: GameState;
  /** ISO time the current game was started, kept in its save files. */
  readonly createdAt: string;
  readonly pauseReasons: readonly PauseReason[];
  /** Sends a player action to the sim. */
  readonly dispatch: (action: Action) => void;
  /** Runs one fixed sim tick. */
  readonly step: () => void;
  readonly setPaused: (reason: PauseReason, paused: boolean) => void;
  /** Swaps in a new or loaded game. */
  readonly startGame: (sim: GameState, createdAt: string) => void;
}

/** Sim → UI notifications (toasts, sounds, story popups). */
export const simEvents = createEventBus<SimEvent>();

/** An action the player sent, with the state before and after (the same object when refused). */
export interface DispatchedAction {
  readonly type: 'dispatched';
  readonly action: Action;
  readonly before: GameState;
  readonly after: GameState;
}

/** Store → audio and autosave: every dispatched action, after its sim events. */
export const storeEvents = createEventBus<DispatchedAction>();

export function randomSeed(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] ?? 1;
}

export const useGameStore = create<GameStore>()(
  subscribeWithSelector((set, get) => {
    const commit = (result: SimResult): void => {
      set({ sim: result.state });
      for (const event of result.events) simEvents.emit(event);
    };
    return {
      sim: createInitialState(randomSeed()),
      createdAt: new Date().toISOString(),
      pauseReasons: [],
      dispatch: (action) => {
        const before = get().sim;
        const result = applyAction(before, action);
        commit(result);
        storeEvents.emit({ type: 'dispatched', action, before, after: result.state });
      },
      step: () => {
        const sim = get().sim;
        commit(tick(sim, tickStepFor(sim)));
      },
      setPaused: (reason, paused) => {
        if (get().pauseReasons.includes(reason) === paused) return;
        const others = get().pauseReasons.filter((r) => r !== reason);
        set({ pauseReasons: paused ? [...others, reason] : others });
      },
      startGame: (sim, createdAt) => set({ sim, createdAt }),
    };
  }),
);
