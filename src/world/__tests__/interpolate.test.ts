import { describe, expect, it } from 'vitest';
import { followTick, lerpTrack } from '../interpolate';

const SNAP = 2;

describe('followTick and lerpTrack', () => {
  it('starts still at the first position', () => {
    const track = followTick(null, { x: 1, z: 2 }, 5, SNAP);
    expect(lerpTrack(track, 0.5)).toEqual({ x: 1, z: 2 });
  });

  it('glides at an even pace from the last tick to the new one', () => {
    let track = followTick(null, { x: 0, z: 0 }, 1, SNAP);
    track = followTick(track, { x: 0.2, z: 0 }, 2, SNAP);
    expect(lerpTrack(track, 0).x).toBeCloseTo(0);
    expect(lerpTrack(track, 0.25).x).toBeCloseTo(0.05);
    expect(lerpTrack(track, 0.5).x).toBeCloseTo(0.1);
    expect(lerpTrack(track, 1).x).toBeCloseTo(0.2);
    expect(lerpTrack(track, 1.4).x).toBeCloseTo(0.2);
    // The same tick seen again on the next frame keeps the track.
    expect(followTick(track, { x: 0.2, z: 0 }, 2, SNAP)).toBe(track);
    track = followTick(track, { x: 0.4, z: 0 }, 3, SNAP);
    expect(track.prev).toEqual({ x: 0.2, z: 0 });
  });

  it('snaps on a teleport instead of sliding across the village', () => {
    let track = followTick(null, { x: 0, z: 0 }, 1, SNAP);
    track = followTick(track, { x: 30, z: 0 }, 2, SNAP);
    expect(lerpTrack(track, 0.1)).toEqual({ x: 30, z: 0 });
  });

  it('follows a small change within a tick', () => {
    let track = followTick(null, { x: 0, z: 0 }, 1, SNAP);
    track = followTick(track, { x: 0.1, z: 0 }, 1, SNAP);
    expect(lerpTrack(track, 1)).toEqual({ x: 0.1, z: 0 });
  });
});
