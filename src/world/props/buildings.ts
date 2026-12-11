import type { BuildingDef, Rect, Side } from '../../content/village';
import type { Parts, V3 } from '../geo';

export const WINDOW_GLASS = 0x2e4650;
export const DOOR_WOOD = 0x6b4329;
export const FOUNDATION = 0xa59a8a;
export const FOUNDATION_HEIGHT = 0.3;

interface Box {
  readonly cx: number;
  readonly cz: number;
  readonly w: number;
  readonly d: number;
}

export const boxOf = (r: Rect): Box => ({
  cx: (r.minX + r.maxX) / 2,
  cz: (r.minZ + r.maxZ) / 2,
  w: r.maxX - r.minX,
  d: r.maxZ - r.minZ,
});

/**
 * Places a flat panel (door, window, sign) on the outside of a wall.
 * `along` is the offset from the wall's centre; `y` the panel's centre height.
 */
export function facadePanel(
  parts: Parts,
  r: Rect,
  side: Side,
  along: number,
  y: number,
  width: number,
  height: number,
  color: number,
  depth = 0.08,
): void {
  const { cx, cz } = boxOf(r);
  const out = depth / 2 + 0.01;
  const positions: Record<Side, V3> = {
    n: [cx + along, y, r.minZ - out],
    s: [cx + along, y, r.maxZ + out],
    w: [r.minX - out, y, cz + along],
    e: [r.maxX + out, y, cz + along],
  };
  const size: V3 = side === 'n' || side === 's' ? [width, height, depth] : [depth, height, width];
  parts.box(size, color, positions[side]);
}

/** A framed window: trim-coloured frame with dark glass in front. */
export function windowOn(
  parts: Parts,
  r: Rect,
  side: Side,
  along: number,
  y: number,
  trim: number,
  width = 1,
  height = 0.9,
): void {
  facadePanel(parts, r, side, along, y, width + 0.16, height + 0.16, trim, 0.06);
  facadePanel(parts, r, side, along, y, width, height, WINDOW_GLASS, 0.1);
}

const facadeLength = (r: Rect, side: Side): number =>
  side === 'n' || side === 's' ? r.maxX - r.minX : r.maxZ - r.minZ;

const opposite: Record<Side, Side> = { n: 's', s: 'n', e: 'w', w: 'e' };
const sideways: Record<Side, readonly Side[]> = {
  n: ['e', 'w'],
  s: ['e', 'w'],
  e: ['n', 's'],
  w: ['n', 's'],
};

/** Door on the front, a window either side of it, one window on every other face. */
function doorsAndWindows(parts: Parts, def: BuildingDef, levels: readonly number[]): void {
  const { rect: r, door, palette } = def;
  const front = facadeLength(r, door);
  facadePanel(parts, r, door, 0, FOUNDATION_HEIGHT + 1, 1.1, 2, DOOR_WOOD, 0.1);
  for (const y of levels) {
    if (front >= 6) {
      windowOn(parts, r, door, -front / 4 - 0.3, y, palette.trim);
      windowOn(parts, r, door, front / 4 + 0.3, y, palette.trim);
    }
    windowOn(parts, r, opposite[door], 0, y, palette.trim);
    for (const side of sideways[door]) windowOn(parts, r, side, 0, y, palette.trim);
  }
}

/** Foundation, walls and a trim band; returns the height of the wall top. */
function walls(parts: Parts, def: BuildingDef): number {
  const { cx, cz, w, d } = boxOf(def.rect);
  const top = FOUNDATION_HEIGHT + def.wallHeight;
  parts.box([w + 0.3, FOUNDATION_HEIGHT, d + 0.3], FOUNDATION, [cx, FOUNDATION_HEIGHT / 2, cz]);
  parts.box([w, def.wallHeight, d], def.palette.wall, [
    cx,
    FOUNDATION_HEIGHT + def.wallHeight / 2,
    cz,
  ]);
  parts.box([w + 0.08, 0.2, d + 0.08], def.palette.trim, [cx, top - 0.1, cz]);
  return top;
}

