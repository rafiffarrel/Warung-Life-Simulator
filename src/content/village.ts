/**
 * The village layout. Rendering, collision and (later) NPC pathfinding are all
 * derived from this data, so the art and the walkable space can't disagree.
 *
 * Coordinates are metres on the ground plane: +x is east, +z is south
 * (towards the camera), so north is "up" on screen.
 */
import { createRng } from '../sim/rng';
import type { Vec2 } from '../sim/state';
import type { SideJobId } from './sideJobs';

export interface Rect {
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
}

export type Side = 'n' | 's' | 'e' | 'w';

export type BuildingId =
  | 'rumahDarmo'
  | 'warung'
  | 'warungNasi'
  | 'rumahRohman'
  | 'masjid'
  | 'sd'
  | 'pesantren'
  | `rumah${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`;

export type BuildingKind = 'house' | 'warung' | 'warungNasi' | 'masjid' | 'school' | 'pesantren';

export interface BuildingPalette {
  readonly wall: number;
  readonly roof: number;
  readonly trim: number;
}

/** A gap in an interior wall, given as world coordinates along that wall. */
export interface WallOpening {
  readonly side: Side;
  readonly from: number;
  readonly to: number;
}

export interface BuildingDef {
  readonly id: BuildingId;
  readonly kind: BuildingKind;
  readonly rect: Rect;
  readonly wallHeight: number;
  /** Side the front door faces. */
  readonly door: Side;
  readonly palette: BuildingPalette;
  /** Present for buildings the player can walk into; absent means a solid block. */
  readonly interior?: {
    readonly openSides: readonly Side[];
    readonly openings: readonly WallOpening[];
  };
}

export type FurnitureKind = 'counter' | 'shelfRack' | 'bed' | 'table' | 'broom';

export interface FurnitureDef {
  readonly id: string;
  readonly kind: FurnitureKind;
  readonly rect: Rect;
  readonly height: number;
}

export type TreeKind = 'round' | 'palm';

export interface TreeDef {
  readonly kind: TreeKind;
  readonly pos: Vec2;
  readonly scale: number;
  readonly rotation: number;
}

export interface Ellipse {
  readonly center: Vec2;
  readonly radiusX: number;
  readonly radiusZ: number;
}

/** Where small change can be swapped for savings once a day (D-31). */
export type ExchangePlace = 'masjid' | 'tetangga';

interface InteractableBase {
  readonly id: string;
  readonly pos: Vec2;
  /** Distance within which the context button offers this interaction, in metres. */
  readonly radius: number;
}

/** Where Pak Darmo can join a village gathering. */
export type GatherPlace = 'masjid' | 'lapangan';

export type InteractableDef =
  | (InteractableBase & {
      readonly kind:
        | 'bed'
        | 'counter'
        | 'boxes'
        | 'meal'
        | 'rest'
        | 'broom'
        | 'jar'
        | 'landlord'
        | 'fishing'
        | 'sellFish';
    })
  | (InteractableBase & { readonly kind: 'exchange'; readonly place: ExchangePlace })
  | (InteractableBase & { readonly kind: 'gathering'; readonly place: GatherPlace })
  | (InteractableBase & { readonly kind: 'sideJob'; readonly jobId: SideJobId });

export type InteractableKind = InteractableDef['kind'];

export const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({
  minX,
  minZ,
  maxX,
  maxZ,
});

export function rectContains(r: Rect, p: Vec2, margin = 0): boolean {
  return (
    p.x >= r.minX - margin &&
    p.x <= r.maxX + margin &&
    p.z >= r.minZ - margin &&
    p.z <= r.maxZ + margin
  );
}

export function rectsOverlap(a: Rect, b: Rect, margin = 0): boolean {
  return (
    a.minX < b.maxX + margin &&
    a.maxX > b.minX - margin &&
    a.minZ < b.maxZ + margin &&
    a.maxZ > b.minZ - margin
  );
}

/** Wall thickness of enterable buildings, in metres. */
export const WALL_THICKNESS = 0.25;

const CREAM_TERRACOTTA: BuildingPalette = { wall: 0xf4e9d4, roof: 0xc4643f, trim: 0x2f8f8a };
const MINT_TERRACOTTA: BuildingPalette = { wall: 0xcfe6d2, roof: 0xb85c3a, trim: 0x7a5236 };
const BUTTER_BROWN: BuildingPalette = { wall: 0xf3dfa2, roof: 0x8f5a3c, trim: 0x2f8f8a };
const SKY_TERRACOTTA: BuildingPalette = { wall: 0xcde3ec, roof: 0xc4643f, trim: 0x9c4a2c };
const PEACH_TILE: BuildingPalette = { wall: 0xf2c9a8, roof: 0x9c4a2c, trim: 0x2b5f5c };

