import { describe, expect, it } from 'vitest';
import {
  BUILDINGS,
  FURNITURE,
  SAWAH,
  WALL_THICKNESS,
  rect,
  type BuildingDef,
} from '../../../content/village';
import { COLLIDERS, buildColliders, splitInterval, wallRects } from '../colliders';

const building = (id: BuildingDef['id']): BuildingDef => {
  const found = BUILDINGS.find((b) => b.id === id);
  if (!found) throw new Error(`missing building ${id}`);
  return found;
};

describe('splitInterval', () => {
  it('returns the whole interval when there are no holes', () => {
    expect(splitInterval(0, 10, [])).toEqual([[0, 10]]);
  });

  it('cuts holes out, in any order, and drops slivers', () => {
    expect(
      splitInterval(0, 10, [
        [6, 7],
        [2, 3],
      ]),
    ).toEqual([
      [0, 2],
      [3, 6],
      [7, 10],
    ]);
    expect(splitInterval(0, 10, [[0.005, 9.995]])).toEqual([]);
  });

  it('handles holes that overlap or poke past the ends', () => {
    expect(
      splitInterval(0, 10, [
        [-1, 2],
        [1, 4],
        [9, 12],
      ]),
    ).toEqual([[4, 9]]);
  });
});

describe('wallRects', () => {
  it('leaves a door gap in Pak Darmo’s north wall', () => {
    const walls = wallRects(building('rumahDarmo'), 'n');
    expect(walls).toEqual([
      rect(-37, 14, -33, 14 + WALL_THICKNESS),
      rect(-31.4, 14, -27, 14 + WALL_THICKNESS),
    ]);
  });

  it('gives full walls on sides without openings', () => {
    const [south] = wallRects(building('rumahDarmo'), 's');
    expect(south).toEqual(rect(-37, 22 - WALL_THICKNESS, -27, 22));
  });

  it('has no wall on the warung’s open shop front', () => {
    expect(wallRects(building('warung'), 'n')).toEqual([]);
    expect(wallRects(building('warung'), 'e')).toHaveLength(2);
  });

  it('gives solid buildings no walls (they collide as one block)', () => {
    expect(wallRects(building('masjid'), 'n')).toEqual([]);
  });
});

describe('colliders', () => {
  it('include solid buildings whole, walls of walk-in ones, furniture and paddies', () => {
    expect(COLLIDERS).toContainEqual(building('masjid').rect);
    expect(COLLIDERS).not.toContainEqual(building('warung').rect);
    for (const f of FURNITURE) expect(COLLIDERS).toContainEqual(f.rect);
    for (const field of SAWAH) expect(COLLIDERS).toContainEqual(field);
  });

  it('are rebuilt identically every time', () => {
    expect(buildColliders()).toEqual(COLLIDERS);
  });

  it('are all well-formed rectangles', () => {
    for (const r of COLLIDERS) {
      expect(r.maxX).toBeGreaterThan(r.minX);
      expect(r.maxZ).toBeGreaterThan(r.minZ);
    }
  });
});