function addHouse(parts: Parts, def: BuildingDef): void {
  const { cx, cz, w, d } = boxOf(def.rect);
  const top = walls(parts, def);
  doorsAndWindows(parts, def, [FOUNDATION_HEIGHT + 1.4]);
  parts.hipRoof(w + 1.2, d + 1.2, Math.min(w, d) * 0.32 + 0.6, def.palette.roof, [cx, top, cz]);
}

function addWarungNasi(parts: Parts, def: BuildingDef): void {
  addHouse(parts, def);
  const { rect: r, palette } = def;
  const stripes = 8;
  const width = (r.maxX - r.minX) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    parts.box(
      [width, 0.08, 1.6],
      i % 2 === 0 ? palette.trim : 0xfaf3e3,
      [r.minX + width * (i + 0.5), 2.55, r.minZ - 0.75],
      { rot: [0.28, 0, 0] },
    );
  }
  parts.box([4.2, 0.12, 0.5], 0x8a5a36, [(r.minX + r.maxX) / 2, 0.5, r.minZ - 0.6]);
  parts.box([2.6, 0.6, 0.12], 0xfaf3e3, [(r.minX + r.maxX) / 2, 3.35, r.minZ - 0.08]);
}

function addMasjid(parts: Parts, def: BuildingDef): void {
  const { rect: r, palette } = def;
  const porch = 3;
  const hall: Rect = { ...r, maxZ: r.maxZ - porch };
  const { cx, cz, w, d } = boxOf(hall);
  const top = FOUNDATION_HEIGHT + def.wallHeight;
  parts.box([r.maxX - r.minX + 0.3, FOUNDATION_HEIGHT, r.maxZ - r.minZ + 0.3], FOUNDATION, [
    cx,
    FOUNDATION_HEIGHT / 2,
    (r.minZ + r.maxZ) / 2,
  ]);
  parts.box([w, def.wallHeight, d], palette.wall, [cx, FOUNDATION_HEIGHT + def.wallHeight / 2, cz]);
  parts.box([w + 0.08, 0.22, d + 0.08], palette.trim, [cx, top - 0.11, cz]);
  for (const along of [-3.6, -1.2, 1.2, 3.6]) {
    windowOn(parts, hall, 'e', along * 0.8, 2, palette.trim, 0.8, 1.4);
    windowOn(parts, hall, 'w', along * 0.8, 2, palette.trim, 0.8, 1.4);
  }
  facadePanel(parts, hall, 's', 0, 1.4, 1.8, 2.3, DOOR_WOOD, 0.1);

  // Serambi (front porch) with columns and a low roof.
  const porchZ = hall.maxZ + porch / 2;
  for (const x of [r.minX + 0.4, cx - 2.2, cx + 2.2, r.maxX - 0.4]) {
    parts.cylinder(0.16, 0.16, 2.6, 8, palette.wall, [x, FOUNDATION_HEIGHT + 1.3, r.maxZ - 0.4]);
  }
  parts.hipRoof(w + 0.8, porch + 0.6, 0.9, palette.roof, [cx, FOUNDATION_HEIGHT + 2.6, porchZ]);

  // Tajug: three stacked pyramid tiers and a mustaka finial.
  parts.hipRoof(w + 1.4, d + 1.4, 2.2, palette.roof, [cx, top, cz]);
  parts.box([w * 0.42, 0.8, d * 0.42], palette.wall, [cx, top + 1.5, cz]);
  parts.hipRoof(w * 0.62, d * 0.62, 1.6, palette.roof, [cx, top + 1.9, cz]);
  parts.box([w * 0.2, 0.5, d * 0.2], palette.wall, [cx, top + 3.05, cz]);
  parts.hipRoof(w * 0.32, d * 0.32, 1.3, palette.roof, [cx, top + 3.3, cz]);
  parts.ball(0.28, 0, 0xd9b44a, [cx, top + 4.75, cz]);
  parts.cone(0.08, 0.6, 6, 0xd9b44a, [cx, top + 5.25, cz]);

  // Minaret in the north-east corner.
  const mx = r.maxX - 1.2;
  const mz = r.minZ + 1.2;
  parts.box([1.8, 0.6, 1.8], FOUNDATION, [mx, 0.3, mz]);
  parts.cylinder(0.55, 0.7, 8, 8, palette.wall, [mx, 4.6, mz]);
  parts.cylinder(0.95, 0.95, 0.25, 8, palette.trim, [mx, 8.2, mz]);
  parts.cylinder(0.5, 0.5, 1.2, 8, palette.wall, [mx, 8.9, mz]);
  parts.ball(0.62, 1, palette.roof, [mx, 9.8, mz]);
  parts.cone(0.1, 0.8, 6, 0xd9b44a, [mx, 10.6, mz]);
}