const house = (
  id: BuildingId,
  r: Rect,
  door: Side,
  palette: BuildingPalette,
  wallHeight = 2.8,
): BuildingDef => ({ id, kind: 'house', rect: r, wallHeight, door, palette });

export const BUILDINGS: readonly BuildingDef[] = [
  {
    id: 'warung',
    kind: 'warung',
    rect: rect(-36, 5, -28, 11),
    wallHeight: 2.6,
    door: 'e',
    palette: { wall: 0xe8d2a6, roof: 0x2f8f8a, trim: 0x7a5236 },
    interior: { openSides: ['n'], openings: [{ side: 'e', from: 8, to: 9.6 }] },
  },
  {
    id: 'rumahDarmo',
    kind: 'house',
    rect: rect(-37, 14, -27, 22),
    wallHeight: 2.8,
    door: 'n',
    palette: CREAM_TERRACOTTA,
    interior: { openSides: [], openings: [{ side: 'n', from: -33, to: -31.4 }] },
  },
  {
    id: 'warungNasi',
    kind: 'warungNasi',
    rect: rect(-18, 5, -8, 13),
    wallHeight: 2.8,
    door: 'n',
    palette: { wall: 0xf6e7c8, roof: 0xb85c3a, trim: 0xd9822b },
  },
  house('rumah5', rect(-54, 8, -46, 16), 'n', MINT_TERRACOTTA),
  house('rumah6', rect(14, 8, 22, 16), 'n', BUTTER_BROWN),
  house('rumahRohman', rect(28, 8, 40, 18), 'n', PEACH_TILE, 3.2),
  house('rumah7', rect(46, 8, 54, 16), 'n', SKY_TERRACOTTA),
  house('rumah8', rect(-54, 26, -46, 34), 'n', BUTTER_BROWN),
  house('rumah9', rect(-20, 24, -12, 32), 'n', SKY_TERRACOTTA),
  house('rumah10', rect(40, 26, 48, 34), 'n', MINT_TERRACOTTA),
  house('rumah1', rect(-54, -20, -46, -12), 's', SKY_TERRACOTTA),
  house('rumah2', rect(-42, -20, -34, -12), 's', CREAM_TERRACOTTA),
  {
    id: 'masjid',
    kind: 'masjid',
    rect: rect(-26, -22, -12, -8),
    wallHeight: 3.4,
    door: 's',
    palette: { wall: 0xfbf7ee, roof: 0x2f6f5e, trim: 0x2f8f8a },
  },
  {
    id: 'sd',
    kind: 'school',
    rect: rect(16, -22, 32, -10),
    wallHeight: 3,
    door: 's',
    palette: { wall: 0xf4e9d4, roof: 0xb03a2e, trim: 0x2f8f8a },
  },
  house('rumah3', rect(36, -20, 44, -12), 's', PEACH_TILE),
  house('rumah4', rect(48, -20, 56, -12), 's', MINT_TERRACOTTA),
  {
    id: 'pesantren',
    kind: 'pesantren',
    rect: rect(-6, -52, 10, -38),
    wallHeight: 3.4,
    door: 's',
    palette: { wall: 0xf1f0e4, roof: 0x3f7a4a, trim: 0x2f6f5e },
  },
];

export const FURNITURE: readonly FurnitureDef[] = [
  { id: 'warungCounter', kind: 'counter', rect: rect(-35.75, 5.25, -28.25, 6.05), height: 1 },
  { id: 'warungShelf', kind: 'shelfRack', rect: rect(-35.6, 10.05, -30, 10.72), height: 2 },
  { id: 'darmoBed', kind: 'bed', rect: rect(-36.7, 19.5, -34.6, 21.7), height: 0.55 },
  { id: 'darmoTable', kind: 'table', rect: rect(-29.6, 16, -28, 17.4), height: 0.75 },
  { id: 'warungBroom', kind: 'broom', rect: rect(-28.7, 10.3, -28.4, 10.6), height: 1.3 },
];

/** Asphalt main road (east–west). */
export const MAIN_ROAD = rect(-60, -3, 60, 3);

/** Dirt lanes and footpaths. */
export const PATHS: readonly Rect[] = [
  rect(-60, -27, 60, -24),
  rect(-10, -24, -7, -3),
  rect(-2, 3, 2, 38),
  rect(-29, 36, -2, 38),
  rect(-33, 11, -25.5, 14),
  rect(-28, 7.6, -25.5, 11),
];

