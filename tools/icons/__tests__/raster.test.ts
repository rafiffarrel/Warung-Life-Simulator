import { describe, expect, it } from 'vitest';
import { ICON_COLORS, iconScene, type IconScene, type Shape } from '../icon';
import { contains, parseHex, rasterize } from '../raster';

const pixel = (rgba: Uint8Array, size: number, x: number, y: number): number[] => {
  const i = (y * size + x) * 4;
  return Array.from(rgba.subarray(i, i + 4));
};

const rgba = (hex: string): number[] => {
  const { r, g, b } = parseHex(hex);
  return [r, g, b, 255];
};

describe('rasterizer', () => {
  it('parses #rrggbb and refuses anything else', () => {
    expect(parseHex('#c4643f')).toEqual({ r: 0xc4, g: 0x64, b: 0x3f });
    expect(() => parseHex('red')).toThrow();
  });

  it('tests points against rects, rounded rects, circles and polygons', () => {
    const rounded: Shape = { kind: 'rect', x: 0, y: 0, w: 10, h: 10, r: 4, fill: '#000000' };
    expect(contains(rounded, 5, 5)).toBe(true);
    expect(contains(rounded, 0.3, 0.3)).toBe(false);
    expect(contains(rounded, 11, 5)).toBe(false);
    const circle: Shape = { kind: 'circle', cx: 0, cy: 0, r: 2, fill: '#000000' };
    expect(contains(circle, 1, 1)).toBe(true);
    expect(contains(circle, 2, 2)).toBe(false);
    const triangle: Shape = {
      kind: 'poly',
      points: [
        [0, 0],
        [10, 0],
        [0, 10],
      ],
      fill: '#000000',
    };
    expect(contains(triangle, 2, 2)).toBe(true);
    expect(contains(triangle, 8, 8)).toBe(false);
  });

  it('paints the top-most shape and smooths its edges', () => {
    const scene: IconScene = {
      clipRadius: null,
      shapes: [
        { kind: 'rect', x: 0, y: 0, w: 64, h: 64, r: 0, fill: '#000000' },
        { kind: 'rect', x: 0, y: 0, w: 32, h: 64, r: 0, fill: '#ffffff' },
        { kind: 'circle', cx: 48, cy: 32, r: 16, fill: '#ff0000' },
      ],
    };
    const out = rasterize(scene, 8);
    expect(pixel(out, 8, 1, 4)).toEqual([255, 255, 255, 255]);
    expect(pixel(out, 8, 7, 0)).toEqual([0, 0, 0, 255]);
    expect(pixel(out, 8, 6, 4)).toEqual([255, 0, 0, 255]);
    const edge = rasterize({ ...scene, shapes: scene.shapes.slice(0, 2) }, 3);
    expect(pixel(edge, 3, 1, 1)[0]).toBeGreaterThan(0);
    expect(pixel(edge, 3, 1, 1)[0]).toBeLessThan(255);
  });

  it('leaves the rounded icon corners transparent and fills the square one', () => {
    const size = 32;
    const rounded = rasterize(iconScene('rounded'), size);
    const square = rasterize(iconScene('square'), size);
    expect(pixel(rounded, size, 0, 0)[3]).toBe(0);
    expect(pixel(rounded, size, size - 1, size - 1)[3]).toBe(0);
    expect(pixel(square, size, 0, 0)).toEqual(rgba(ICON_COLORS.sky));
    expect(pixel(square, size, size - 1, size - 1)).toEqual(rgba(ICON_COLORS.field));
    expect(pixel(rounded, size, size / 2, 2)).toEqual(rgba(ICON_COLORS.sky));
  });
});
