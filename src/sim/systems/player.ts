import { WORLD } from '../../config/game';
import { HOME_FACING, HOME_SPAWN } from '../../content/village';
import { refuse, toast, type SimResult } from '../events';
import type { GameState, Vec2 } from '../state';

const clamp = (value: number, limit: number): number => Math.min(limit, Math.max(-limit, value));

/**
 * Records where the render layer has walked the player. Non-finite input is
 * ignored, the position is clamped to the walkable map, and nothing moves
 * while he is minding the counter or resting.
 */
export function setPlayerPosition(state: GameState, pos: Vec2, facing: number): SimResult {
  if (state.player.activity !== 'free') return { state, events: [] };
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z) || !Number.isFinite(facing)) {
    return { state, events: [] };
  }
  const limit = WORLD.walkLimit;
  return {
    state: {
      ...state,
      player: { ...state.player, pos: { x: clamp(pos.x, limit), z: clamp(pos.z, limit) }, facing },
    },
    events: [],
  };
}

/** Puts Pak Darmo next to his bed and tells the render layer to snap there. */
export function teleportHome(state: GameState): GameState {
  return {
    ...state,
    player: {
      ...state.player,
      pos: HOME_SPAWN,
      facing: HOME_FACING,
      teleportSeq: state.player.teleportSeq + 1,
    },
  };
}

/** Settings rescue for a stuck Pak Darmo: back home, but only while he is free to walk. */
export function rescuePlayer(state: GameState): SimResult {
  if (state.player.activity !== 'free') return refuse(state, 'toast.rescue.busy');
  return { state: teleportHome(state), events: [toast('toast.rescue.done', 'good')] };
}
