import type { Action } from './actions';
import type { SimResult } from './events';
import type { GameState } from './state';
import { requestSleep } from './systems/dayEnd';
import { setPlayerPosition } from './systems/player';

/** Validates and applies one player action. Invalid actions leave the state unchanged. */
export function applyAction(state: GameState, action: Action): SimResult {
  switch (action.type) {
    case 'player/sleep':
      return requestSleep(state);
    case 'player/setPosition':
      return setPlayerPosition(state, action.pos, action.facing);
  }
}
