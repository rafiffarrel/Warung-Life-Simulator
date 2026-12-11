import { describe, expect, it } from 'vitest';
import { cachedRoute, followPath, headingOf, moveToward, walkAlong } from '../movement';

describe('movement', () => {
  const path = [
    { x: 0, z: 0 },
    { x: 2, z: 0 },
    { x: 2, z: 2 },
  ];

  it('steps toward a target without overshooting', () => {
    expect(moveToward({ x: 0, z: 0 }, { x: 3, z: 4 }, 1)).toEqual({
      pos: { x: 0.6, z: 0.8 },
      arrived: false,
    });
    expect(moveToward({ x: 0, z: 0 }, { x: 3, z: 4 }, 9)).toEqual({
      pos: { x: 3, z: 4 },
      arrived: true,
    });
  });

  it('walks a path waypoint by waypoint', () => {
    expect(followPath({ x: 0, z: 0 }, path, 1, 3)).toEqual({
      pos: { x: 2, z: 1 },
      idx: 2,
      done: false,
    });
    expect(followPath({ x: 0, z: 0 }, path, 1, 9)).toEqual({
      pos: { x: 2, z: 2 },
      idx: 3,
      done: true,
    });
  });

  it('turns walkers the way they move and keeps their heading when they stand still', () => {
    const walker = { pos: { x: 0, z: 0 }, facing: 1, path, pathIdx: 1 };
    expect(walkAlong(walker, 1)).toEqual({
      pos: { x: 1, z: 0 },
      facing: headingOf(1, 0),
      pathIdx: 1,
      done: false,
    });
    expect(walkAlong({ ...walker, pathIdx: 3 }, 1)).toMatchObject({ facing: 1, done: true });
    expect(headingOf(0, 1)).toBe(0);
  });

  it('memoizes routes by name', () => {
    const a = cachedRoute('test:a', { x: -32, z: 2 }, { x: -20, z: 2 });
    expect(cachedRoute('test:a', { x: 0, z: 0 }, { x: 1, z: 1 })).toBe(a);
    expect(a[0]).toEqual({ x: -32, z: 2 });
    expect(a[a.length - 1]).toEqual({ x: -20, z: 2 });
  });
});
