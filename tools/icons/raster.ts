/** A small supersampling rasterizer for the icon's flat shapes. */
import { ICON_UNITS, type IconScene, type Point, type Shape } from './icon';

interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** `#rrggbb` to its channels. */
export function parseHex(hex: string): Rgb {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const n = Number.parseInt(match[1], 16);
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}

function inRoundedRect(
  px: number,
  py: number,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): boolean {
  if (px < x || py < y || px > x + w || py > y + h) return false;
  if (r <= 0) return true;
  const dx = Math.max(x + r - px, 0, px - (x + w - r));
  const dy = Math.max(y + r - py, 0, py - (y + h - r));
  return dx * dx + dy * dy <= r * r;
}

/** Even-odd rule. */
function inPolygon(px: number, py: number, points: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i] ?? [0, 0];
    const [xj, yj] = points[j] ?? [0, 0];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether a point (in icon units) is inside a shape. */
export function contains(shape: Shape, px: number, py: number): boolean {
  switch (shape.kind) {
    case 'rect':
      return inRoundedRect(px, py, shape.x, shape.y, shape.w, shape.h, shape.r);
    case 'circle': {
      const dx = px - shape.cx;
      const dy = py - shape.cy;
      return dx * dx + dy * dy <= shape.r * shape.r;
    }
    case 'poly':
      return inPolygon(px, py, shape.points);
  }
}

interface Box {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

function bounds(shape: Shape): Box {
  switch (shape.kind) {
    case 'rect':
      return { x0: shape.x, y0: shape.y, x1: shape.x + shape.w, y1: shape.y + shape.h };
    case 'circle':
      return {
        x0: shape.cx - shape.r,
        y0: shape.cy - shape.r,
        x1: shape.cx + shape.r,
        y1: shape.cy + shape.r,
      };
    case 'poly': {
      const xs = shape.points.map(([x]) => x);
      const ys = shape.points.map(([, y]) => y);
      return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    }
  }
}

interface Layer {
  readonly shape: Shape;
  readonly box: Box;
  readonly color: Rgb;
}

/**
 * Paints the scene into a `size`×`size` RGBA buffer (straight alpha). Each
 * pixel averages `samples`×`samples` points, so edges come out smooth.
 */
export function rasterize(scene: IconScene, size: number, samples = 4): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const top: Layer[] = [...scene.shapes]
    .reverse()
    .map((shape) => ({ shape, box: bounds(shape), color: parseHex(shape.fill) }));
  const unit = ICON_UNITS / size;
  const step = unit / samples;
  const total = samples * samples;
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let hits = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        const py = row * unit + (sy + 0.5) * step;
        for (let sx = 0; sx < samples; sx += 1) {
          const px = col * unit + (sx + 0.5) * step;
          if (
            scene.clipRadius !== null &&
            !inRoundedRect(px, py, 0, 0, ICON_UNITS, ICON_UNITS, scene.clipRadius)
          ) {
            continue;
          }
          const layer = top.find(
            ({ shape, box }) =>
              px >= box.x0 &&
              px <= box.x1 &&
              py >= box.y0 &&
              py <= box.y1 &&
              contains(shape, px, py),
          );
          if (!layer) continue;
          const { color } = layer;
          r += color.r;
          g += color.g;
          b += color.b;
          hits += 1;
        }
      }
      const i = (row * size + col) * 4;
      if (hits > 0) {
        out[i] = Math.round(r / hits);
        out[i + 1] = Math.round(g / hits);
        out[i + 2] = Math.round(b / hits);
      }
      out[i + 3] = Math.round((hits / total) * 255);
    }
  }
  return out;
}
