import type { BufferGeometry } from 'three';
import { Parts } from '../geo';

const WHITE = 0xf4efe6;
const ORANGE = 0xd9822b;
const DARK = 0x2b2420;
const PINK = 0xe59a8c;

/** Belang, a white kampung cat with orange patches, facing +z; curled up when napping. */
export function buildCat(curled = false): BufferGeometry {
  const p = new Parts();
  if (curled) {
    p.ball(0.24, 1, WHITE, [0, 0.12, 0], { scale: [1.1, 0.55, 1] })
      .ball(0.13, 1, ORANGE, [0.08, 0.2, -0.05], { scale: [1, 0.5, 1] })
      .ball(0.12, 1, WHITE, [-0.14, 0.17, 0.13])
      .cone(0.04, 0.08, 4, ORANGE, [-0.19, 0.29, 0.12])
      .cone(0.04, 0.08, 4, WHITE, [-0.09, 0.29, 0.14])
      .cylinder(0.035, 0.03, 0.42, 6, ORANGE, [0.12, 0.08, 0.18], { rot: [0, 0.9, Math.PI / 2] });
    return p.build();
  }
  p.ball(0.16, 1, WHITE, [0, 0.25, -0.02], { scale: [0.9, 0.85, 1.6] }).ball(
    0.1,
    1,
    ORANGE,
    [0.05, 0.33, -0.1],
    { scale: [1.1, 0.6, 1.4] },
  );
  for (const [x, z] of [
    [-0.07, 0.13],
    [0.07, 0.13],
    [-0.07, -0.17],
    [0.07, -0.17],
  ] as const) {
    p.cylinder(0.03, 0.03, 0.18, 6, WHITE, [x, 0.09, z]);
  }
  p.ball(0.12, 1, WHITE, [0, 0.42, 0.24])
    .ball(0.07, 1, ORANGE, [0.04, 0.48, 0.22], { scale: [1, 0.7, 1] })
    .cone(0.045, 0.09, 4, ORANGE, [-0.07, 0.55, 0.22])
    .cone(0.045, 0.09, 4, WHITE, [0.07, 0.55, 0.22])
    .box([0.03, 0.035, 0.02], DARK, [-0.045, 0.44, 0.35])
    .box([0.03, 0.035, 0.02], DARK, [0.045, 0.44, 0.35])
    .box([0.03, 0.02, 0.02], PINK, [0, 0.4, 0.36])
    .cylinder(0.025, 0.02, 0.34, 6, ORANGE, [0, 0.38, -0.36], { rot: [-0.7, 0, 0] });
  return p.build();
}
