import type { Vec2 } from '../sim/state';

const NORTH: Vec2 = { x: 0, z: -1 };
const SOUTH: Vec2 = { x: 0, z: 1 };
const WEST: Vec2 = { x: -1, z: 0 };
const EAST: Vec2 = { x: 1, z: 0 };

/** Movement keys by `KeyboardEvent.code`, so they work on any keyboard layout. */
export const MOVE_KEYS: Readonly<Record<string, Vec2>> = {
  KeyW: NORTH,
  ArrowUp: NORTH,
  KeyS: SOUTH,
  ArrowDown: SOUTH,
  KeyA: WEST,
  ArrowLeft: WEST,
  KeyD: EAST,
  ArrowRight: EAST,
};

/** Clamps a vector to length 1. */
export function clampLength(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.z);
  return length > 1 ? { x: v.x / length, z: v.z / length } : v;
}

/** Direction from the held movement keys. */
export function keysToVector(keys: ReadonlySet<string>): Vec2 {
  let x = 0;
  let z = 0;
  for (const code of keys) {
    const dir = MOVE_KEYS[code];
    if (dir) {
      x += dir.x;
      z += dir.z;
    }
  }
  return clampLength({ x: Math.sign(x), z: Math.sign(z) });
}

/**
 * Converts a joystick drag offset (CSS pixels, screen-down positive) into a
 * movement vector of length ≤ 1, with a dead zone that is rescaled away.
 */
export function joystickVector(dx: number, dy: number, radius: number, deadzone: number): Vec2 {
  const raw = clampLength({ x: dx / radius, z: dy / radius });
  const length = Math.hypot(raw.x, raw.z);
  if (length <= deadzone) return { x: 0, z: 0 };
  const scaled = (length - deadzone) / (1 - deadzone);
  return { x: (raw.x / length) * scaled, z: (raw.z / length) * scaled };
}

/** Live input, written by DOM handlers and read every frame by the player controller. */
export const inputState: { keys: Set<string>; joystick: Vec2 } = {
  keys: new Set<string>(),
  joystick: { x: 0, z: 0 },
};

/** Keyboard and joystick combined into one movement vector. */
export function readMoveInput(): Vec2 {
  const keys = keysToVector(inputState.keys);
  return clampLength({ x: keys.x + inputState.joystick.x, z: keys.z + inputState.joystick.z });
}
