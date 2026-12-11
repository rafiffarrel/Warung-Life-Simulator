import type { BufferGeometry } from 'three';
import type { WarungLook } from '../../content/levels';
import type { UpgradeId } from '../../content/upgrades';
import { BUILDINGS, FURNITURE, JAR_SPOT, type BuildingDef } from '../../content/village';
import { Parts } from '../geo';
import { FLOOR_TOP, OUTDOOR_TOP } from '../ground';
import { LOW_WALL_HEIGHT, onRoof, warungRoofFrame } from './interiors';

/** What the dressing is built from: the level's look, renovations, and whether it is owned. */
export interface DressingSpec {
  readonly look: WarungLook;
  readonly upgrades: readonly UpgradeId[];
  /** Bought from Haji Rohman. */
  readonly owned: boolean;
}

/** Geometry dressing the warung, rebuilt when its look changes. */
export interface WarungDressing {
  /** Paint, props and furniture: always drawn. */
  readonly solid: BufferGeometry;
  /** Bulbs and tubes that glow at night (lamp material). */
  readonly lamps: BufferGeometry | null;
  /** Zinc or tile roof laid over the tarp, hidden with it while Pak Darmo is inside. */
  readonly roof: BufferGeometry | null;
  /** Fresh paint on the back wall: full height from outside, low while inside (cut-away). */
  readonly south: BufferGeometry | null;
  readonly southLow: BufferGeometry | null;
}

const WOOD = 0x8a5a36;
const WOOD_LIGHT = 0xb98a58;
const METAL = 0x8d969b;
const METAL_DARK = 0x5e676c;
const CREAM = 0xf4e9d4;
const INK = 0x2b2420;
const TERRACOTTA = 0xc4643f;
const TEAL = 0x2f8f8a;
const GOLD = 0xf2b632;
const LEAF = 0x4f7f33;

const SKIRT_HEIGHT = 0.45;
/** How far paint and skirting stand off the outer wall faces. */
const PAINT_OUT = 0.015;
const SKIRT_OUT = 0.04;

function warungDef(): BuildingDef {
  const def = BUILDINGS.find((b) => b.kind === 'warung');
  if (!def) throw new Error('village has no warung');
  return def;
}

function counterTop(): number {
  return FURNITURE.find((f) => f.kind === 'counter')?.height ?? 1;
}

/** Outer wall faces of one side as [from, to] runs along it, door gaps left out. */
function wallRuns(def: BuildingDef, side: 'w' | 'e' | 's'): (readonly [number, number])[] {
  const { minX, maxX, minZ, maxZ } = def.rect;
  const [from, to] = side === 's' ? [minX, maxX] : [minZ, maxZ];
  const holes = (def.interior?.openings ?? [])
    .filter((o) => o.side === side)
    .map((o) => [o.from, o.to] as const)
    .sort((a, b) => a[0] - b[0]);
  const runs: (readonly [number, number])[] = [];
  let at = from;
  for (const [a, b] of holes) {
    if (a > at) runs.push([at, a]);
    at = Math.max(at, b);
  }
  if (at < to) runs.push([at, to]);
  return runs;
}

/** A band of colour over the outside of one wall, `height` tall from the ground. */
function band(
  parts: Parts,
  def: BuildingDef,
  side: 'w' | 'e' | 's',
  height: number,
  color: number,
  out: number,
): void {
  const { minX, maxX, maxZ } = def.rect;
  const t = 0.02;
  for (const [a, b] of wallRuns(def, side)) {
    const mid = (a + b) / 2;
    const len = b - a;
    if (side === 's') parts.box([len + 2 * out, height, t], color, [mid, height / 2, maxZ + out]);
    else
      parts.box([t, height, len], color, [side === 'w' ? minX - out : maxX + out, height / 2, mid]);
  }
}

function addFloorTiles(parts: Parts, def: BuildingDef): void {
  const { minX, maxX, minZ, maxZ } = def.rect;
  const y = FLOOR_TOP + 0.006;
  parts.box([maxX - minX - 0.3, 0.012, maxZ - minZ - 0.3], 0xf6efe0, [
    (minX + maxX) / 2,
    y,
    (minZ + maxZ) / 2,
  ]);
  for (let x = minX + 0.75; x < maxX - 0.3; x += 0.6) {
    parts.box([0.03, 0.014, maxZ - minZ - 0.3], 0xd8c9ac, [x, y + 0.002, (minZ + maxZ) / 2]);
  }
  for (let z = minZ + 0.75; z < maxZ - 0.3; z += 0.6) {
    parts.box([maxX - minX - 0.3, 0.014, 0.03], 0xd8c9ac, [(minX + maxX) / 2, y + 0.002, z]);
  }
}

