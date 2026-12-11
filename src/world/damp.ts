/**
 * Frame-rate independent exponential smoothing: moves `current` toward
 * `target`, covering the same fraction per real second at any frame rate.
 */
export function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/** Like `damp`, but for angles in radians, always turning the short way round. */
export function dampAngle(current: number, target: number, rate: number, dt: number): number {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * (1 - Math.exp(-rate * dt));
}
