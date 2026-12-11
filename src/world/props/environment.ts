import { BufferAttribute, Color, PlaneGeometry, type BufferGeometry } from 'three';
import { WORLD } from '../../config/game';
import {
  BALE_BALE,
  DOCK,
  FLAGPOLE,
  GOAL_POSTS,
  LAPANGAN,
  MAIN_ROAD,
  PATHS,
  POND,
  POS_RONDA,
  SAWAH,
  STREET_LAMPS,
  rect,
  type Rect,
} from '../../content/village';
import { createRng } from '../../sim/rng';
import type { Parts } from '../geo';
import { FLOOR_TOP } from '../ground';
import { boxOf } from './buildings';

const GRASS = [0x9cc46a, 0x93bd61, 0xa5cb74, 0x8db85c] as const;
const ASPHALT = 0x5f5b57;
const ROAD_LINE = 0xf1ead8;
const DIRT = 0xc09a68;
const DIKE = 0x8f9a52;
const PADDY_WATER = 0x76aaa0;
const WATER = 0x4f9db5;
const SAND = 0xd8c49a;
const WOOD = 0x8a5a36;
const THATCH = 0xa8834f;
const POLE = 0x6b6f73;
const BAMBOO = 0xc8ae6a;

/** Ground plane with a seeded patchwork of grass shades, one colour per triangle. */
export function buildGround(): BufferGeometry {
  const segments = 48;
  const plane = new PlaneGeometry(WORLD.size, WORLD.size, segments, segments).rotateX(-Math.PI / 2);
  const ground = plane.toNonIndexed();
  plane.dispose();
  ground.deleteAttribute('uv');
  const rng = createRng(0x9a55);
  const count = ground.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  const c = new Color();
  for (let tri = 0; tri < count / 3; tri += 1) {
    c.setHex(GRASS[Math.floor(rng.next() * GRASS.length)] ?? GRASS[0]);
    for (let v = 0; v < 3; v += 1) colors.set([c.r, c.g, c.b], (tri * 3 + v) * 3);
  }
  ground.setAttribute('color', new BufferAttribute(colors, 3));
  ground.computeBoundingSphere();
  return ground;
}

/** A thin slab lying on the ground over `r`. */
function slab(parts: Parts, r: Rect, y: number, thickness: number, color: number): void {
  const { cx, cz, w, d } = boxOf(r);
  parts.box([w, thickness, d], color, [cx, y + thickness / 2, cz]);
}

export function addRoads(parts: Parts): void {
  slab(parts, MAIN_ROAD, 0, 0.05, ASPHALT);
  const z = (MAIN_ROAD.minZ + MAIN_ROAD.maxZ) / 2;
  for (let x = MAIN_ROAD.minX + 2; x < MAIN_ROAD.maxX; x += 5) {
    parts.box([2.2, 0.01, 0.16], ROAD_LINE, [x, 0.055, z]);
  }
  for (const r of PATHS) slab(parts, r, 0, 0.035, DIRT);
}

/** Height of the paddy water surface; the rice tufts stand in it. */
export const PADDY_WATER_TOP = 0.07;

/**
 * Paddies sit on an olive dike (pematang) border. The dike stays at walking
 * height so Pak Darmo's feet never sink into it; the water is a hair above,
 * but it is fenced off by collision anyway.
 */
export function addSawah(parts: Parts): void {
  for (const r of SAWAH) {
    slab(parts, rect(r.minX - 1, r.minZ - 1, r.maxX + 1, r.maxZ + 1), 0, 0.055, DIKE);
    slab(parts, r, 0.02, PADDY_WATER_TOP - 0.02, PADDY_WATER);
  }
}

export function addPond(parts: Parts): void {
  const { center, radiusX, radiusZ } = POND;
  parts.cylinder(1, 1, 0.04, 28, SAND, [center.x, 0.02, center.z], {
    scale: [radiusX + 1.3, 1, radiusZ + 1.3],
  });
  parts.cylinder(1, 1, 0.06, 28, WATER, [center.x, 0.05, center.z], {
    scale: [radiusX, 1, radiusZ],
  });
  const { cx, cz, w, d } = boxOf(DOCK);
  parts.box([w, 0.1, d], WOOD, [cx, FLOOR_TOP - 0.05, cz]);
  for (const [x, z] of [
    [DOCK.minX + 0.1, DOCK.maxZ - 0.1],
    [DOCK.maxX - 0.1, DOCK.maxZ - 0.1],
    [DOCK.minX + 0.1, cz],
    [DOCK.maxX - 0.1, cz],
  ] as const) {
    parts.cylinder(0.07, 0.07, 0.5, 6, WOOD, [x, 0.1, z]);
  }
}

export function addLapangan(parts: Parts): void {
  slab(parts, LAPANGAN, 0, 0.03, 0xa9d27a);
  const { cx, cz, w, d } = boxOf(LAPANGAN);
  const line = (size: readonly [number, number], x: number, z: number): void => {
    parts.box([size[0], 0.02, size[1]], ROAD_LINE, [x, 0.04, z]);
  };
  line([w - 1, 0.12], cx, LAPANGAN.minZ + 0.5);
  line([w - 1, 0.12], cx, LAPANGAN.maxZ - 0.5);
  line([0.12, d - 1], LAPANGAN.minX + 0.5, cz);
  line([0.12, d - 1], LAPANGAN.maxX - 0.5, cz);
  line([0.12, d - 1], cx, cz);
  for (const post of GOAL_POSTS)
    parts.cylinder(0.07, 0.07, 1.8, 6, 0xfaf6ee, [post.x, 0.9, post.z]);
  for (const x of [GOAL_POSTS[0]?.x ?? LAPANGAN.minX, GOAL_POSTS[2]?.x ?? LAPANGAN.maxX]) {
    parts.box([0.1, 0.1, 4.1], 0xfaf6ee, [x, 1.8, cz]);
  }
}

