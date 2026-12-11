import type { Vec2 } from '../state';
import {
  cellAt,
  cellCenter,
  isWalkable,
  nearestWalkable,
  type Cell,
  type NavGrid,
} from './navGrid';

const SQRT2 = Math.SQRT2;
const NEIGHBOURS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, 1, SQRT2],
  [-1, -1, SQRT2],
];

/** Min-heap of cell indices ordered by a score array. */
class Heap {
  private readonly items: number[] = [];
  constructor(private readonly scores: Float64Array) {}

  private score(index: number): number {
    return this.scores[index] ?? Infinity;
  }

  get size(): number {
    return this.items.length;
  }

  push(index: number): void {
    const items = this.items;
    items.push(index);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const p = items[parent] ?? 0;
      if (this.score(p) <= this.score(index)) break;
      items[i] = p;
      i = parent;
    }
    items[i] = index;
  }

  pop(): number {
    const items = this.items;
    const top = items[0] ?? -1;
    const last = items.pop() ?? -1;
    if (items.length === 0) return top;
    let i = 0;
    for (;;) {
      const left = i * 2 + 1;
      if (left >= items.length) break;
      const right = left + 1;
      const l = items[left] ?? 0;
      const r = items[right] ?? 0;
      const child = right < items.length && this.score(r) < this.score(l) ? right : left;
      const c = items[child] ?? 0;
      if (this.score(c) >= this.score(last)) break;
      items[i] = c;
      i = child;
    }
    items[i] = last;
    return top;
  }
}

/** Octile distance: the exact cost of an unobstructed 8-way grid path. */
export function octile(a: Cell, b: Cell): number {
  const dx = Math.abs(a.col - b.col);
  const dz = Math.abs(a.row - b.row);
  return Math.max(dx, dz) + (SQRT2 - 1) * Math.min(dx, dz);
}

/**
 * A* over the grid with 8-way moves; diagonals may not cut a blocked corner.
 * Returns the cells from `start` to `goal` inclusive, or null if unreachable.
 */
export function findCellPath(grid: NavGrid, start: Cell, goal: Cell): Cell[] | null {
  if (!isWalkable(grid, start) || !isWalkable(grid, goal)) return null;
  const { cols } = grid;
  const total = grid.cols * grid.rows;
  const g = new Float64Array(total).fill(Infinity);
  const f = new Float64Array(total).fill(Infinity);
  const from = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const startIndex = start.row * cols + start.col;
  const goalIndex = goal.row * cols + goal.col;
  const open = new Heap(f);
  g[startIndex] = 0;
  f[startIndex] = octile(start, goal);
  open.push(startIndex);

  while (open.size > 0) {
    const current = open.pop();
    if (current === goalIndex) break;
    if (closed[current]) continue;
    closed[current] = 1;
    const col = current % cols;
    const row = (current - col) / cols;
    for (const [dc, dr, cost] of NEIGHBOURS) {
      const next = { col: col + dc, row: row + dr };
      if (!isWalkable(grid, next)) continue;
      if (dc !== 0 && dr !== 0) {
        const cornersFree =
          isWalkable(grid, { col: col + dc, row }) && isWalkable(grid, { col, row: row + dr });
        if (!cornersFree) continue;
      }
      const index = next.row * cols + next.col;
      if (closed[index]) continue;
      const tentative = (g[current] ?? Infinity) + cost;
      if (tentative < (g[index] ?? Infinity)) {
        g[index] = tentative;
        f[index] = tentative + octile(next, goal);
        from[index] = current;
        open.push(index);
      }
    }
  }

  if (startIndex !== goalIndex && from[goalIndex] === -1) return null;
  const cells: Cell[] = [];
  for (let i = goalIndex; i !== -1; i = i === startIndex ? -1 : (from[i] ?? -1)) {
    const col = i % cols;
    cells.push({ col, row: (i - col) / cols });
  }
  return cells.reverse();
}

/** True when the straight segment a→b only crosses walkable cells. */
export function lineOfSight(grid: NavGrid, a: Vec2, b: Vec2): boolean {
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(1, Math.ceil(length / (grid.cellSize / 4)));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    if (!isWalkable(grid, cellAt(grid, p))) return false;
  }
  return true;
}

/** Drops every waypoint that a straight walk can skip (string pulling). */
export function smoothPath(grid: NavGrid, points: readonly Vec2[]): Vec2[] {
  const first = points[0];
  if (!first || points.length <= 2) return [...points];
  const result: Vec2[] = [first];
  let anchor = first;
  for (let i = 1; i < points.length - 1; i += 1) {
    const next = points[i + 1];
    const here = points[i];
    if (next && here && !lineOfSight(grid, anchor, next)) {
      result.push(here);
      anchor = here;
    }
  }
  const last = points[points.length - 1];
  if (last) result.push(last);
  return result;
}

/**
 * A walkable route between two world points: smoothed waypoints from `from`
 * to `to` (or to the nearest walkable spot when `to` is inside an obstacle).
 * Null when either end is boxed in or no route exists.
 */
export function findPath(grid: NavGrid, from: Vec2, to: Vec2): Vec2[] | null {
  const start = nearestWalkable(grid, from);
  const goal = nearestWalkable(grid, to);
  if (!start || !goal) return null;
  const cells = findCellPath(grid, start, goal);
  if (!cells) return null;
  const centers = smoothPath(
    grid,
    cells.map((cell) => cellCenter(grid, cell)),
  );
  const exact = cellAt(grid, to);
  const reachesTo = exact.col === goal.col && exact.row === goal.row;
  const end = reachesTo ? to : (centers[centers.length - 1] ?? to);
  return [from, ...centers.slice(1, -1), end];
}
