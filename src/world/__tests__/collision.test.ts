import { describe, expect, it } from 'vitest';
import { PLAYER, WORLD } from '../../config/game';
import { rect } from '../../content/village';
import type { Rect } from '../../content/village';
import type { Vec2 } from '../../sim/state';
import { pushOutCircle, resolveCollisions } from '../collision';

const circleHits = (p: Vec2, radius: number, r: Rect): boolean =>
  pushOutCircle(p, radius, r) !== null;

const box = rect(0, 0, 2, 2);

describe('pushOutCircle', () => {
  it('leaves circles that do not touch alone', () => {
    expect(pushOutCircle({ x: -1, z: 1 }, 0.5, box)).toBeNull();
    expect(circleHits({ x: -1, z: 1 }, 0.5, box)).toBe(false);
  });

  it('pushes an overlapping circle straight out of the nearest side', () => {
    const out = pushOutCircle({ x: -0.2, z: 1 }, 0.5, box);
    expect(out?.x).toBeCloseTo(-0.5);
    expect(out?.z).toBeCloseTo(1);
  });

  it('pushes diagonally away from a corner', () => {
    const out = pushOutCircle({ x: -0.1, z: -0.1 }, 0.5, box);
    expect(out && Math.hypot(out.x, out.z)).toBeCloseTo(0.5);
    expect(out?.x).toBeCloseTo(out?.z ?? Number.NaN);
  });

  it('gets a circle whose centre is inside out through the closest edge', () => {
    expect(pushOutCircle({ x: 1.9, z: 1 }, 0.5, box)).toEqual({ x: 2.5, z: 1 });
    expect(pushOutCircle({ x: 1, z: 0.2 }, 0.5, box)).toEqual({ x: 1, z: -0.5 });
    expect(pushOutCircle({ x: 0.1, z: 1 }, 0.5, box)).toEqual({ x: -0.5, z: 1 });
    expect(pushOutCircle({ x: 1, z: 1.8 }, 0.5, box)).toEqual({ x: 1, z: 2.5 });
  });
});

describe('resolveCollisions', () => {
  it('settles between two boxes without overlapping either', () => {
    const left = rect(-2, -1, 0, 1);
    const right = rect(0.8, -1, 2.8, 1);
    const p = resolveCollisions({ x: 0.3, z: 0 }, 0.35, [left, right]);
    expect(circleHits(p, 0.349, left)).toBe(false);
    expect(circleHits(p, 0.349, right)).toBe(false);
  });

  it('keeps the player inside the map', () => {
    const limit = WORLD.walkLimit;
    expect(resolveCollisions({ x: 999, z: -999 }, PLAYER.radius, [])).toEqual({
      x: limit,
      z: -limit,
    });
  });

  it('uses the village colliders by default', () => {
    const insideMasjid = { x: -19, z: -15 };
    const out = resolveCollisions(insideMasjid);
    expect(out).not.toEqual(insideMasjid);
  });
});
