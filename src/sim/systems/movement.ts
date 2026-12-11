import { NAV_GRID } from '../spatial/navGrid';
import { findPath } from '../spatial/pathfinding';
import type { Vec2 } from '../state';

/** Moves `pos` up to `dist` metres toward `target`. */
export function moveToward(pos: Vec2, target: Vec2, dist: number): { pos: Vec2; arrived: boolean } {
  const dx = target.x - pos.x;
  const dz = target.z - pos.z;
  const gap = Math.hypot(dx, dz);
  if (gap <= dist) return { pos: target, arrived: true };
  return { pos: { x: pos.x + (dx / gap) * dist, z: pos.z + (dz / gap) * dist }, arrived: false };
}

/** Heading for movement along (dx, dz); 0 faces south like the player. */
export const headingOf = (dx: number, dz: number): number => Math.atan2(dx, dz);

/** Walks `dist` metres along `path` starting at waypoint `idx`. */
export function followPath(
  pos: Vec2,
  path: readonly Vec2[],
  idx: number,
  dist: number,
): { pos: Vec2; idx: number; done: boolean } {
  let p = pos;
  let i = idx;
  let left = dist;
  while (i < path.length) {
    const target = path[i];
    if (!target) break;
    const step = moveToward(p, target, left);
    left -= Math.hypot(step.pos.x - p.x, step.pos.z - p.z);
    p = step.pos;
    if (!step.arrived) break;
    i += 1;
  }
  return { pos: p, idx: i, done: i >= path.length };
}

/** A walker's place on a path after one step, facing the way it moved. */
export function walkAlong(
  walker: {
    readonly pos: Vec2;
    readonly facing: number;
    readonly path: readonly Vec2[];
    readonly pathIdx: number;
  },
  dist: number,
): { pos: Vec2; facing: number; pathIdx: number; done: boolean } {
  const step = followPath(walker.pos, walker.path, walker.pathIdx, dist);
  const moved = step.pos !== walker.pos;
  return {
    pos: step.pos,
    facing: moved ? headingOf(step.pos.x - walker.pos.x, step.pos.z - walker.pos.z) : walker.facing,
    pathIdx: step.idx,
    done: step.done,
  };
}

// The nav grid never changes, so routes between fixed spots are memoized by name.
const routeCache = new Map<string, readonly Vec2[]>();

/** A* route between two fixed spots, computed once per `key`. */
export function cachedRoute(key: string, from: Vec2, to: Vec2): readonly Vec2[] {
  const hit = routeCache.get(key);
  if (hit) return hit;
  const path = findPath(NAV_GRID, from, to) ?? [from, to];
  routeCache.set(key, path);
  return path;
}
