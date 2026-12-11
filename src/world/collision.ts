import { PLAYER, WORLD } from '../config/game';
import type { Rect } from '../content/village';
import { COLLIDERS } from '../sim/spatial/colliders';
import type { Vec2 } from '../sim/state';

/**
 * If a circle at `p` overlaps `r`, returns the nearest position that just
 * touches it; otherwise returns null.
 */
export function pushOutCircle(p: Vec2, radius: number, r: Rect): Vec2 | null {
  const cx = Math.min(Math.max(p.x, r.minX), r.maxX);
  const cz = Math.min(Math.max(p.z, r.minZ), r.maxZ);
  const dx = p.x - cx;
  const dz = p.z - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return null;
  if (distSq > 1e-12) {
    const dist = Math.sqrt(distSq);
    const push = (radius - dist) / dist;
    return { x: p.x + dx * push, z: p.z + dz * push };
  }
  const exits = [
    { d: p.x - r.minX, x: r.minX - radius, z: p.z },
    { d: r.maxX - p.x, x: r.maxX + radius, z: p.z },
    { d: p.z - r.minZ, x: p.x, z: r.minZ - radius },
    { d: r.maxZ - p.z, x: p.x, z: r.maxZ + radius },
  ];
  const best = exits.reduce((a, b) => (b.d < a.d ? b : a));
  return { x: best.x, z: best.z };
}

/** Pushes a circle out of every overlapping obstacle and keeps it inside the map. */
export function resolveCollisions(
  p: Vec2,
  radius: number = PLAYER.radius,
  colliders: readonly Rect[] = COLLIDERS,
): Vec2 {
  const limit = WORLD.walkLimit;
  let pos = p;
  for (let pass = 0; pass < 3; pass += 1) {
    let moved = false;
    for (const r of colliders) {
      const out = pushOutCircle(pos, radius, r);
      if (out) {
        pos = out;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return {
    x: Math.min(limit, Math.max(-limit, pos.x)),
    z: Math.min(limit, Math.max(-limit, pos.z)),
  };
}