function addZincRoof(roof: Parts, def: BuildingDef): void {
  const frame = warungRoofFrame(def);
  roof.box([frame.width, 0.05, frame.span], 0xa9b1b5, onRoof(frame, frame.cx, 0.5, 0.08), {
    rot: [frame.tilt, 0, 0],
  });
  for (let x = frame.cx - frame.width / 2 + 0.2; x < frame.cx + frame.width / 2; x += 0.4) {
    roof.box([0.07, 0.05, frame.span], 0x8d969b, onRoof(frame, x, 0.5, 0.12), {
      rot: [frame.tilt, 0, 0],
    });
  }
}

function addTileRoof(roof: Parts, def: BuildingDef): void {
  const frame = warungRoofFrame(def);
  roof.box([frame.width, 0.06, frame.span], 0xb4553a, onRoof(frame, frame.cx, 0.5, 0.08), {
    rot: [frame.tilt, 0, 0],
  });
  const rows = Math.floor(frame.span / 0.32);
  for (let i = 0; i <= rows; i += 1) {
    roof.box(
      [frame.width + 0.04, 0.07, 0.09],
      i % 2 === 0 ? 0x9c4a2c : 0xc4643f,
      onRoof(frame, frame.cx, i / rows, 0.13),
      { rot: [frame.tilt, 0, 0] },
    );
  }
  roof.box([frame.width + 0.1, 0.16, 0.22], 0x9c4a2c, onRoof(frame, frame.cx, 1, 0.16));
}

/** Coloured bulbs strung along the awning's front edge. */
function addStringLights(lamps: Parts, def: BuildingDef): void {
  const frame = warungRoofFrame(def);
  const colors = [0xffd98a, 0xff9a7a, 0xa8e6a1, 0x9fd3ff] as const;
  const left = frame.cx - frame.width / 2 + 0.3;
  for (let i = 0; i < 12; i += 1) {
    const x = left + (i * (frame.width - 0.6)) / 11;
    const sag = Math.sin((i / 11) * Math.PI) * 0.12;
    lamps.ball(0.06, 0, colors[i % colors.length] ?? 0xffd98a, [
      x,
      frame.frontY - 0.12 - sag,
      frame.front + 0.08,
    ]);
  }
}

function addPlants(parts: Parts): void {
  for (const [x, z] of [
    [-36.55, 4.6],
    [-27.45, 6.9],
  ] as const) {
    parts
      .cylinder(0.2, 0.15, 0.34, 8, TERRACOTTA, [x, OUTDOOR_TOP + 0.17, z])
      .ball(0.3, 0, LEAF, [x, OUTDOOR_TOP + 0.52, z])
      .ball(0.18, 0, 0x6fa84a, [x + 0.12, OUTDOOR_TOP + 0.72, z - 0.05]);
  }
}

/** A plaque on both faces of the front board once the warung is Pak Darmo's own: a gold house emblem. */
function addOwnedPlaque(parts: Parts, def: BuildingDef): void {
  const frame = warungRoofFrame(def);
  const y = def.wallHeight - 0.1;
  const board = frame.front + 0.15;
  for (const face of [-1, 1] as const) {
    const z = board + face * 0.06;
    parts
      .box([1.5, 0.42, 0.04], GOLD, [frame.cx, y, z])
      .box([1.36, 0.3, 0.02], 0xfaf3e3, [frame.cx, y, z + face * 0.025])
      .box([0.26, 0.18, 0.02], TERRACOTTA, [frame.cx, y - 0.04, z + face * 0.04])
      .cone(0.22, 0.14, 4, TERRACOTTA, [frame.cx, y + 0.11, z + face * 0.04], {
        rot: [0, Math.PI / 4, 0],
        scale: [1, 1, 0.12],
      });
  }
}

