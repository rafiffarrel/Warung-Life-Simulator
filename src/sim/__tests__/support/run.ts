import type { Action } from '../../actions';
import type { SimEvent } from '../../events';
import { applyAction } from '../../reducer';
import type { GameState } from '../../state';
import { tick, tickStepFor } from '../../tick';
import {
  GAME_SEC_PER_TICK,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  SECONDS_PER_DAY,
} from '../../time';

/** Decides which actions the scripted "player" sends before each tick. */
export type Policy = (state: GameState) => readonly Action[];

export interface RunResult {
  readonly state: GameState;
  readonly events: readonly SimEvent[];
}

/** Runs `ticks` fixed steps headlessly, applying the policy's actions before each one. */
export function runSim(initial: GameState, ticks: number, policy: Policy): RunResult {
  let state = initial;
  const events: SimEvent[] = [];
  for (let i = 0; i < ticks; i += 1) {
    for (const action of policy(state)) {
      const result = applyAction(state, action);
      state = result.state;
      events.push(...result.events);
    }
    const result = tick(state, tickStepFor(state));
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

/** Returns `state` with the clock set to hh:mm of its current gameplay day (hours may exceed 24). */
export function atTime(state: GameState, hours: number, minutes = 0): GameState {
  const t =
    (state.clock.day - 1) * SECONDS_PER_DAY +
    hours * SECONDS_PER_HOUR +
    minutes * SECONDS_PER_MINUTE;
  return { ...state, clock: { ...state.clock, t } };
}

export const ticksPerHour = SECONDS_PER_HOUR / GAME_SEC_PER_TICK;
