import { TIME } from '../config/game';
import { pipe, type SimResult } from './events';
import type { GameState } from './state';
import { updateCheckout } from './systems/checkout';
import { spawnCustomers, updateCustomers } from './systems/customers';
import { endDay, shouldDozeOff } from './systems/dayEnd';
import { updateDelivery } from './systems/delivery';
import { updateWeather } from './systems/weather';
import { GAME_SEC_PER_TICK } from './time';

/** One fixed step: how much real time passes (movement, patience) and how much game time (clock). */
export interface TickStep {
  readonly realDt: number;
  readonly gameDtSec: number;
}

/** The step for the current state: the clock runs at half speed while serving at the counter (D-05). */
export function tickStepFor(state: GameState): TickStep {
  const factor = state.player.activity === 'counter' ? TIME.counterFactor : 1;
  return { realDt: TIME.simDt, gameDtSec: Math.round(GAME_SEC_PER_TICK * factor) };
}

/** Advances the world by one fixed step (plan §5 tick order). */
export function tick(state: GameState, step: TickStep): SimResult {
  const advanced: GameState = {
    ...state,
    clock: { ...state.clock, t: state.clock.t + step.gameDtSec },
  };
  if (shouldDozeOff(advanced.clock)) return endDay(advanced, 'dozeOff');
  return pipe(
    advanced,
    updateWeather,
    (s) => updateDelivery(s, step.realDt),
    (s) => spawnCustomers(s, step.gameDtSec),
    (s) => updateCustomers(s, step.realDt),
    (s) => updateCheckout(s, step.realDt),
  );
}
