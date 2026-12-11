/**
 * Static obstacles derived from the village layout. Shared by the render
 * layer's player collision and the sim's nav grid, so both agree on what is solid.
 */
import {
  BALE_BALE,
  BAMBOO_CLUMPS,
  BUILDINGS,
  FLAGPOLE,
  FURNITURE,
  GOAL_POSTS,
  POND_BLOCKERS,
  POS_RONDA,
  SAWAH,
  STREET_LAMPS,
  TREES,
  WALL_THICKNESS,
  WARUNG_AWNING_POSTS,
  rect,
  type BuildingDef,
  type Rect,
  type Side,
} from '../../content/village';
import type { Vec2 } from '../state';

const SIDES: readonly Side[] = ['n', 's', 'e', 'w'];

/** Splits [lo, hi] around the given holes, dropping slivers thinner than 1 cm. */
export function splitInterval(
  lo: number,
  hi: number,
  holes: readonly (readonly [number, number])[],
): [number, number][] {
  const sorted = [...holes].sort((a, b) => a[0] - b[0]);
  const pieces: [number, number][] = [];
  let cursor = lo;
  for (const [from, to] of sorted) {
    if (from > cursor) pieces.push([cursor, Math.min(from, hi)]);
    cursor = Math.max(cursor, to);
  }
  if (cursor < hi) pieces.push([cursor, hi]);
  return pieces.filter(([a, b]) => b - a > 0.01);
}

/** Wall segments of an enterable building, with door gaps cut out. */
export function wallRects(building: BuildingDef, side: Side): Rect[] {
  const { interior, rect: r } = building;
  if (!interior || interior.openSides.includes(side)) return [];
  const t = WALL_THICKNESS;
  const holes = interior.openings
    .filter((o) => o.side === side)
    .map((o) => [o.from, o.to] as const);
  switch (side) {
    case 'n':
      return splitInterval(r.minX, r.maxX, holes).map(([a, b]) => rect(a, r.minZ, b, r.minZ + t));
    case 's':
      return splitInterval(r.minX, r.maxX, holes).map(([a, b]) => rect(a, r.maxZ - t, b, r.maxZ));
    case 'w':
      return splitInterval(r.minZ, r.maxZ, holes).map(([a, b]) => rect(r.minX, a, r.minX + t, b));
    case 'e':
      return splitInterval(r.minZ, r.maxZ, holes).map(([a, b]) => rect(r.maxX - t, a, r.maxX, b));
  }
}

const around = (p: Vec2, half: number): Rect =>
  rect(p.x - half, p.z - half, p.x + half, p.z + half);

/** Every static obstacle in the village as an axis-aligned rectangle. */
export function buildColliders(): readonly Rect[] {
  const inset = 0.5;
  return [
    ...BUILDINGS.flatMap((b) =>
      b.interior ? SIDES.flatMap((side) => wallRects(b, side)) : [b.rect],
    ),
    ...FURNITURE.map((f) => f.rect),
    BALE_BALE,
    ...SAWAH,
    ...POND_BLOCKERS,
    rect(
      POS_RONDA.minX + inset,
      POS_RONDA.minZ + inset,
      POS_RONDA.maxX - inset,
      POS_RONDA.maxZ - inset,
    ),
    ...[
      { x: POS_RONDA.minX + 0.2, z: POS_RONDA.minZ + 0.2 },
      { x: POS_RONDA.maxX - 0.2, z: POS_RONDA.minZ + 0.2 },
      { x: POS_RONDA.minX + 0.2, z: POS_RONDA.maxZ - 0.2 },
      { x: POS_RONDA.maxX - 0.2, z: POS_RONDA.maxZ - 0.2 },
    ].map((p) => around(p, 0.15)),
    ...GOAL_POSTS.map((p) => around(p, 0.12)),
    ...STREET_LAMPS.map((p) => around(p, 0.15)),
    ...WARUNG_AWNING_POSTS.map((p) => around(p, 0.1)),
    around(FLAGPOLE, 0.12),
    ...TREES.map((t) => around(t.pos, (t.kind === 'palm' ? 0.25 : 0.35) * t.scale)),
    ...BAMBOO_CLUMPS.map((p) => around(p, 0.9)),
  ];
}

export const COLLIDERS: readonly Rect[] = buildColliders();