const UPGRADE_PROPS: Readonly<Record<UpgradeId, (parts: Parts, lamps: Parts) => void>> = {
  // Second wooden rack along the west wall.
  rak_1: (parts) => {
    const [x, z0, z1, h] = [-35.55, 7.2, 9.7, 1.5];
    for (const z of [z0, (z0 + z1) / 2, z1]) {
      parts.box([0.5, h, 0.07], WOOD, [x, FLOOR_TOP + h / 2, z]);
    }
    for (const y of [0.2, 0.7, 1.2]) {
      parts.box([0.5, 0.05, z1 - z0], WOOD_LIGHT, [x, FLOOR_TOP + y, (z0 + z1) / 2]);
      for (let z = z0 + 0.25; z < z1 - 0.1; z += 0.34) {
        parts.box([0.3, 0.2, 0.22], (z * 13) % 2 > 1 ? 0xe08a63 : 0xf2d16b, [
          x,
          FLOOR_TOP + y + 0.13,
          z,
        ]);
      }
    }
  },
  // Glass display case on the counter, jajanan inside.
  etalase: (parts) => {
    const top = counterTop();
    const [cx, cz, w, d, h] = [-34.4, 5.65, 1.4, 0.6, 0.48];
    parts.box([w, 0.05, d], WOOD, [cx, top + 0.025, cz]);
    parts.box([w - 0.06, h - 0.06, d - 0.06], 0xcfe9ec, [cx, top + h / 2 + 0.02, cz]);
    parts.box([w, 0.04, d], WOOD, [cx, top + h, cz]);
    for (let i = 0; i < 4; i += 1) {
      parts.box([0.24, 0.14, 0.3], [0xf2b632, 0xe08a63, 0xa3cf72, 0xf4e9d4][i] ?? CREAM, [
        cx - 0.48 + i * 0.32,
        top + 0.14,
        cz - 0.02,
      ]);
    }
  },
  // A bright tube under the awning.
  lampu_terang: (parts, lamps) => {
    parts.box([1.9, 0.05, 0.12], METAL_DARK, [-32, 2.55, 4.6]);
    lamps.cylinder(0.05, 0.05, 1.8, 6, 0xfffbe8, [-32, 2.47, 4.6], { rot: [0, 0, Math.PI / 2] });
  },
  // Roadside sign on two posts, west of the warung.
  papan_nama: (parts) => {
    const [x0, x1, z] = [-38.5, -36.8, 3.9];
    for (const x of [x0, x1]) {
      parts.cylinder(0.06, 0.06, 2.3, 6, WOOD, [x, OUTDOOR_TOP + 1.15, z]);
    }
    const cx = (x0 + x1) / 2;
    parts.box([2.05, 0.85, 0.08], TEAL, [cx, 1.95, z]);
    parts.box([1.85, 0.68, 0.1], TERRACOTTA, [cx, 1.95, z]);
    for (const [y, w] of [
      [2.12, 1.4],
      [1.94, 1.1],
      [1.76, 0.7],
    ] as const) {
      parts.box([w, 0.09, 0.12], CREAM, [cx, y, z]);
    }
  },
  // Stand fan in the front-left corner behind the counter.
  kipas: (parts) => {
    const [x, z] = [-35.3, 6.5];
    parts
      .cylinder(0.2, 0.22, 0.05, 10, INK, [x, FLOOR_TOP + 0.03, z])
      .cylinder(0.03, 0.03, 1.2, 6, METAL, [x, FLOOR_TOP + 0.6, z])
      .cylinder(0.26, 0.26, 0.08, 12, 0x5fb8b2, [x, FLOOR_TOP + 1.3, z - 0.05], {
        rot: [Math.PI / 2, 0, 0],
      })
      .cylinder(0.07, 0.07, 0.14, 8, INK, [x, FLOOR_TOP + 1.3, z + 0.03], {
        rot: [Math.PI / 2, 0, 0],
      });
  },
  // Metal rack on the back wall, next to the main shelf.
  rak_2: (parts) => {
    const [cx, cz, w, d, h] = [-29.4, 10.45, 0.95, 0.55, 1.8];
    for (const x of [cx - w / 2 + 0.03, cx + w / 2 - 0.03]) {
      parts.box([0.05, h, d], METAL_DARK, [x, FLOOR_TOP + h / 2, cz]);
    }
    for (const y of [0.2, 0.75, 1.3, 1.75]) {
      parts.box([w, 0.04, d], METAL, [cx, FLOOR_TOP + y, cz]);
      parts.box([w * 0.7, 0.22, d * 0.6], y > 1 ? 0x9fd3ff : 0xf2d16b, [
        cx,
        FLOOR_TOP + y + 0.13,
        cz,
      ]);
    }
  },
  // Battered radio on the counter's east end.
  radio: (parts) => {
    const top = counterTop();
    const [x, z] = [-28.9, 5.65];
    parts
      .box([0.42, 0.24, 0.16], 0x9c4a2c, [x, top + 0.12, z])
      .cylinder(0.07, 0.07, 0.02, 10, INK, [x - 0.1, top + 0.12, z - 0.085], {
        rot: [Math.PI / 2, 0, 0],
      })
      .box([0.12, 0.06, 0.02], CREAM, [x + 0.11, top + 0.15, z - 0.085])
      .cylinder(0.008, 0.008, 0.5, 4, METAL, [x + 0.15, top + 0.45, z], {
        rot: [0, 0, -0.35],
      });
  },
  // QRIS standee by the till.
  qris: (parts) => {
    const top = counterTop();
    const [x, z] = [-31.2, 5.45];
    parts
      .box([0.24, 0.32, 0.03], 0xfaf6ee, [x, top + 0.17, z], { rot: [-0.25, 0, 0] })
      .box([0.16, 0.16, 0.035], INK, [x, top + 0.17, z - 0.004], { rot: [-0.25, 0, 0] })
      .box([0.24, 0.05, 0.035], 0xc4302b, [x, top + 0.3, z + 0.03], { rot: [-0.25, 0, 0] })
      .box([0.2, 0.02, 0.12], INK, [x, top + 0.01, z + 0.05]);
  },
  // Wall shelves high on the west wall.
  rak_3: (parts) => {
    const x = -35.75;
    for (const y of [1.75, 2.15]) {
      parts.box([0.36, 0.04, 2.6], WOOD_LIGHT, [x, y, 8.4]);
      for (let z = 7.3; z < 9.6; z += 0.4) {
        parts.box([0.2, 0.18, 0.2], (z * 7) % 2 > 1 ? 0xa3cf72 : 0xe08a63, [x, y + 0.11, z]);
      }
    }
  },
  // Drinks fridge in the east corner behind the counter.
  kulkas: (parts, lamps) => {
    const [cx, cz, w, d, h] = [-28.75, 6.8, 0.75, 0.62, 1.7];
    parts.box([w, h, d], 0xf6f1e6, [cx, FLOOR_TOP + h / 2, cz]);
    parts.box([w - 0.12, h * 0.6, 0.03], 0xbfe3e8, [cx, FLOOR_TOP + h * 0.58, cz - d / 2 - 0.01]);
    parts.box([w - 0.12, 0.12, 0.04], 0xc4302b, [cx, FLOOR_TOP + h - 0.12, cz - d / 2 - 0.01]);
    for (const y of [0.55, 0.85, 1.15]) {
      for (let i = 0; i < 4; i += 1) {
        parts.cylinder(0.04, 0.04, 0.2, 6, [0xc4302b, 0x2f8f8a, 0xf2b632, 0x6fa84a][i] ?? CREAM, [
          cx - 0.21 + i * 0.14,
          FLOOR_TOP + y,
          cz - d / 2 + 0.06,
        ]);
      }
    }
    lamps.box([w - 0.2, 0.03, 0.03], 0xe8fbff, [cx, FLOOR_TOP + h - 0.3, cz - d / 2 + 0.05]);
  },
  // Camera in the front-left corner, under the eave.
  cctv: (parts, lamps) => {
    parts
      .box([0.08, 0.08, 0.2], CREAM, [-35.85, 2.35, 5.2])
      .box([0.14, 0.12, 0.28], 0xf6f1e6, [-35.75, 2.25, 5.12], { rot: [0.35, 0.5, 0] });
    lamps.ball(0.025, 0, 0xff3b30, [-35.7, 2.3, 4.98]);
  },
  // Router on top of the main shelf rack.
  wifi: (parts, lamps) => {
    const [x, z] = [-30.5, 10.4];
    parts.box([0.32, 0.06, 0.2], INK, [x, 2.05, z]);
    for (const dx of [-0.12, 0.12]) {
      parts.cylinder(0.012, 0.012, 0.24, 4, INK, [x + dx, 2.2, z + 0.08]);
    }
    lamps.ball(0.02, 0, 0x7cf07c, [x + 0.08, 2.06, z - 0.105]);
  },
  // Bamboo bench out front for the queue.
  bale_bale: (parts) => {
    const [x0, x1, z0, z1] = [-38.5, -36.7, 5.2, 5.9];
    for (const [x, z] of [
      [x0 + 0.1, z0 + 0.1],
      [x1 - 0.1, z0 + 0.1],
      [x0 + 0.1, z1 - 0.1],
      [x1 - 0.1, z1 - 0.1],
    ] as const) {
      parts.cylinder(0.05, 0.05, 0.42, 6, 0xc9a35a, [x, OUTDOOR_TOP + 0.21, z]);
    }
    for (let i = 0; i < 4; i += 1) {
      parts.cylinder(
        0.07,
        0.07,
        x1 - x0,
        6,
        i % 2 === 0 ? 0xc9a35a : 0xb79a5a,
        [(x0 + x1) / 2, OUTDOOR_TOP + 0.46, z0 + ((i + 0.5) * (z1 - z0)) / 4],
        { rot: [0, 0, Math.PI / 2] },
      );
    }
  },
};

