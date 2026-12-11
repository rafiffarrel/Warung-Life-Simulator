import { TIME } from '../config/game';
import { pipe, type SimResult } from './events';
import type { GameState } from './state';
import { updateAway } from './systems/away';
import { updateCat } from './systems/cat';
import { updateCheckout } from './systems/checkout';
import { spawnCustomers, updateCustomers } from './systems/customers';
import { endDay, shouldDozeOff } from './systems/dayEnd';
import { updateDelivery } from './systems/delivery';
import { updateFishing } from './systems/fishing';
import { updateMissions } from './systems/missions';
import { fainted, updateNeeds } from './systems/needs';
import { updateNpcs } from './systems/npcSchedule';
import { noteLevelReady } from './systems/progression';
import { updateDust } from './systems/shop';
import { updateTutorial } from './systems/tutorial';
import { updateWeather } from './systems/weather';
import { updateWorldEvents } from './systems/worldEvents';
import { GAME_SEC_PER_TICK } from './time';

/** One fixed step: how much real time passes (movement, patience) and how much game time (clock). */
export interface TickStep {
  readonly realDt: number;
  readonly gameDtSec: number;
}

const CLOCK_FACTOR = {
  free: 1,
  counter: TIME.counterFactor,
  resting: TIME.restFactor,
  away: TIME.awayFactor,
  fishing: TIME.fishingFactor,
} as const;

/**
 * The step for the current state: the clock runs at half speed while serving
 * at the counter (D-05), and faster while resting, away or waiting for a bite.
 */
export function tickStepFor(state: GameState): TickStep {
  const factor = CLOCK_FACTOR[state.player.activity];
  return { realDt: TIME.simDt, gameDtSec: Math.round(GAME_SEC_PER_TICK * factor) };
}

/** Advances the world by one fixed step (plan §5 tick order). */
export function tick(state: GameState, step: TickStep): SimResult {
  const advanced: GameState = {
    ...state,
    clock: { ...state.clock, t: state.clock.t + step.gameDtSec },
  };
  if (shouldDozeOff(advanced.clock)) return endDay(advanced, 'dozeOff');
  const worn = updateNeeds(advanced, step.gameDtSec);
  if (fainted(worn.state)) {
    const ended = endDay(worn.state, 'faint');
    return { state: ended.state, events: [...worn.events, ...ended.events] };
  }
  const world = pipe(
    worn.state,
    updateAway,
    updateFishing,
    updateWeather,
    (s) => updateWorldEvents(s, state.clock.t),
    (s) => updateDelivery(s, step.realDt),
    (s) => ({ state: updateCat(updateNpcs(s, step.realDt), step.realDt), events: [] }),
    (s) => updateDust(s, step.gameDtSec),
    (s) => spawnCustomers(s, step.gameDtSec),
    (s) => updateCustomers(s, step.realDt),
    (s) => updateCheckout(s, step.realDt),
    updateMissions,
    noteLevelReady,
    updateTutorial,
  );
  return { state: world.state, events: [...worn.events, ...world.events] };
}
