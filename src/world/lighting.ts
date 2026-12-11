import { LIGHTING, type SkyKeyframe, type WeatherLook } from '../config/game';

export type Vec3 = readonly [number, number, number];

export interface LightingSample {
  readonly sky: number;
  readonly hemiSky: number;
  readonly hemiGround: number;
  readonly hemiIntensity: number;
  readonly sunColor: number;
  readonly sunIntensity: number;
  /** Unit vector pointing from the ground toward the sun (or moon). */
  readonly sunDir: Vec3;
  /** 0..1 brightness of lamps and the warung bulb. */
  readonly lamps: number;
  readonly fogNear: number;
  readonly fogFar: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Blends two sRGB hex colours channel by channel. */
export function mixColor(a: number, b: number, t: number): number {
  const channel = (shift: number): number =>
    Math.round(lerp((a >> shift) & 0xff, (b >> shift) & 0xff, t)) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** Desaturates a colour toward a grey of the same brightness (slightly blue, like rain light). */
export function overcastOf(color: number): number {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  const blue = Math.min(255, Math.round(luma * 1.06));
  const grey = Math.round(luma);
  return (grey << 16) | (grey << 8) | blue;
}

/** Colours and intensities of the sky cycle at `minute` (0..1440). */
export function sampleSky(minute: number): Omit<SkyKeyframe, 'minute'> {
  const frames = LIGHTING.keyframes;
  const m = ((minute % 1440) + 1440) % 1440;
  let index = 0;
  while (index < frames.length - 2 && (frames[index + 1]?.minute ?? 1440) <= m) index += 1;
  const a = frames[index] ?? frames[0];
  const b = frames[index + 1] ?? a;
  if (!a || !b) throw new Error('LIGHTING.keyframes must not be empty');
  const t = b.minute === a.minute ? 0 : (m - a.minute) / (b.minute - a.minute);
  return {
    sky: mixColor(a.sky, b.sky, t),
    hemiSky: mixColor(a.hemiSky, b.hemiSky, t),
    hemiGround: mixColor(a.hemiGround, b.hemiGround, t),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
    sunColor: mixColor(a.sunColor, b.sunColor, t),
    sunIntensity: lerp(a.sunIntensity, b.sunIntensity, t),
  };
}

const MOON: Vec3 = [-0.4, 0.85, 0.35];

function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** Sun rises in the east (+x), arcs overhead and sets in the west; the moon takes over at night. */
export function sunDirection(minute: number): Vec3 {
  const { sunrise, sunset } = LIGHTING;
  const theta =
    (Math.PI * Math.min(Math.max(minute - sunrise, 0), sunset - sunrise)) / (sunset - sunrise);
  const sun: Vec3 = [Math.cos(theta), 0.15 + 0.85 * Math.sin(theta), 0.35];
  const day =
    smoothstep(sunrise, sunrise + 30, minute) * (1 - smoothstep(sunset - 30, sunset, minute));
  const moon = normalize(MOON);
  const s = normalize(sun);
  return normalize([lerp(moon[0], s[0], day), lerp(moon[1], s[1], day), lerp(moon[2], s[2], day)]);
}

/** Lamps switch on at dusk and off at dawn, with a short fade. */
export function lampLevel(minute: number): number {
  const { lampsOn, lampsOff, lampFade } = LIGHTING;
  const m = ((minute % 1440) + 1440) % 1440;
  if (m >= lampsOn) return smoothstep(lampsOn, lampsOn + lampFade, m);
  if (m <= lampsOff) return 1 - smoothstep(lampsOff - lampFade, lampsOff, m);
  return 0;
}

/** Linear blend between two weather looks (used to ease into new weather). */
export function blendLook(a: WeatherLook, b: WeatherLook, t: number): WeatherLook {
  return {
    light: lerp(a.light, b.light, t),
    gray: lerp(a.gray, b.gray, t),
    fogNear: lerp(a.fogNear, b.fogNear, t),
    fogFar: lerp(a.fogFar, b.fogFar, t),
  };
}

/**
 * Everything the scene's lights need for a minute of the day under a given
 * weather; in a power cut the lamps and the bulb stay dark.
 */
export function lightingAt(minute: number, look: WeatherLook, powered = true): LightingSample {
  const sky = sampleSky(minute);
  const grey = (c: number): number => mixColor(c, overcastOf(c), look.gray);
  return {
    sky: grey(sky.sky),
    hemiSky: grey(sky.hemiSky),
    hemiGround: sky.hemiGround,
    hemiIntensity: sky.hemiIntensity * (0.6 + 0.4 * look.light),
    sunColor: grey(sky.sunColor),
    sunIntensity: sky.sunIntensity * look.light * (1 - 0.5 * look.gray),
    sunDir: sunDirection(minute),
    lamps: powered ? lampLevel(minute) : 0,
    fogNear: look.fogNear,
    fogFar: look.fogFar,
  };
}
