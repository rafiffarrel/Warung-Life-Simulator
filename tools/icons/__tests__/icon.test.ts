import { describe, expect, it } from 'vitest';
import favicon from '../../../public/favicon.svg?raw';
import { ICON_UNITS, MASKABLE_SCALE, iconScene, iconSvg, type Shape } from '../icon';

/** Every outline point of a shape, in icon units. */
function outline(shape: Shape): [number, number][] {
  switch (shape.kind) {
    case 'rect':
      return [
        [shape.x, shape.y],
        [shape.x + shape.w, shape.y],
        [shape.x, shape.y + shape.h],
        [shape.x + shape.w, shape.y + shape.h],
      ];
    case 'circle':
      return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * 2 * Math.PI;
        return [shape.cx + shape.r * Math.cos(a), shape.cy + shape.r * Math.sin(a)];
      });
    case 'poly':
      return shape.points.map(([x, y]) => [x, y]);
  }
}

describe('app icon', () => {
  it('the committed favicon is the rounded icon drawn from the shape list', () => {
    expect(favicon).toBe(iconSvg(iconScene('rounded')));
  });

  it('clips only the rounded variant', () => {
    expect(iconScene('rounded').clipRadius).toBeGreaterThan(0);
    expect(iconScene('square').clipRadius).toBeNull();
    expect(iconScene('maskable').clipRadius).toBeNull();
    expect(iconSvg(iconScene('square'))).not.toContain('clipPath');
  });

  it('starts every variant with a full-bleed sky so no corner is left empty', () => {
    for (const variant of ['rounded', 'square', 'maskable'] as const) {
      expect(iconScene(variant).shapes[0]).toMatchObject({
        kind: 'rect',
        x: 0,
        y: 0,
        w: ICON_UNITS,
        h: ICON_UNITS,
      });
    }
  });

  it('keeps the whole warung inside the maskable safe zone (the middle 80 %)', () => {
    const safe = ICON_UNITS * 0.4;
    const [, , ...warung] = iconScene('maskable').shapes;
    expect(warung.length).toBeGreaterThan(5);
    for (const shape of warung) {
      for (const [x, y] of outline(shape)) {
        expect(Math.hypot(x - 32, y - 32)).toBeLessThanOrEqual(safe);
      }
    }
  });

  it('shrinks the maskable warung by the documented scale', () => {
    const plain = iconScene('square').shapes.at(-1);
    const masked = iconScene('maskable').shapes.at(-1);
    if (plain?.kind !== 'poly' || masked?.kind !== 'poly') throw new Error('awning missing');
    const width = (points: readonly (readonly [number, number])[]): number =>
      Math.max(...points.map(([x]) => x)) - Math.min(...points.map(([x]) => x));
    expect(width(masked.points)).toBeCloseTo(width(plain.points) * MASKABLE_SCALE);
  });
});