function addSchool(parts: Parts, def: BuildingDef): void {
  const { cx, cz, w, d } = boxOf(def.rect);
  const { rect: r, palette } = def;
  const top = walls(parts, def);
  facadePanel(parts, r, 's', 0, FOUNDATION_HEIGHT + 1, 1.4, 2, DOOR_WOOD, 0.1);
  for (const along of [-6, -3.6, 3.6, 6]) {
    windowOn(parts, r, 's', along, FOUNDATION_HEIGHT + 1.5, palette.trim, 1.4, 1.1);
    windowOn(parts, r, 'n', along, FOUNDATION_HEIGHT + 1.5, palette.trim, 1.4, 1.1);
  }
  windowOn(parts, r, 'e', 0, FOUNDATION_HEIGHT + 1.5, palette.trim);
  windowOn(parts, r, 'w', 0, FOUNDATION_HEIGHT + 1.5, palette.trim);
  // Corridor posts along the front.
  for (let x = r.minX + 0.6; x <= r.maxX - 0.5; x += 2.5) {
    parts.box([0.2, def.wallHeight, 0.2], palette.trim, [
      x,
      FOUNDATION_HEIGHT + def.wallHeight / 2,
      r.maxZ + 1.1,
    ]);
  }
  parts.box([w, 0.12, 1.4], 0xcfc2a8, [cx, FOUNDATION_HEIGHT + 0.06, r.maxZ + 0.7]);
  parts.hipRoof(w + 1.4, d + 3, 2.2, palette.roof, [cx, top, cz + 0.8]);
}

function addPesantren(parts: Parts, def: BuildingDef): void {
  const { cx, cz, w, d } = boxOf(def.rect);
  const { rect: r, palette } = def;
  const top = walls(parts, def);
  parts.box([w + 0.1, 0.18, d + 0.1], palette.trim, [
    cx,
    FOUNDATION_HEIGHT + def.wallHeight / 2,
    cz,
  ]);
  doorsAndWindows(parts, def, [FOUNDATION_HEIGHT + 1.1, FOUNDATION_HEIGHT + 2.6]);
  for (const along of [-5.5, 5.5]) {
    windowOn(parts, r, 's', along, FOUNDATION_HEIGHT + 1.1, palette.trim);
    windowOn(parts, r, 's', along, FOUNDATION_HEIGHT + 2.6, palette.trim);
  }
  parts.hipRoof(w + 1.2, d + 1.2, 2.6, palette.roof, [cx, top, cz]);
  parts.ball(0.9, 1, palette.trim, [cx, top + 2.4, cz]);
  parts.cone(0.08, 0.6, 6, 0xd9b44a, [cx, top + 3.5, cz]);
}

/** Adds a solid (not enterable) building to the static village mesh. */
export function addBuilding(parts: Parts, def: BuildingDef): void {
  switch (def.kind) {
    case 'house':
      addHouse(parts, def);
      return;
    case 'warungNasi':
      addWarungNasi(parts, def);
      return;
    case 'masjid':
      addMasjid(parts, def);
      return;
    case 'school':
      addSchool(parts, def);
      return;
    case 'pesantren':
      addPesantren(parts, def);
      return;
    case 'warung':
      throw new Error('The warung is enterable and is built by buildInterior()');
  }
}
