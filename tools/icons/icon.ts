/**
 * The app icon as a short list of flat shapes on a 64-unit square: a warung
 * with a terracotta roof and a teal awning in front of a sky and a paddy field.
 * The SVG favicon and every PNG size are drawn from this one list.
 */

export type Point = readonly [x: number, y: number];

export type Shape =
  | {
      readonly kind: 'rect';
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
      readonly r: number;
      readonly fill: string;
    }
  | {
      readonly kind: 'circle';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly fill: string;
    }
  | { readonly kind: 'poly'; readonly points: readonly Point[]; readonly fill: string };

/** Shapes in paint order, plus the rounded square everything is clipped to (none for full bleed). */
export interface IconScene {
  readonly shapes: readonly Shape[];
  readonly clipRadius: number | null;
}

export const ICON_UNITS = 64;

export const ICON_COLORS = {
  sky: '#bfe3ee',
  sun: '#f2b632',
  field: '#9cc46a',
  wall: '#f4e9d4',
  shade: '#2b2420',
  terracotta: '#c4643f',
  terracottaDark: '#9c4a2c',
  terracottaLight: '#e08a63',
  teal: '#2f8f8a',
  tealLight: '#5fb8b2',
  paddyLight: '#a3cf72',
} as const;

const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0): Shape => ({
  kind: 'rect',
  x,
  y,
  w,
  h,
  r,
  fill,
});

const AWNING_LEFT = 10;
const AWNING_RIGHT = 54;
const AWNING_TOP = 30;
const AWNING_HEM = 32;
const SCALLOPS = 4;
const SCALLOP_DROP = 3.5;
const SCALLOP_STEPS = 8;

/** The awning: a band whose lower edge hangs in rounded scallops. */
function awningPoints(): Point[] {
  const width = (AWNING_RIGHT - AWNING_LEFT) / SCALLOPS;
  const hem: Point[] = [];
  for (let s = SCALLOPS - 1; s >= 0; s -= 1) {
    for (let i = SCALLOP_STEPS; i > 0; i -= 1) {
      const u = i / SCALLOP_STEPS;
      hem.push([AWNING_LEFT + width * (s + u), AWNING_HEM + SCALLOP_DROP * Math.sin(Math.PI * u)]);
    }
  }
  return [[AWNING_LEFT, AWNING_TOP], [AWNING_RIGHT, AWNING_TOP], ...hem, [AWNING_LEFT, AWNING_HEM]];
}

/** The warung itself, in icon units. */
function warung(): Shape[] {
  return [
    { kind: 'circle', cx: 50, cy: 13, r: 6, fill: ICON_COLORS.sun },
    rect(14, 28, 36, 24, ICON_COLORS.wall),
    rect(18, 35, 28, 9, ICON_COLORS.shade),
    rect(20, 37, 6, 6, ICON_COLORS.terracottaLight, 1),
    rect(29, 37, 6, 6, ICON_COLORS.tealLight, 1),
    rect(38, 37, 6, 6, ICON_COLORS.paddyLight, 1),
    rect(12, 44, 40, 5, ICON_COLORS.terracottaDark, 1),
    {
      kind: 'poly',
      points: [
        [8, 30],
        [32, 12],
        [56, 30],
      ],
      fill: ICON_COLORS.terracotta,
    },
    { kind: 'poly', points: awningPoints(), fill: ICON_COLORS.teal },
  ];
}

const scalePoint = ([x, y]: Point, k: number): Point => [32 + (x - 32) * k, 32 + (y - 32) * k];

function scaleShape(shape: Shape, k: number): Shape {
  switch (shape.kind) {
    case 'rect': {
      const [x, y] = scalePoint([shape.x, shape.y], k);
      return { ...shape, x, y, w: shape.w * k, h: shape.h * k, r: shape.r * k };
    }
    case 'circle': {
      const [cx, cy] = scalePoint([shape.cx, shape.cy], k);
      return { ...shape, cx, cy, r: shape.r * k };
    }
    case 'poly':
      return { ...shape, points: shape.points.map((p) => scalePoint(p, k)) };
  }
}

const GROUND_Y = 48;
/** Rounded corners of the plain icon, like a phone launcher's. */
export const ICON_CORNER = 14;
/** Maskable icons keep their subject inside the middle 80 %: the warung shrinks to fit. */
export const MASKABLE_SCALE = 0.75;

export type IconVariant = 'rounded' | 'square' | 'maskable';

/**
 * `rounded`: the favicon and the plain app icon, with transparent corners.
 * `square`: full bleed for iOS, which rounds the corners itself.
 * `maskable`: full bleed with the warung inside the safe zone, for Android launchers.
 */
export function iconScene(variant: IconVariant): IconScene {
  const k = variant === 'maskable' ? MASKABLE_SCALE : 1;
  const groundY = 32 + (GROUND_Y - 32) * k;
  return {
    clipRadius: variant === 'rounded' ? ICON_CORNER : null,
    shapes: [
      rect(0, 0, ICON_UNITS, ICON_UNITS, ICON_COLORS.sky),
      rect(0, groundY, ICON_UNITS, ICON_UNITS - groundY, ICON_COLORS.field),
      ...warung().map((s) => scaleShape(s, k)),
    ],
  };
}

const num = (n: number): string => String(Math.round(n * 100) / 100);

function shapeSvg(shape: Shape): string {
  switch (shape.kind) {
    case 'rect': {
      const r = shape.r > 0 ? ` rx="${num(shape.r)}"` : '';
      return `<rect x="${num(shape.x)}" y="${num(shape.y)}" width="${num(shape.w)}" height="${num(shape.h)}"${r} fill="${shape.fill}"/>`;
    }
    case 'circle':
      return `<circle cx="${num(shape.cx)}" cy="${num(shape.cy)}" r="${num(shape.r)}" fill="${shape.fill}"/>`;
    case 'poly':
      return `<polygon points="${shape.points.map(([x, y]) => `${num(x)},${num(y)}`).join(' ')}" fill="${shape.fill}"/>`;
  }
}

/** The scene as a standalone SVG document. */
export function iconSvg(scene: IconScene): string {
  const body = scene.shapes.map((s) => `  ${shapeSvg(s)}`).join('\n');
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON_UNITS} ${ICON_UNITS}">`;
  if (scene.clipRadius === null) return `${open}\n${body}\n</svg>\n`;
  const clip = `  <clipPath id="c"><rect width="${ICON_UNITS}" height="${ICON_UNITS}" rx="${scene.clipRadius}"/></clipPath>`;
  return `${open}\n${clip}\n  <g clip-path="url(#c)">\n${body.replace(/^ {2}/gm, '    ')}\n  </g>\n</svg>\n`;
}
