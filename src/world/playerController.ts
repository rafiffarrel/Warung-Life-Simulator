import { PLAYER } from '../config/game';
import type { Rect } from '../content/village';
import type { Vec2 } from '../sim/state';
import { COLLIDERS } from '../sim/spatial/colliders';
import { resolveCollisions } from './collision';

export interface MoveResult {
  readonly pos: Vec2;
  readonly facing: number;
  readonly moving: boolean;
  /** Distance actually travelled this frame, in metres. */
  readonly travelled: number;
}

/**
 * Moves the player for one render frame. Input longer than 1 is normalised so
 * diagonals aren't faster; movement is split into small sub-steps so a slow
 * frame can't tunnel through a wall.
 */
export function stepPlayer(
  pos: Vec2,
  facing: number,
  input: Vec2,
  dt: number,
  speed: number = PLAYER.speed,
  colliders: readonly Rect[] = COLLIDERS,
): MoveResult {
  const length = Math.hypot(input.x, input.z);
  if (length < 1e-3 || dt <= 0) return { pos, facing, moving: false, travelled: 0 };
  const scale = (length > 1 ? 1 / length : 1) * speed;
  const vx = input.x * scale;
  const vz = input.z * scale;
  const distance = Math.hypot(vx, vz) * dt;
  const steps = Math.max(1, Math.ceil(distance / PLAYER.maxStep));
  let current = pos;
  for (let i = 0; i < steps; i += 1) {
    current = resolveCollisions(
      { x: current.x + (vx * dt) / steps, z: current.z + (vz * dt) / steps },
      PLAYER.radius,
      colliders,
    );
  }
  return {
    pos: current,
    facing: Math.atan2(vx, vz),
    moving: true,
    travelled: Math.hypot(current.x - pos.x, current.z - pos.z),
  };
}
