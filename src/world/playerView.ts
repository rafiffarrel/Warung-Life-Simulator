import type { BuildingId } from '../content/village';

/**
 * Frame-rate view of the player, written by the player controller and read by
 * the camera, lights and cutaway buildings. Kept outside React and zustand so
 * per-frame updates cause no re-renders.
 */
export const playerView: {
  x: number;
  z: number;
  facing: number;
  moving: boolean;
  inside: BuildingId | null;
} = { x: 0, z: 0, facing: 0, moving: false, inside: null };
