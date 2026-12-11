/**
 * Seasonal decorations strung across the main road (brief §8): red-and-white
 * pennants for 17 Agustus, woven ketupat for Lebaran. Built from primitives
 * into one geometry.
 */
import type { BufferGeometry } from 'three';
import type { SeasonId } from '../../content/events';
import { STREET_LAMPS, WARUNG_AWNING_POSTS } from '../../content/village';
import type { Vec2 } from '../../sim/state';
import { Parts } from '../geo';

const STRING = 0x5a4d44;
const PENNANTS = [0xd0312d, 0xfafafa] as const;
const KETUPAT = [0x6fa84a, 0xe8c547, 0x4f7f33] as const;
/** Height of the strings at the lamps and how far each one sags in the middle. */
const HANG = 3.7;
const SAG = 0.5;
const AWNING_HANG = 2.6;
/** Metres between decorations along a string. */
const SPACING = 0.7;

export interface Strand {
  readonly from: Vec2;
  readonly to: Vec2;
  readonly height: number;
}

/** Strings zig-zagging across the road from lamp to lamp, plus one along the warung's awning. */
export function strands(): Strand[] {
  const lamps = [...STREET_LAMPS].sort((a, b) => a.x - b.x);
  const road: Strand[] = lamps.slice(1).flatMap((to, i) => {
    const from = lamps[i];
    return from ? [{ from, to, height: HANG }] : [];
  });
  const [left, right] = WARUNG_AWNING_POSTS;
  return left && right ? [...road, { from: left, to: right, height: AWNING_HANG }] : road;
}

/** Points along a strand, sagging in a gentle curve. */
export function hangPoints(strand: Strand): [number, number, number][] {
  const { from, to, height } = strand;
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const count = Math.max(1, Math.floor(length / SPACING));
  return Array.from({ length: count - 1 }, (_, i) => {
    const t = (i + 1) / count;
    const y = height - SAG * 4 * t * (1 - t);
    return [from.x + (to.x - from.x) * t, y, from.z + (to.z - from.z) * t];
  });
}

export function buildFestive(season: SeasonId): BufferGeometry {
  const parts = new Parts();
  for (const strand of strands()) {
    const { from, to, height } = strand;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const angle = Math.atan2(to.z - from.z, to.x - from.x);
    parts.box(
      [length, 0.03, 0.03],
      STRING,
      [(from.x + to.x) / 2, height - SAG / 2, (from.z + to.z) / 2],
      {
        rot: [0, -angle, 0],
      },
    );
    hangPoints(strand).forEach(([x, y, z], i) => {
      if (season === 'agustusan') {
        const color = PENNANTS[i % PENNANTS.length] ?? 0xfafafa;
        // A flattened, upside-down three-sided cone reads as a triangular pennant.
        parts.cone(0.2, 0.36, 3, color, [x, y - 0.2, z], {
          rot: [Math.PI, -angle, 0],
          scale: [1, 1, 0.2],
        });
      } else {
        const color = KETUPAT[i % KETUPAT.length] ?? 0x6fa84a;
        parts.box([0.24, 0.24, 0.24], color, [x, y - 0.25, z], { rot: [0, -angle, Math.PI / 4] });
        parts.box([0.02, 0.12, 0.02], 0xe8c547, [x, y - 0.06, z]);
      }
    });
  }
  return parts.build();
}
