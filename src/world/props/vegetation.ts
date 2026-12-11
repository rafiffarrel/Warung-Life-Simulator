import {
  Color,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { SAWAH, type Rect } from '../../content/village';
import { PADDY_WATER_TOP } from './environment';
import { createRng } from '../../sim/rng';
import type { Vec2 } from '../../sim/state';
import { Parts } from '../geo';

const TRUNK = 0x7a5236;
const PALM_TRUNK = 0x9a7a55;
const LEAF = 0x5e9e3e;
const LEAF_DARK = 0x4d8733;
const PALM_LEAF = 0x6aa84a;
const COCONUT = 0x6b5a2e;
const BAMBOO = 0x8fb04a;
const RICE = 0x7dbb4c;

/** Mango-like shade tree: chunky trunk and three overlapping leaf blobs. */
export function buildRoundTree(): BufferGeometry {
  return new Parts()
    .cylinder(0.18, 0.26, 2.2, 6, TRUNK, [0, 1.1, 0])
    .ball(1.25, 0, LEAF, [0, 2.9, 0])
    .ball(0.9, 0, LEAF_DARK, [0.75, 2.5, 0.3])
    .ball(0.85, 0, LEAF, [-0.6, 2.6, -0.4])
    .build();
}

/** Coconut palm: leaning trunk, drooping fronds and a few coconuts. */
export function buildPalm(): BufferGeometry {
  const parts = new Parts();
  let x = 0;
  for (let i = 0; i < 4; i += 1) {
    parts.cylinder(0.14 - i * 0.015, 0.17 - i * 0.015, 1.6, 6, PALM_TRUNK, [x, 0.8 + i * 1.55, 0], {
      rot: [0, 0, -0.08],
    });
    x += 0.13;
  }
  const crown: readonly [number, number, number] = [x, 6.3, 0];
  for (let i = 0; i < 7; i += 1) {
    const yaw = (i / 7) * Math.PI * 2;
    parts.cone(
      0.32,
      2.6,
      3,
      PALM_LEAF,
      [crown[0] + Math.sin(yaw) * 1.1, crown[1] - 0.35, crown[2] + Math.cos(yaw) * 1.1],
      {
        rot: [Math.PI / 2 + 0.5, yaw, 0],
        scale: [1, 1, 0.25],
      },
    );
  }
  for (let i = 0; i < 3; i += 1) {
    const yaw = (i / 3) * Math.PI * 2;
    parts.ball(0.14, 0, COCONUT, [
      crown[0] + Math.sin(yaw) * 0.22,
      crown[1] - 0.25,
      crown[2] + Math.cos(yaw) * 0.22,
    ]);
  }
  return parts.build();
}

/** A clump of tall bamboo culms topped with leaves. */
export function buildBambooClump(): BufferGeometry {
  const rng = createRng(0xba3b00);
  const parts = new Parts();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const radius = 0.35 + rng.next() * 0.35;
    const height = 5 + rng.next() * 2.5;
    const lean = 0.06 + rng.next() * 0.08;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    parts.cylinder(0.05, 0.07, height, 5, BAMBOO, [x, height / 2, z], {
      rot: [Math.sin(angle) * lean, 0, -Math.cos(angle) * lean],
    });
    parts.ball(0.55, 0, LEAF, [x * 2.2, height - 0.2, z * 2.2], { scale: [1, 0.6, 1] });
  }
  return parts.build();
}

/** A tuft of rice: three thin blades. */
export function buildRiceTuft(): BufferGeometry {
  const parts = new Parts();
  for (let i = 0; i < 3; i += 1) {
    const yaw = (i / 3) * Math.PI * 2;
    parts.cone(0.05, 0.65, 3, RICE, [Math.sin(yaw) * 0.06, 0.38, Math.cos(yaw) * 0.06], {
      rot: [Math.cos(yaw) * 0.25, 0, -Math.sin(yaw) * 0.25],
    });
  }
  return parts.build();
}

export interface Placement {
  readonly pos: Vec2;
  readonly y?: number;
  readonly scale: number;
  readonly rotation: number;
  /** Brightness multiplier for this instance's colour (1 = unchanged). */
  readonly tint?: number;
}

/** Rice tufts on a jittered grid inside every paddy. */
export function ricePlacements(fields: readonly Rect[] = SAWAH): Placement[] {
  const rng = createRng(0x51ce);
  const placements: Placement[] = [];
  const spacing = 1.15;
  for (const field of fields) {
    for (let x = field.minX + 0.6; x <= field.maxX - 0.5; x += spacing) {
      for (let z = field.minZ + 0.6; z <= field.maxZ - 0.5; z += spacing) {
        placements.push({
          pos: { x: x + (rng.next() - 0.5) * 0.3, z: z + (rng.next() - 0.5) * 0.3 },
          y: PADDY_WATER_TOP,
          scale: 0.8 + rng.next() * 0.4,
          rotation: rng.next() * Math.PI * 2,
          tint: 0.85 + rng.next() * 0.25,
        });
      }
    }
  }
  return placements;
}

/** One draw call for many copies of `geometry`, each with its own transform and tint. */
export function instanced(
  geometry: BufferGeometry,
  material: Material,
  placements: readonly Placement[],
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, placements.length);
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const color = new Color();
  placements.forEach((p, i) => {
    rotation.setFromAxisAngle(up, p.rotation);
    matrix.compose(
      new Vector3(p.pos.x, p.y ?? 0, p.pos.z),
      rotation,
      new Vector3(p.scale, p.scale, p.scale),
    );
    mesh.setMatrixAt(i, matrix);
    const tint = p.tint ?? 1;
    mesh.setColorAt(i, color.setRGB(tint, tint, tint));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}