/** The warung's paint, roof, lights and every renovation bought so far. */
export function buildWarungDressing(spec: DressingSpec): WarungDressing {
  const def = warungDef();
  const { look } = spec;
  const parts = new Parts();
  const lamps = new Parts();
  const roof = new Parts();
  const repainted = look.wall !== def.palette.wall;
  const south = repainted ? new Parts() : null;
  const southLow = repainted ? new Parts() : null;
  if (south && southLow) {
    band(parts, def, 'w', def.wallHeight, look.wall, PAINT_OUT);
    band(parts, def, 'e', def.wallHeight, look.wall, PAINT_OUT);
    band(south, def, 's', def.wallHeight, look.wall, PAINT_OUT);
    band(southLow, def, 's', LOW_WALL_HEIGHT, look.wall, PAINT_OUT);
  }
  for (const side of ['w', 'e', 's'] as const) {
    band(parts, def, side, SKIRT_HEIGHT, look.trim, SKIRT_OUT);
  }
  if (look.lights) addStringLights(lamps, def);
  if (look.roof === 'zinc') addZincRoof(roof, def);
  if (look.roof === 'tile') {
    addTileRoof(roof, def);
    addPlants(parts);
  }
  if (look.tiles) addFloorTiles(parts, def);
  for (const id of spec.upgrades) UPGRADE_PROPS[id](parts, lamps);
  if (spec.owned) addOwnedPlaque(parts, def);
  return {
    solid: parts.build(),
    lamps: lamps.size > 0 ? lamps.build() : null,
    roof: roof.size > 0 ? roof.build() : null,
    south: south?.build() ?? null,
    southLow: southLow?.build() ?? null,
  };
}

/** The clay celengan on Pak Darmo's table; coins show on top once there is money inside. */
export function buildCelengan(hasMoney: boolean): BufferGeometry {
  const table = FURNITURE.find((f) => f.id === 'darmoTable');
  const top = (table?.height ?? 0.75) + 0.03;
  const { x, z } = JAR_SPOT;
  const parts = new Parts()
    .ball(0.17, 1, TERRACOTTA, [x, top + 0.16, z], { scale: [1, 0.95, 1] })
    .cylinder(0.08, 0.1, 0.08, 10, 0x9c4a2c, [x, top + 0.33, z])
    .box([0.09, 0.012, 0.02], INK, [x, top + 0.375, z])
    .cylinder(0.12, 0.14, 0.04, 10, 0x9c4a2c, [x, top + 0.02, z]);
  if (hasMoney) {
    parts
      .cylinder(0.04, 0.04, 0.012, 10, GOLD, [x + 0.22, top + 0.006, z + 0.05])
      .cylinder(0.04, 0.04, 0.012, 10, GOLD, [x + 0.24, top + 0.018, z + 0.03]);
  }
  return parts.build();
}
