import type { Vec2 } from '../sim/state';

/** A walker's last two positions from the sim, and the tick the newer one belongs to. */
export interface PoseTrack {
  readonly prev: Vec2;
  readonly curr: Vec2;
  readonly tick: number;
}

const far = (a: Vec2, b: Vec2, snap: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) > snap;

/**
 * Takes in the sim's position for this frame. On a new tick the old target becomes the
 * starting point; a jump longer than `snap` (a teleport) restarts the track at once.
 */
export function followTick(
  track: PoseTrack | null,
  pos: Vec2,
  tick: number,
  snap: number,
): PoseTrack {
  if (!track || far(track.curr, pos, snap)) return { prev: pos, curr: pos, tick };
  if (tick !== track.tick) return { prev: track.curr, curr: pos, tick };
  if (pos.x === track.curr.x && pos.z === track.curr.z) return track;
  return { ...track, curr: pos };
}

/** The position `alpha` (0..1) of the way from the previous tick's spot to the current one. */
export function lerpTrack(track: PoseTrack, alpha: number): Vec2 {
  const a = Math.min(1, Math.max(0, alpha));
  return {
    x: track.prev.x + (track.curr.x - track.prev.x) * a,
    z: track.prev.z + (track.curr.z - track.prev.z) * a,
  };
}
