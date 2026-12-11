/**
 * Every tunable number in the game lives here. Systems read from these
 * objects instead of hard-coding values, so balancing never touches logic.
 */

export const GAME = {
  title: 'Warung Kampung',
} as const;

export const WORLD = {
  /** Side length of the square village map, in world units (1 unit = 1 m). */
  size: 120,
} as const;

export const CAMERA = {
  fov: 45,
  /** Downward angle of the follow camera, in degrees. */
  pitchDeg: 50,
  /** Distance from the camera to its target, in world units. */
  distance: 38,
  near: 0.5,
  far: 400,
} as const;

export const RENDER = {
  /** Device-pixel-ratio range handed to the canvas (High quality preset). */
  dpr: [1, 1.75] as [number, number],
} as const;