export function addPosRonda(parts: Parts): void {
  const { cx, cz, w, d } = boxOf(POS_RONDA);
  for (const [x, z] of [
    [POS_RONDA.minX + 0.2, POS_RONDA.minZ + 0.2],
    [POS_RONDA.maxX - 0.2, POS_RONDA.minZ + 0.2],
    [POS_RONDA.minX + 0.2, POS_RONDA.maxZ - 0.2],
    [POS_RONDA.maxX - 0.2, POS_RONDA.maxZ - 0.2],
  ] as const) {
    parts.box([0.2, 2.4, 0.2], WOOD, [x, 1.2, z]);
  }
  parts.box([w - 1, 0.12, d - 1], 0xb98a58, [cx, 0.5, cz]);
  for (const [x, z] of [
    [POS_RONDA.minX + 0.6, POS_RONDA.minZ + 0.6],
    [POS_RONDA.maxX - 0.6, POS_RONDA.maxZ - 0.6],
  ] as const) {
    parts.box([0.12, 0.45, 0.12], WOOD, [x, 0.22, z]);
  }
  parts.hipRoof(w + 0.8, d + 0.8, 1.3, THATCH, [cx, 2.4, cz]);
  parts.cylinder(0.12, 0.12, 0.7, 6, 0x6b4329, [POS_RONDA.maxX - 0.2, 1.7, cz]);
}

/** The bamboo bale-bale beside Pak Darmo's house, where he can rest. */
export function addBaleBale(parts: Parts): void {
  const { cx, cz, w, d } = boxOf(BALE_BALE);
  for (const [x, z] of [
    [BALE_BALE.minX + 0.1, BALE_BALE.minZ + 0.1],
    [BALE_BALE.maxX - 0.1, BALE_BALE.minZ + 0.1],
    [BALE_BALE.minX + 0.1, BALE_BALE.maxZ - 0.1],
    [BALE_BALE.maxX - 0.1, BALE_BALE.maxZ - 0.1],
  ] as const) {
    parts.cylinder(0.06, 0.06, 0.42, 6, BAMBOO, [x, 0.21, z]);
  }
  for (let i = 0; i < 6; i += 1) {
    const z = BALE_BALE.minZ + ((i + 0.5) * d) / 6;
    parts.cylinder(0.075, 0.075, w, 6, i % 2 === 0 ? BAMBOO : 0xb79a5a, [cx, 0.46, z], {
      rot: [0, 0, Math.PI / 2],
    });
  }
  parts.box([w * 0.5, 0.05, d * 0.7], 0xe8dcc0, [cx - w * 0.15, 0.55, cz]);
}

/** Lamp poles with their arms; the glowing heads come from `buildLampHeads`. */
export function addLampPoles(parts: Parts): void {
  for (const lamp of STREET_LAMPS) {
    const towardRoad = lamp.z > 0 ? -1 : 1;
    parts.cylinder(0.08, 0.1, 4.2, 6, POLE, [lamp.x, 2.1, lamp.z]);
    parts.box([0.08, 0.08, 1], POLE, [lamp.x, 4.1, lamp.z + towardRoad * 0.5]);
  }
}

/** Where each lamp's light lands: under the head, which hangs over the road. */
const lampHeadOf = (lamp: {
  readonly x: number;
  readonly z: number;
}): { x: number; z: number } => ({
  x: lamp.x,
  z: lamp.z + (lamp.z > 0 ? -1 : 1) * 0.95,
});

export function addLampHeads(parts: Parts): void {
  for (const lamp of STREET_LAMPS) {
    const head = lampHeadOf(lamp);
    parts.box([0.36, 0.14, 0.24], 0xfff3c4, [head.x, 4.0, head.z]);
  }
}

/** Soft discs of light on the road under each lamp. */
export function addLampGlows(parts: Parts): void {
  for (const lamp of STREET_LAMPS) {
    const head = lampHeadOf(lamp);
    parts.cylinder(2.6, 2.6, 0.01, 20, 0xffffff, [head.x, 0.075, head.z]);
  }
}

export function addFlagpole(parts: Parts): void {
  parts.cylinder(0.05, 0.06, 6, 6, 0xd8d8d8, [FLAGPOLE.x, 3, FLAGPOLE.z]);
  parts.box([1.3, 0.4, 0.04], 0xd0312d, [FLAGPOLE.x + 0.68, 5.6, FLAGPOLE.z]);
  parts.box([1.3, 0.4, 0.04], 0xfafafa, [FLAGPOLE.x + 0.68, 5.2, FLAGPOLE.z]);
  parts.box([0.8, 0.2, 0.8], 0xa59a8a, [FLAGPOLE.x, 0.1, FLAGPOLE.z]);
}
