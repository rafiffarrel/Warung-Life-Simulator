import type { BufferGeometry } from 'three';
import { Parts } from '../geo';

const SKINS = [0xe0a878, 0xc98b5e, 0x9a6440] as const;
const TOPS = [0xd9822b, 0x3c7fb8, 0xd9312b, 0x7a9a4a, 0xf2d6a2, 0x8a5aa6, 0xf6c445, 0x2b5f5c];
const BOTTOMS = [0x2b2420, 0x3f4a5a, 0x7a3b3b, 0x5a4232, 0x2f6f5e];
const HAIR = 0x1f1a17;
const DARK = 0x1f1a17;

export type WargaKind = 'bapak' | 'ibu' | 'anak' | 'pemuda';
const KINDS: readonly WargaKind[] = ['bapak', 'ibu', 'anak', 'pemuda'];

export interface WargaLook {
  readonly kind: WargaKind;
  readonly skin: number;
  readonly top: number;
  readonly bottom: number;
  /** Second colour for the kerudung, cap or sarung stripe. */
  readonly accent: number;
}

const pick = <T>(list: readonly T[], n: number, fallback: T): T =>
  list[n % list.length] ?? fallback;

/** Decodes a customer's look seed into a figure; the same seed always gives the same person. */
export function wargaLook(seed: number): WargaLook {
  const s = Math.abs(Math.floor(seed));
  return {
    kind: pick(KINDS, s, 'bapak'),
    skin: pick(SKINS, s >> 3, SKINS[1]),
    top: pick(TOPS, s >> 5, 0xd9822b),
    bottom: pick(BOTTOMS, s >> 9, 0x2b2420),
    accent: pick(TOPS, (s >> 12) + 3, 0x3c7fb8),
  };
}

function face(p: Parts, skin: number, y: number, r: number): Parts {
  return p
    .cylinder(r * 0.33, r * 0.37, 0.1, 6, skin, [0, y - r - 0.02, 0])
    .ball(r, 1, skin, [0, y, 0])
    .box([0.05, 0.06, 0.03], DARK, [-r * 0.33, y + 0.03, r * 0.92])
    .box([0.05, 0.06, 0.03], DARK, [r * 0.33, y + 0.03, r * 0.92]);
}

function arms(
  p: Parts,
  color: number,
  skin: number,
  y: number,
  spread: number,
  len: number,
): Parts {
  return p
    .cylinder(0.07, 0.08, len, 6, color, [-spread, y, 0], { rot: [0, 0, 0.12] })
    .cylinder(0.07, 0.08, len, 6, color, [spread, y, 0], { rot: [0, 0, -0.12] })
    .ball(0.075, 0, skin, [-spread - 0.03, y - len / 2 - 0.04, 0])
    .ball(0.075, 0, skin, [spread + 0.03, y - len / 2 - 0.04, 0]);
}

/** A villager customer as a chunky toy figure facing +z (south), one merged geometry. */
export function buildWarga(seed: number): BufferGeometry {
  const look = wargaLook(seed);
  const p = new Parts();
  switch (look.kind) {
    case 'bapak':
      p.box([0.15, 0.06, 0.24], DARK, [-0.11, 0.03, 0.03])
        .box([0.15, 0.06, 0.24], DARK, [0.11, 0.03, 0.03])
        .cylinder(0.12, 0.12, 0.6, 6, look.bottom, [-0.11, 0.36, 0])
        .cylinder(0.12, 0.12, 0.6, 6, look.bottom, [0.11, 0.36, 0])
        .cylinder(0.28, 0.27, 0.58, 8, look.top, [0, 0.93, 0])
        .ball(0.29, 1, look.top, [0, 1.18, 0], { scale: [1, 0.45, 0.9] });
      arms(p, look.top, look.skin, 0.96, 0.34, 0.46);
      face(p, look.skin, 1.48, 0.25);
      p.cylinder(0.19, 0.21, 0.14, 10, DARK, [0, 1.68, -0.01]);
      break;
    case 'ibu':
      p.box([0.14, 0.05, 0.22], DARK, [-0.1, 0.03, 0.03])
        .box([0.14, 0.05, 0.22], DARK, [0.1, 0.03, 0.03])
        .cylinder(0.24, 0.32, 0.72, 8, look.bottom, [0, 0.4, 0])
        .cylinder(0.26, 0.25, 0.5, 8, look.top, [0, 0.98, 0]);
      arms(p, look.top, look.skin, 0.98, 0.31, 0.44);
      p.ball(0.27, 1, look.accent, [0, 1.47, -0.04], { scale: [1, 1.05, 1] })
        .cone(0.34, 0.3, 10, look.accent, [0, 1.2, -0.02])
        .ball(0.2, 1, look.skin, [0, 1.43, 0.07], { scale: [0.85, 0.95, 0.8] })
        .box([0.05, 0.06, 0.03], DARK, [-0.08, 1.46, 0.22])
        .box([0.05, 0.06, 0.03], DARK, [0.08, 1.46, 0.22]);
      break;
    case 'anak':
      p.box([0.12, 0.05, 0.18], look.accent, [-0.08, 0.03, 0.02])
        .box([0.12, 0.05, 0.18], look.accent, [0.08, 0.03, 0.02])
        .cylinder(0.07, 0.07, 0.3, 6, look.skin, [-0.08, 0.2, 0])
        .cylinder(0.07, 0.07, 0.3, 6, look.skin, [0.08, 0.2, 0])
        .cylinder(0.19, 0.2, 0.18, 8, look.bottom, [0, 0.42, 0])
        .cylinder(0.2, 0.2, 0.36, 8, look.top, [0, 0.68, 0]);
      arms(p, look.top, look.skin, 0.68, 0.24, 0.3);
      face(p, look.skin, 1.04, 0.22);
      p.ball(0.23, 1, HAIR, [0, 1.1, -0.04], { scale: [1, 0.75, 0.95] });
      break;
    case 'pemuda':
      p.box([0.15, 0.07, 0.26], 0xf4efe2, [-0.11, 0.035, 0.03])
        .box([0.15, 0.07, 0.26], 0xf4efe2, [0.11, 0.035, 0.03])
        .cylinder(0.11, 0.12, 0.66, 6, look.bottom, [-0.11, 0.4, 0])
        .cylinder(0.11, 0.12, 0.66, 6, look.bottom, [0.11, 0.4, 0])
        .cylinder(0.25, 0.25, 0.56, 8, look.top, [0, 0.98, 0]);
      arms(p, look.top, look.skin, 1.0, 0.31, 0.46);
      face(p, look.skin, 1.52, 0.24);
      p.ball(0.25, 1, look.accent, [0, 1.6, -0.02], { scale: [1, 0.55, 1] }).box(
        [0.3, 0.03, 0.2],
        look.accent,
        [0, 1.6, 0.22],
      );
      break;
  }
  return p.build();
}
