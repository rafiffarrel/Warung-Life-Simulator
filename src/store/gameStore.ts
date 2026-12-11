import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { Action } from '../sim/actions';
import { createEventBus, type SimEvent, type SimResult } from '../sim/events';
import { applyAction } from '../sim/reducer';
import { createInitialState, type GameState } from '../sim/state';
import { tick } from '../sim/tick';
import { GAME_SEC_PER_TICK } from '../sim/time';

export type PauseReason = 'hidden';

export interface GameStore {
  readonly sim: GameState;
  readonly pauseReasons: readonly PauseReason[];
  /** Sends a player action to the sim. */
  readonly dispatch: (action: Action) => void;
  /** Runs one fixed sim tick. */
  readonly step: () => void;
  readonly setPaused: (reason: PauseReason, paused: boolean) => void;
}

/** Sim → UI notifications (toasts, sounds, story popups). */
export const simEvents = createEventBus<SimEvent>();

function randomSeed(): number {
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
      pauseReasons: [],
      dispatch: (action) => commit(applyAction(get().sim, action)),
      step: () => commit(tick(get().sim, GAME_SEC_PER_TICK)),
      setPaused: (reason, paused) => {
        const others = get().pauseReasons.filter((r) => r !== reason);
        set({ pauseReasons: paused ? [...others, reason] : others });
      },
    };
  }),
);
