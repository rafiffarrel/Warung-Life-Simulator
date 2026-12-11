import { describe, expect, it } from 'vitest';
import { NAV, WORLD } from '../../../config/game';
import { HOME_SPAWN, rect } from '../../../content/village';
import {
  NAV_GRID,
  buildNavGrid,
  cellAt,
  cellCenter,
  inGrid,
  isWalkable,
  nearestWalkable,
} from '../navGrid';

const wall = rect(-1, -5, 1, 5);
const grid = buildNavGrid([wall], 0.5, 0.3);

describe('buildNavGrid', () => {
  it('covers the walkable square of the map', () => {
    expect(grid.cols * grid.cellSize).toBeCloseTo(WORLD.walkLimit * 2);
    expect(grid.rows).toBe(grid.cols);
    expect(grid.blocked).toHaveLength(grid.cols * grid.rows);
  });

  it('blocks cells within the clearance of an obstacle', () => {
    expect(isWalkable(grid, cellAt(grid, { x: 0, z: 0 }))).toBe(false);
    expect(isWalkable(grid, cellAt(grid, { x: 1.2, z: 0 }))).toBe(false);
    expect(isWalkable(grid, cellAt(grid, { x: 1.6, z: 0 }))).toBe(true);
    expect(isWalkable(grid, cellAt(grid, { x: 0, z: 5.6 }))).toBe(true);
  });

  it('ignores obstacles outside the map', () => {
    const outside = buildNavGrid([rect(200, 200, 210, 210)]);
    expect(outside.blocked.every((b) => b === 0)).toBe(true);
  });
});

describe('cells', () => {
  it('round-trips between positions and cell centres', () => {
    const cell = cellAt(grid, { x: 3.1, z: -7.9 });
    const center = cellCenter(grid, cell);
    expect(Math.abs(center.x - 3.1)).toBeLessThanOrEqual(grid.cellSize / 2);
    expect(Math.abs(center.z + 7.9)).toBeLessThanOrEqual(grid.cellSize / 2);
    expect(cellAt(grid, center)).toEqual(cell);
  });

  it('treats cells outside the grid as blocked', () => {
    const outside = cellAt(grid, { x: WORLD.walkLimit + 1, z: 0 });
    expect(inGrid(grid, outside)).toBe(false);
    expect(isWalkable(grid, outside)).toBe(false);
    expect(isWalkable(grid, { col: -1, row: 0 })).toBe(false);
  });
});

describe('nearestWalkable', () => {
  it('returns the cell itself when it is walkable', () => {
    const p = { x: 10, z: 10 };
    expect(nearestWalkable(grid, p)).toEqual(cellAt(grid, p));
  });

  it('finds the closest free cell beside an obstacle', () => {
    const found = nearestWalkable(grid, { x: 0.9, z: 0 });
    expect(found).not.toBeNull();
    if (found) expect(cellCenter(grid, found).x).toBeGreaterThan(1.3);
  });

  it('gives up when everything nearby is blocked', () => {
    const boxed = buildNavGrid([rect(-20, -20, 20, 20)]);
    expect(nearestWalkable(boxed, { x: 0, z: 0 })).toBeNull();
  });
});

describe('NAV_GRID', () => {
  it('uses the configured cell size and lets Pak Darmo stand at home', () => {
    expect(NAV_GRID.cellSize).toBe(NAV.cellSize);
    expect(isWalkable(NAV_GRID, cellAt(NAV_GRID, HOME_SPAWN))).toBe(true);
  });
});
