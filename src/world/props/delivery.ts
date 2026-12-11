import type { BufferGeometry } from 'three';
import { Parts } from '../geo';

const TYRE = 0x1f1a17;
const RIM = 0x9aa0a6;
const BODY = 0xd9822b;
const SEAT = 0x2b2420;
const JACKET = 0x2f6f5e;
const HELMET = 0xf4efe2;
const SKIN = 0xb87c52;
const JEANS = 0x3f4a5a;
const CARDBOARD = 0xc8955a;
const TAPE = 0xe9d6a8;

/** Courier on a small motorbike with a box on the rack, facing +z (south). */
export function buildCourier(): BufferGeometry {
  const wheel = (z: number, p: Parts): Parts =>
    p
      .cylinder(0.3, 0.3, 0.12, 12, TYRE, [0, 0.3, z], { rot: [0, 0, Math.PI / 2] })
      .cylinder(0.16, 0.16, 0.14, 8, RIM, [0, 0.3, z], { rot: [0, 0, Math.PI / 2] });
  const p = new Parts();
  wheel(0.62, p);
  wheel(-0.62, p);
  return p
    .box([0.26, 0.3, 1.0], BODY, [0, 0.55, -0.05])
    .box([0.3, 0.12, 0.62], SEAT, [0, 0.76, -0.2])
    .box([0.2, 0.55, 0.12], BODY, [0, 0.72, 0.5], { rot: [0.35, 0, 0] })
    .cylinder(0.03, 0.03, 0.7, 6, SEAT, [0, 1.02, 0.6], { rot: [0, 0, Math.PI / 2] })
    .ball(0.09, 0, 0xfff1b8, [0, 0.9, 0.7])
    .box([0.5, 0.4, 0.44], CARDBOARD, [0, 1.02, -0.68])
    .box([0.52, 0.06, 0.08], TAPE, [0, 1.22, -0.68])
    .cylinder(0.1, 0.11, 0.5, 6, JEANS, [-0.16, 0.7, 0.08], { rot: [1.2, 0, 0] })
    .cylinder(0.1, 0.11, 0.5, 6, JEANS, [0.16, 0.7, 0.08], { rot: [1.2, 0, 0] })
    .cylinder(0.25, 0.23, 0.55, 8, JACKET, [0, 1.12, -0.12], { rot: [0.15, 0, 0] })
    .cylinder(0.07, 0.07, 0.5, 6, JACKET, [-0.24, 1.12, 0.22], { rot: [1.1, 0, 0] })
    .cylinder(0.07, 0.07, 0.5, 6, JACKET, [0.24, 1.12, 0.22], { rot: [1.1, 0, 0] })
    .cylinder(0.08, 0.09, 0.1, 6, SKIN, [0, 1.44, -0.06])
    .ball(0.24, 1, HELMET, [0, 1.62, -0.06])
    .box([0.36, 0.1, 0.05], SEAT, [0, 1.6, 0.17])
    .build();
}

/** Up to six cardboard boxes stacked two wide, waiting to be unpacked. */
export function buildBoxStack(count: number): BufferGeometry {
  const p = new Parts();
  const shown = Math.max(1, Math.min(6, count));
  for (let i = 0; i < shown; i += 1) {
    const x = (i % 2) * 0.58 - 0.29;
    const y = Math.floor(i / 2) * 0.42 + 0.2;
    const turn = ((i * 37) % 11) / 60 - 0.08;
    p.box([0.54, 0.4, 0.46], CARDBOARD, [x, y, 0], { rot: [0, turn, 0] }).box(
      [0.56, 0.05, 0.1],
      TAPE,
      [x, y + 0.18, 0],
      { rot: [0, turn, 0] },
    );
  }
  return p.build();
}