/** Wooden fishing dock reaching into the pond. */
const DOCK_END = 42.4;
export const DOCK = rect(-29, 38, -27, DOCK_END);

/** Flooded rice paddies; the 2 m gaps between them are walkable dikes (pematang). */
export const SAWAH: readonly Rect[] = [
  rect(-58, -58, -36, -44),
  rect(-34, -58, -12, -44),
  rect(-58, -42, -36, -30),
  rect(-34, -42, -12, -30),
  rect(16, -58, 36, -44),
  rect(38, -58, 56, -44),
  rect(16, -42, 36, -30),
  rect(38, -42, 56, -30),
  rect(26, 40, 40, 56),
  rect(42, 40, 56, 56),
];

export const POND: Ellipse = { center: { x: -28, z: 47 }, radiusX: 11, radiusZ: 6.5 };

/** Rectangles approximating the pond's water for collision (the dock tip stays reachable). */
export const POND_BLOCKERS: readonly Rect[] = [
  rect(-38, 43, -18, 51),
  rect(-35, 41.2, -29, 52.8),
  rect(-27, 41.2, -21, 52.8),
  rect(-29, DOCK_END, -27, 52.8),
  rect(-39, 44.5, -17, 49.5),
];

export const LAPANGAN = rect(-5, -22, 13, -7);

/** Goal posts at both ends of the lapangan. */
export const GOAL_POSTS: readonly Vec2[] = [
  { x: -4.4, z: -16.5 },
  { x: -4.4, z: -12.5 },
  { x: 12.4, z: -16.5 },
  { x: 12.4, z: -12.5 },
];

/** Open-sided night-watch pavilion with a raised bale platform. */
export const POS_RONDA = rect(4, 5, 9, 9.4);

/** Bamboo bale-bale (daybed) between the warung and Pak Darmo's house. */
export const BALE_BALE = rect(-37.6, 11.9, -35.6, 12.9);

export const STREET_LAMPS: readonly Vec2[] = [
  { x: -48, z: 3.8 },
  { x: -22, z: 3.8 },
  { x: 3.4, z: 3.8 },
  { x: 26, z: 3.8 },
  { x: 50, z: 3.8 },
  { x: -40, z: -3.8 },
  { x: -14, z: -3.8 },
  { x: 18, z: -3.8 },
  { x: 44, z: -3.8 },
];

/** Poles holding up the warung's front awning. */
export const WARUNG_AWNING_POSTS: readonly Vec2[] = [
  { x: -35.8, z: 3.7 },
  { x: -28.2, z: 3.7 },
];

/** Flagpole in front of the school. */
export const FLAGPOLE: Vec2 = { x: 24, z: -7 };

/** The bulb hanging under the warung roof. */
export const WARUNG_BULB = { x: -32, y: 2.3, z: 7.6 } as const;

export const BAMBOO_GROVE = rect(6, 40, 22, 56);

/** Where Pak Darmo wakes up, next to his bed. */
export const HOME_SPAWN: Vec2 = { x: -33.4, z: 20.6 };
/** Facing angle on waking (radians; 0 faces south toward the camera, π faces north). */
export const HOME_FACING = Math.PI;

/** Where Pak Darmo stands while minding the warung, facing the street (north). */
export const COUNTER_SPOT: Vec2 = { x: -32, z: 6.7 };
export const COUNTER_FACING = Math.PI;

/** Places in front of the counter; index 0 is the customer being served. The last two open
 * with the bale-bale bench (SHOP.queueSlots + its queueSlots effect). */
export const QUEUE_SPOTS: readonly Vec2[] = [
  { x: -32, z: 4.5 },
  { x: -33.4, z: 4.4 },
  { x: -34.7, z: 4.3 },
  { x: -33.9, z: 3.1 },
  { x: -30.6, z: 4.4 },
  { x: -29.5, z: 4.3 },
];

/** Where delivered boxes are stacked, just east of the warung front. */
export const BOX_SPOT: Vec2 = { x: -26.6, z: 5.4 };

/** The courier rides in along the main road, stops at the warung and rides on west. */
export const COURIER_ROUTE = {
  from: { x: 66, z: 1.6 },
  stop: { x: -26.6, z: 1.6 },
  to: { x: -66, z: 1.6 },
} as const satisfies Record<string, Vec2>;

