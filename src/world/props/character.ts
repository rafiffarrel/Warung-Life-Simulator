import type { BufferGeometry } from 'three';
import type { CosmeticId } from '../../content/rewards';
import { Parts } from '../geo';

const SKIN = 0xc98b5e;
const SHIRT = 0x2f8f8a;
/** Sarung colours: his everyday maroon one, or the checked one from the Hadiah calendar. */
const SARUNGS: Readonly<
  Record<'biasa' | CosmeticId, { base: number; stripe: number; check: number }>
> = {
  biasa: { base: 0x7a3b3b, stripe: 0x9c5a4a, check: 0x7a3b3b },
  sarungKotak: { base: 0x2f5f8f, stripe: 0xe8c547, check: 0x1f3f63 },
};
const PECI = 0x2b2420;
const DARK = 0x1f1a17;
const SANDAL = 0x5a4232;

/**
 * Pak Darmo as a chunky "toy" figure: sarung, teal shirt, black peci and a
 * moustache. Built facing +z (south); rotate the mesh to turn him.
 */
export function buildPakDarmo(outfit: CosmeticId | null = null): BufferGeometry {
  const sarung = SARUNGS[outfit ?? 'biasa'];
  return new Parts()
    .box([0.16, 0.06, 0.26], SANDAL, [-0.12, 0.03, 0.03])
    .box([0.16, 0.06, 0.26], SANDAL, [0.12, 0.03, 0.03])
    .cylinder(0.27, 0.31, 0.62, 8, sarung.base, [0, 0.37, 0])
    .cylinder(0.275, 0.29, 0.08, 8, sarung.stripe, [0, 0.42, 0])
    .cylinder(0.29, 0.305, 0.06, 8, sarung.check, [0, 0.22, 0])
    .cylinder(0.28, 0.3, 0.06, 8, sarung.check, [0, 0.56, 0])
    .cylinder(0.3, 0.29, 0.56, 8, SHIRT, [0, 0.95, 0])
    .ball(0.31, 1, SHIRT, [0, 1.2, 0], { scale: [1, 0.5, 0.9] })
    .cylinder(0.08, 0.09, 0.5, 6, SHIRT, [-0.36, 0.98, 0], { rot: [0, 0, 0.12] })
    .cylinder(0.08, 0.09, 0.5, 6, SHIRT, [0.36, 0.98, 0], { rot: [0, 0, -0.12] })
    .ball(0.085, 0, SKIN, [-0.39, 0.7, 0])
    .ball(0.085, 0, SKIN, [0.39, 0.7, 0])
    .cylinder(0.09, 0.1, 0.12, 6, SKIN, [0, 1.3, 0])
    .ball(0.27, 1, SKIN, [0, 1.52, 0])
    .cylinder(0.2, 0.22, 0.16, 10, PECI, [0, 1.74, -0.01])
    .box([0.06, 0.07, 0.03], DARK, [-0.09, 1.56, 0.25])
    .box([0.06, 0.07, 0.03], DARK, [0.09, 1.56, 0.25])
    .box([0.18, 0.04, 0.03], DARK, [0, 1.45, 0.26])
    .build();
}
