import { BUILDINGS, DOCK, rectContains } from '../content/village';
import type { Vec2 } from '../sim/state';

/** Top of building floors and the dock, in metres. */
export const FLOOR_TOP = 0.12;
/** Standing height outdoors: just above the asphalt so feet never sink into the road. */
export const OUTDOOR_TOP = 0.06;

const RAISED = [...BUILDINGS.filter((b) => b.interior).map((b) => b.rect), DOCK];

/**
 * Height Pak Darmo's feet rest at when standing at `p`. Floors count a little
 * beyond their edge so his sandals step up in the doorway, not inside the slab.
 */
export function groundHeight(p: Vec2): number {
  return RAISED.some((r) => rectContains(r, p, 0.25)) ? FLOOR_TOP : OUTDOOR_TOP;
}
