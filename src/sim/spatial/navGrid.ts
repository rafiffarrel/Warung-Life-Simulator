import { NAV, WORLD } from '../../config/game';
import type { Rect } from '../../content/village';
import type { Vec2 } from '../state';
import { COLLIDERS } from './colliders';

/** Walkability of the village on a square grid, baked once from the colliders. */
export interface NavGrid {
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  /** World x/z of the grid's north-west corner. */
  readonly originX: number;
  readonly originZ: number;
  /** 1 = blocked, 0 = walkable; index = row * cols + col. */
  readonly blocked: Uint8Array;
}

export interface Cell {
  readonly col: number;
  readonly row: number;
}

/**
 * Marks every cell whose centre lies within `clearance` of an obstacle, or
 * outside the walkable area, as blocked.
 */
export function buildNavGrid(
  colliders: readonly Rect[] = COLLIDERS,
  cellSize: number = NAV.cellSize,
  clearance: number = NAV.clearance,
): NavGrid {
  const size = WORLD.walkLimit * 2;
  const cols = Math.round(size / cellSize);
  const rows = cols;
  const originX = -WORLD.walkLimit;
  const originZ = -WORLD.walkLimit;
  const blocked = new Uint8Array(cols * rows);
  const toCol = (x: number): number => (x - originX) / cellSize - 0.5;
  const toRow = (z: number): number => (z - originZ) / cellSize - 0.5;
  for (const r of colliders) {
    const c0 = Math.max(0, Math.ceil(toCol(r.minX - clearance)));
    const c1 = Math.min(cols - 1, Math.floor(toCol(r.maxX + clearance)));
    const r0 = Math.max(0, Math.ceil(toRow(r.minZ - clearance)));
    const r1 = Math.min(rows - 1, Math.floor(toRow(r.maxZ + clearance)));
    for (let row = r0; row <= r1; row += 1) {
      for (let col = c0; col <= c1; col += 1) blocked[row * cols + col] = 1;
    }
  }
  return { cols, rows, cellSize, originX, originZ, blocked };
}

export function inGrid(grid: NavGrid, cell: Cell): boolean {
  return cell.col >= 0 && cell.row >= 0 && cell.col < grid.cols && cell.row < grid.rows;
}

export function isWalkable(grid: NavGrid, cell: Cell): boolean {
  return inGrid(grid, cell) && grid.blocked[cell.row * grid.cols + cell.col] === 0;
}

/** The cell containing `p` (it may be outside the grid). */
export function cellAt(grid: NavGrid, p: Vec2): Cell {
  return {
    col: Math.floor((p.x - grid.originX) / grid.cellSize),
    row: Math.floor((p.z - grid.originZ) / grid.cellSize),
  };
}

export function cellCenter(grid: NavGrid, cell: Cell): Vec2 {
  return {
    x: grid.originX + (cell.col + 0.5) * grid.cellSize,
    z: grid.originZ + (cell.row + 0.5) * grid.cellSize,
  };
}

/** The walkable cell nearest to `p`, searching rings outward up to `maxRing` cells. */
export function nearestWalkable(grid: NavGrid, p: Vec2, maxRing = 6): Cell | null {
  const start = cellAt(grid, p);
  if (isWalkable(grid, start)) return start;
  for (let ring = 1; ring <= maxRing; ring += 1) {
    let best: Cell | null = null;
    let bestDist = Infinity;
    for (let dr = -ring; dr <= ring; dr += 1) {
      for (let dc = -ring; dc <= ring; dc += 1) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
        const cell = { col: start.col + dc, row: start.row + dr };
        if (!isWalkable(grid, cell)) continue;
        const c = cellCenter(grid, cell);
        const dist = Math.hypot(c.x - p.x, c.z - p.z);
        if (dist < bestDist) {
          best = cell;
          bestDist = dist;
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/** The village's nav grid. */
export const NAV_GRID: NavGrid = buildNavGrid();
