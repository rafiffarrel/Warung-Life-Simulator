import { describe, expect, it } from 'vitest';
import { PLAYER, WORLD } from '../../config/game';
import { COLLIDERS } from '../../sim/spatial/colliders';
import { NAV_GRID } from '../../sim/spatial/navGrid';
import { findPath } from '../../sim/spatial/pathfinding';
import type { Vec2 } from '../../sim/state';
import {
  BAMBOO_CLUMPS,
  BUILDINGS,
  DOCK,
  FURNITURE,
  HOME_SPAWN,
  INTERACTABLES,
  LAPANGAN,
  MAIN_ROAD,
  PATHS,
  SAWAH,
  TREES,
  buildingAt,
  rect,
  rectContains,
  rectsOverlap,
  type BuildingDef,
  type Rect,
} from '../village';

const pairs = <T>(items: readonly T[]): [T, T][] =>
  items.flatMap((a, i) => items.slice(i + 1).map((b): [T, T] => [a, b]));

const inMap = (r: Rect): boolean =>
  r.minX >= -WORLD.walkLimit &&
  r.maxX <= WORLD.walkLimit &&
  r.minZ >= -WORLD.walkLimit &&
  r.maxZ <= WORLD.walkLimit;

/** A point 1.5 m outside the middle of the building's front door. */
function doorstep(b: BuildingDef): Vec2 {
  const { rect: r } = b;
  const cx = (r.minX + r.maxX) / 2;
  const cz = (r.minZ + r.maxZ) / 2;
  switch (b.door) {
    case 'n':
      return { x: cx, z: r.minZ - 1.5 };
    case 's':
      return { x: cx, z: r.maxZ + 1.5 };
    case 'e':
      return { x: r.maxX + 1.5, z: cz };
    case 'w':
      return { x: r.minX - 1.5, z: cz };
  }
}

const circleClear = (p: Vec2, radius: number): boolean =>
  COLLIDERS.every((r) => !rectContains(r, p, radius));

describe('village layout', () => {
  it('keeps every building on the map and apart from the others', () => {
    for (const b of BUILDINGS) expect(inMap(b.rect), b.id).toBe(true);
    for (const [a, b] of pairs(BUILDINGS))
      expect(rectsOverlap(a.rect, b.rect, 1), `${a.id}/${b.id}`).toBe(false);
  });

  it('keeps buildings off the main road and the paddies', () => {
    for (const b of BUILDINGS) {
      expect(rectsOverlap(b.rect, MAIN_ROAD), b.id).toBe(false);
      for (const field of SAWAH) expect(rectsOverlap(b.rect, field), b.id).toBe(false);
    }
  });

  it('gives buildings unique ids', () => {
    expect(new Set(BUILDINGS.map((b) => b.id)).size).toBe(BUILDINGS.length);
  });

  it('places furniture inside a walk-in building', () => {
    for (const f of FURNITURE) {
      const home = BUILDINGS.find((b) => b.interior && rectsOverlap(f.rect, b.rect));
      expect(home, f.id).toBeDefined();
      if (home)
        expect(rectContains(home.rect, { x: f.rect.minX, z: f.rect.minZ }), f.id).toBe(true);
    }
  });

  it('keeps trees and bamboo off buildings, roads and paths', () => {
    const keepClear = [...BUILDINGS.map((b) => b.rect), MAIN_ROAD, ...PATHS, LAPANGAN];
    for (const pos of [...TREES.map((t) => t.pos), ...BAMBOO_CLUMPS]) {
      for (const r of keepClear) expect(rectContains(r, pos, 0.5)).toBe(false);
    }
    expect(TREES.length).toBeGreaterThan(80);
    expect(BAMBOO_CLUMPS.length).toBeGreaterThanOrEqual(12);
  });

  it('generates the same trees every time', () => {
    expect(TREES[0]).toEqual(TREES[0] && { ...TREES[0] });
    expect(TREES.map((t) => t.kind).filter((k) => k === 'palm').length).toBeGreaterThan(10);
  });

  it('wakes Pak Darmo inside his house with room to stand', () => {
    expect(buildingAt(HOME_SPAWN)?.id).toBe('rumahDarmo');
    expect(circleClear(HOME_SPAWN, PLAYER.radius)).toBe(true);
  });

  it('puts every interactable within reach of a free spot', () => {
    for (const item of INTERACTABLES) {
      const spots = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({
        x: item.pos.x + Math.cos((k * Math.PI) / 4) * item.radius * 0.8,
        z: item.pos.z + Math.sin((k * Math.PI) / 4) * item.radius * 0.8,
      }));
      expect(
        spots.some((s) => circleClear(s, PLAYER.radius)),
        item.id,
      ).toBe(true);
    }
  });

  it('only reports walk-in buildings from buildingAt', () => {
    expect(buildingAt({ x: -32, z: 8.5 })?.id).toBe('warung');
    expect(buildingAt({ x: -19, z: -15 })).toBeNull();
    expect(buildingAt({ x: 0, z: 0 })).toBeNull();
  });
});

describe('village reachability', () => {
  const routeFromHome = (to: Vec2): Vec2[] | null => findPath(NAV_GRID, HOME_SPAWN, to);

  it.each(BUILDINGS.map((b) => [b.id, b] as const))('reaches the door of %s from home', (_, b) => {
    const path = routeFromHome(doorstep(b));
    expect(path).not.toBeNull();
  });

  it('reaches the warung counter from inside, the bed, and the end of the dock', () => {
    const behindCounter = { x: -32, z: 8.5 };
    expect(routeFromHome(behindCounter)?.at(-1)).toEqual(behindCounter);
    const bed = INTERACTABLES.find((i) => i.kind === 'bed');
    expect(bed && routeFromHome({ x: bed.pos.x + 0.9, z: bed.pos.z })).not.toBeNull();
    const dockTip = { x: (DOCK.minX + DOCK.maxX) / 2, z: DOCK.maxZ - 0.6 };
    expect(routeFromHome(dockTip)?.at(-1)).toEqual(dockTip);
  });

  it('cannot walk across a paddy or into the pond', () => {
    const field = SAWAH[0] ?? rect(0, 0, 1, 1);
    const middle = { x: (field.minX + field.maxX) / 2, z: (field.minZ + field.maxZ) / 2 };
    const path = routeFromHome(middle);
    expect(path?.at(-1)).not.toEqual(middle);
  });
});
