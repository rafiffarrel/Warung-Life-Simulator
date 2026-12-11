import type { SimResult } from './events';
import type { GameState } from './state';
import { endDay, shouldDozeOff } from './systems/dayEnd';
import { updateWeather } from './systems/weather';

/** Advances the world by one fixed step of `gameDtSec` game-seconds. */
export function tick(state: GameState, gameDtSec: number): SimResult {
  const advanced: GameState = {
    ...state,
    clock: { ...state.clock, t: state.clock.t + gameDtSec },
  };
  if (shouldDozeOff(advanced.clock)) return endDay(advanced, 'dozeOff');
  return updateWeather(advanced);
}