/** A point 1.5 m outside the middle of the building's front door. */
export function doorstep(b: BuildingDef): Vec2 {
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

const SHOPPER_HOMES: readonly BuildingKind[] = ['house', 'masjid', 'school', 'pesantren'];

/** Where generic customers come from and go back to: doorsteps and both ends of the main road. */
export const CUSTOMER_ORIGINS: readonly Vec2[] = [
  ...BUILDINGS.filter((b) => b.id !== 'rumahDarmo' && SHOPPER_HOMES.includes(b.kind)).map(doorstep),
  { x: -57, z: -1.5 },
  { x: 57, z: -1.5 },
];

/** The celengan for Raka's UKT, on the table at home. */
export const JAR_SPOT: Vec2 = { x: -28.8, z: 16.7 };

/** Haji Rohman's front door, where rent is paid and the kiosk is bought. */
export const LANDLORD_SPOT: Vec2 = { x: 34, z: 7.2 };

/** The end of the dock, where Pak Darmo fishes. */
export const FISHING_SPOT: Vec2 = { x: -28, z: 41.6 };

/** Teh Imas buys fish at the warung nasi's side window. */
export const FISH_BUYER_SPOT: Vec2 = { x: -14.5, z: 3.8 };

/** Named spots that residents' daily schedules refer to (plan §7). */
export const LOCATIONS = {
  masjid: { x: -19, z: -5.6 },
  sd: { x: 21.5, z: -8.4 },
  pesantren: { x: 2, z: -36 },
  sawahBarat: { x: -35, z: -43 },
  sawahTimur: { x: 37, z: -43 },
  lapangan: { x: 4, z: -14.5 },
  posRonda: { x: 10.2, z: 7.2 },
  warungNasi: { x: -16.5, z: 3.7 },
  pangkalan: { x: 56, z: 4.8 },
  kolam: { x: -23, z: 37 },
  rumahRohman: { x: 34, z: 6.4 },
} as const satisfies Readonly<Record<string, Vec2>>;

export type LocationId = keyof typeof LOCATIONS;

export const INTERACTABLES: readonly InteractableDef[] = [
  { id: 'darmoBed', kind: 'bed', pos: { x: -34.1, z: 20.6 }, radius: 1.5 },
  { id: 'warungCounter', kind: 'counter', pos: { x: -32, z: 6.9 }, radius: 2 },
  { id: 'deliveryBoxes', kind: 'boxes', pos: BOX_SPOT, radius: 1.8 },
  { id: 'warungBroom', kind: 'broom', pos: { x: -29.2, z: 9.6 }, radius: 1.3 },
  { id: 'tukarMasjid', kind: 'exchange', place: 'masjid', pos: { x: -19, z: -6.6 }, radius: 2 },
  {
    id: 'tukarWarungNasi',
    kind: 'exchange',
    place: 'tetangga',
    pos: { x: -6.6, z: 9 },
    radius: 1.8,
  },
  { id: 'makanWarungNasi', kind: 'meal', pos: { x: -11.5, z: 3.8 }, radius: 1.8 },
  { id: 'baleRonda', kind: 'rest', pos: { x: 6.5, z: 4.3 }, radius: 1.6 },
  { id: 'baleRumah', kind: 'rest', pos: { x: -36.6, z: 13.6 }, radius: 1.6 },
  { id: 'celengan', kind: 'jar', pos: JAR_SPOT, radius: 1.5 },
  { id: 'rumahRohman', kind: 'landlord', pos: LANDLORD_SPOT, radius: 2 },
  { id: 'pancingKolam', kind: 'fishing', pos: FISHING_SPOT, radius: 1.8 },
  { id: 'jualIkan', kind: 'sellFish', pos: FISH_BUYER_SPOT, radius: 1.6 },
  // Gatherings and side jobs sit within the sim's 3 m join radius of their spot.
  {
    id: 'acaraMasjid',
    kind: 'gathering',
    place: 'masjid',
    pos: { x: -17.5, z: -5.6 },
    radius: 1.4,
  },
  {
    id: 'acaraLapangan',
    kind: 'gathering',
    place: 'lapangan',
    pos: LOCATIONS.lapangan,
    radius: 2.6,
  },
  { id: 'kerjaSawah', kind: 'sideJob', jobId: 'sawah', pos: LOCATIONS.sawahBarat, radius: 2.6 },
  { id: 'kerjaGas', kind: 'sideJob', jobId: 'gas', pos: LOCATIONS.pangkalan, radius: 2.6 },
  { id: 'kerjaLes', kind: 'sideJob', jobId: 'les', pos: LOCATIONS.posRonda, radius: 2.6 },
];

/** Spots Belang the cat wanders between; the first is beside the counter, where she naps. */
export const CAT_SPOTS: readonly Vec2[] = [
  { x: -29, z: 6.9 },
  { x: -27, z: 4.3 },
  { x: -34.6, z: 12.6 },
  { x: 9.6, z: 10.2 },
  { x: -26, z: 37.2 },
  { x: -13, z: 14.2 },
];

/** Where Belang curls up on the warung counter top. */
export const CAT_NAP: Vec2 = { x: -29, z: 5.65 };

export function buildingById(id: BuildingId): BuildingDef | null {
  return BUILDINGS.find((b) => b.id === id) ?? null;
}

const TREE_SEED = 0x7a11e;

/** Areas trees must keep clear of. */
function treeKeepOut(): readonly { r: Rect; margin: number }[] {
  return [
    ...BUILDINGS.map((b) => ({ r: b.rect, margin: 1.8 })),
    { r: MAIN_ROAD, margin: 1.2 },
    ...PATHS.map((r) => ({ r, margin: 1 })),
    ...SAWAH.map((r) => ({ r, margin: 0.6 })),
    { r: rect(-40, 38, -16, 55), margin: 1 },
    { r: LAPANGAN, margin: 1.2 },
    { r: POS_RONDA, margin: 1.5 },
    { r: BAMBOO_GROVE, margin: 0.5 },
    { r: rect(-38, 3, -26, 14), margin: 0.5 },
    ...STREET_LAMPS.map((p) => ({ r: rect(p.x, p.z, p.x, p.z), margin: 1.5 })),
  ];
}

function isClear(p: Vec2, placed: readonly TreeDef[], minGap: number): boolean {
  if (treeKeepOut().some(({ r, margin }) => rectContains(r, p, margin))) return false;
  return placed.every((t) => Math.hypot(t.pos.x - p.x, t.pos.z - p.z) >= minGap);
}

/** Scatters trees deterministically: a ring along the map edge plus groves inside. */
function scatterTrees(): readonly TreeDef[] {
  const rng = createRng(TREE_SEED);
  const trees: TreeDef[] = [];
  const add = (pos: Vec2, palmChance: number): void => {
    trees.push({
      kind: rng.chance(palmChance) ? 'palm' : 'round',
      pos,
      scale: 0.8 + rng.next() * 0.45,
      rotation: rng.next() * Math.PI * 2,
    });
  };

  const edge = 57.5;
  for (let along = -57; along <= 57; along += 3.6) {
    for (const pos of [
      { x: along + (rng.next() - 0.5), z: -edge + rng.next() },
      { x: along + (rng.next() - 0.5), z: edge - rng.next() },
      { x: -edge + rng.next(), z: along + (rng.next() - 0.5) },
      { x: edge - rng.next(), z: along + (rng.next() - 0.5) },
    ]) {
      if (isClear(pos, trees, 2.6)) add(pos, 0.25);
    }
  }

  let attempts = 0;
  let interior = 0;
  while (interior < 70 && attempts < 4000) {
    attempts += 1;
    const pos = { x: (rng.next() - 0.5) * 108, z: (rng.next() - 0.5) * 108 };
    if (isClear(pos, trees, 4.5)) {
      add(pos, 0.4);
      interior += 1;
    }
  }
  return trees;
}

export const TREES: readonly TreeDef[] = scatterTrees();

/** Bamboo clumps spread through the grove. */
function scatterBamboo(): readonly Vec2[] {
  const rng = createRng(TREE_SEED + 1);
  const clumps: Vec2[] = [];
  let attempts = 0;
  while (clumps.length < 14 && attempts < 2000) {
    attempts += 1;
    const pos = {
      x: BAMBOO_GROVE.minX + 1 + rng.next() * (BAMBOO_GROVE.maxX - BAMBOO_GROVE.minX - 2),
      z: BAMBOO_GROVE.minZ + 1 + rng.next() * (BAMBOO_GROVE.maxZ - BAMBOO_GROVE.minZ - 2),
    };
    if (clumps.every((c) => Math.hypot(c.x - pos.x, c.z - pos.z) >= 3.4)) clumps.push(pos);
  }
  return clumps;
}

export const BAMBOO_CLUMPS: readonly Vec2[] = scatterBamboo();

/** The enterable building whose interior contains `p`, if any. */
export function buildingAt(p: Vec2): BuildingDef | null {
  return (
    BUILDINGS.find((b) => b.interior !== undefined && rectContains(b.rect, p, -WALL_THICKNESS)) ??
    null
  );
}
