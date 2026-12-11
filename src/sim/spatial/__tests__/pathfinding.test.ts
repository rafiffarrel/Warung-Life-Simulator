import { describe, expect, it } from 'vitest';
import { rect, type Rect } from '../../../content/village';
import type { Vec2 } from '../../state';
import { buildNavGrid, cellAt, isWalkable, type NavGrid } from '../navGrid';
import { findCellPath, findPath, lineOfSight, octile, smoothPath } from '../pathfinding';

const open = buildNavGrid([]);
/** A long wall from z = -10 to 10 at x = 0, with a way round either end. */
const walled = buildNavGrid([rect(-0.5, -10, 0.5, 10)]);

const length = (path: readonly Vec2[]): number =>
  path.slice(1).reduce((sum, p, i) => {
    const prev = path[i] ?? p;
    return sum + Math.hypot(p.x - prev.x, p.z - prev.z);
  }, 0);

function walkableAlong(grid: NavGrid, path: readonly Vec2[]): boolean {
  return path.slice(1).every((p, i) => lineOfSight(grid, path[i] ?? p, p));
}

describe('octile', () => {
  it('is the exact cost of an open 8-way path', () => {
    expect(octile({ col: 0, row: 0 }, { col: 3, row: 0 })).toBe(3);
    expect(octile({ col: 0, row: 0 }, { col: 2, row: 2 })).toBeCloseTo(2 * Math.SQRT2);
    expect(octile({ col: 0, row: 0 }, { col: 3, row: 1 })).toBeCloseTo(2 + Math.SQRT2);
  });
});

describe('findCellPath', () => {
  it('walks straight on open ground', () => {
    const a = cellAt(open, { x: 0, z: 0 });
    const b = cellAt(open, { x: 5, z: 0 });
    const cells = findCellPath(open, a, b);
    expect(cells).toHaveLength(11);
    expect(cells?.[0]).toEqual(a);
    expect(cells?.[10]).toEqual(b);
  });

  it('returns just the start when start and goal are the same cell', () => {
    const a = cellAt(open, { x: 1, z: 1 });
    expect(findCellPath(open, a, a)).toEqual([a]);
  });

  it('goes around a wall and never through it', () => {
    const a = cellAt(walled, { x: -3, z: 0 });
    const b = cellAt(walled, { x: 3, z: 0 });
    const cells = findCellPath(walled, a, b);
    expect(cells).not.toBeNull();
    expect(cells?.every((c) => isWalkable(walled, c))).toBe(true);
    expect(cells?.length).toBeGreaterThan(40);
  });

  it('refuses blocked ends and unreachable goals', () => {
    const inside = cellAt(walled, { x: 0, z: 0 });
    const free = cellAt(walled, { x: 3, z: 0 });
    expect(findCellPath(walled, inside, free)).toBeNull();
    expect(findCellPath(walled, free, inside)).toBeNull();

    const ring: Rect[] = [
      rect(-3, -3, 3, -2),
      rect(-3, 2, 3, 3),
      rect(-3, -3, -2, 3),
      rect(2, -3, 3, 3),
    ];
    const fenced = buildNavGrid(ring);
    expect(
      findCellPath(fenced, cellAt(fenced, { x: 0, z: 0 }), cellAt(fenced, { x: 10, z: 0 })),
    ).toBeNull();
  });

  it('does not cut diagonally between two touching obstacles', () => {
    const grid = buildNavGrid([rect(-2, -2, -0.01, -0.01), rect(0.01, 0.01, 2, 2)], 1, 0);
    const a = cellAt(grid, { x: 0.5, z: -0.5 });
    const b = cellAt(grid, { x: -0.5, z: 0.5 });
    expect(isWalkable(grid, a) && isWalkable(grid, b)).toBe(true);
    const cells = findCellPath(grid, a, b);
    expect(cells === null || cells.length > 2).toBe(true);
  });
});

describe('lineOfSight', () => {
  it('sees across open ground but not through walls', () => {
    expect(lineOfSight(walled, { x: -3, z: 0 }, { x: -3, z: 9 })).toBe(true);
    expect(lineOfSight(walled, { x: -3, z: 0 }, { x: 3, z: 0 })).toBe(false);
  });
});

describe('smoothPath', () => {
  it('collapses a straight line to its two ends', () => {
    const line = [0, 1, 2, 3, 4].map((x) => ({ x, z: 0.25 }));
    expect(smoothPath(open, line)).toEqual([line[0], line[4]]);
  });

  it('keeps short paths as they are', () => {
    expect(smoothPath(open, [])).toEqual([]);
    expect(smoothPath(open, [{ x: 0, z: 0 }])).toEqual([{ x: 0, z: 0 }]);
  });
});

describe('findPath', () => {
  it('starts and ends exactly at the requested points', () => {
    const from = { x: -3.1, z: 0.2 };
    const to = { x: 3.3, z: -0.4 };
    const path = findPath(walled, from, to);
    expect(path?.[0]).toEqual(from);
    expect(path?.[path.length - 1]).toEqual(to);
    expect(path && walkableAlong(walled, path.slice(1, -1))).toBe(true);
    expect(path && length(path)).toBeGreaterThan(20);
  });

  it('is a single straight hop on open ground', () => {
    expect(findPath(open, { x: 0, z: 0 }, { x: 8, z: 3 })).toEqual([
      { x: 0, z: 0 },
      { x: 8, z: 3 },
    ]);
  });

  it('stops beside an obstacle when the target is inside it', () => {
    const path = findPath(walled, { x: -3, z: 0 }, { x: -0.6, z: 0 });
    const end = path?.[path.length - 1];
    expect(end).toBeDefined();
    if (end) expect(isWalkable(walled, cellAt(walled, end))).toBe(true);
  });

  it('returns null when there is no way through', () => {
    const boxed = buildNavGrid([rect(-30, -30, 30, 30)]);
    expect(findPath(boxed, { x: 0, z: 0 }, { x: 40, z: 40 })).toBeNull();
    const split = buildNavGrid([rect(-60, -0.5, 60, 0.5)]);
    expect(findPath(split, { x: 0, z: -5 }, { x: 0, z: 5 })).toBeNull();
  });
});
