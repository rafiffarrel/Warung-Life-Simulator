/**
 * Every tunable number in the game lives here. Systems read from these
 * objects instead of hard-coding values, so balancing never touches logic.
 */
import type { Weather } from '../sim/state';

export const GAME = {
  title: 'Warung Kampung',
} as const;

export const TIME = {
  /** Real seconds per simulation tick (10 Hz). */
  simDt: 0.1,
  /** Real seconds per in-game minute (the brief's TIME_SCALE). */
  realSecPerGameMin: 0.5,
  /** Longest frame the loop catches up on, in real seconds (avoids a spiral of death). */
  maxFrameDelta: 0.25,
  /** Hour Pak Darmo wakes up. */
  dayStartHour: 5,
  /** Earliest hour he may go to bed. */
  sleepFromHour: 19,
  /** Hours after the day's midnight when he dozes off if still awake (25 = 01:00). */
  dozeOffHour: 25,
} as const;

export const CALENDAR = {
  daysPerWeek: 7,
  daysPerMonth: 28,
  monthsPerYear: 12,
  daysPerSemester: 28,
  /** Month of day 1; 0 = Januari, 7 = Agustus. */
  startMonth: 7,
  /** Weekday of day 1; 0 = Senin. */
  startWeekday: 0,
} as const;

export interface WeatherConfig {
  /** Hours at which each weather segment of the day begins; the first must be the wake-up hour. */
  readonly segmentStartHours: readonly number[];
  /** Chance that a segment keeps the previous segment's weather. */
  readonly persistence: number;
  /** Months (0 = Januari) that use the rainy-season odds. */
  readonly rainyMonths: readonly number[];
  /** Relative weights for a freshly rolled segment. */
  readonly odds: {
    readonly dry: Readonly<Record<Weather, number>>;
    readonly rainy: Readonly<Record<Weather, number>>;
  };
  /** Weather for the whole first day, so the tutorial starts sunny. */
  readonly firstDay: Weather;
}

export const WEATHER: WeatherConfig = {
  segmentStartHours: [5, 11, 15, 19],
  persistence: 0.5,
  rainyMonths: [10, 11, 0, 1, 2],
  odds: {
    dry: { cerah: 55, berawan: 30, hujan: 12, hujanDeras: 3 },
    rainy: { cerah: 25, berawan: 30, hujan: 30, hujanDeras: 15 },
  },
  firstDay: 'cerah',
};

export const WORLD = {
  /** Side length of the square village map, in world units (1 unit = 1 m). */
  size: 120,
  /** Furthest the player may walk from the centre along either axis. */
  walkLimit: 58,
} as const;

export const PLAYER = {
  /** Walking speed in metres per real second. */
  speed: 4.5,
  /** Collision radius in metres. */
  radius: 0.35,
  /** Longest single movement sub-step, in metres, so fast frames can't tunnel through walls. */
  maxStep: 0.2,
  /** How often the render layer reports the player's position to the sim, in real seconds. */
  reportInterval: 0.1,
  /** Walking bob height in metres and steps per metre walked. */
  bobHeight: 0.06,
  bobFrequency: 1.6,
} as const;

export const NAV = {
  /** Nav grid cell size in metres; small enough that a 1.6 m doorway stays open. */
  cellSize: 0.5,
  /** Walkers' radius: cells closer than this to an obstacle are blocked. */
  clearance: 0.3,
} as const;

export const CAMERA = {
  fov: 45,
  /** Downward angle of the follow camera, in degrees. */
  pitchDeg: 50,
  /** Distance from the camera to the player on a landscape screen, in metres. */
  distance: 24,
  /** Portrait screens see less sideways; the distance grows by up to this factor. */
  maxPortraitBoost: 1.7,
  /** Aspect ratio (width / height) below which the portrait boost starts. */
  portraitAspect: 0.9,
  minZoom: 0.55,
  maxZoom: 1.5,
  /** Distance factor while the player is inside a building. */
  indoorFactor: 0.6,
  /** Exponential smoothing rates (higher = snappier). */
  followRate: 6,
  zoomRate: 5,
  /** Height above the ground the camera looks at, in metres. */
  targetHeight: 1,
  near: 0.5,
  far: 320,
} as const;

export const RENDER = {
  /** Device-pixel-ratio range handed to the canvas (High quality preset). */
  dpr: [1, 1.75] as [number, number],
  shadowMapSize: 1024,
  /** Half-size of the sun's shadow frustum around the player, in metres. */
  shadowRange: 28,
} as const;

export const INPUT = {
  /** Radius of the on-screen joystick base, in CSS pixels. */
  joystickRadius: 56,
  /** Joystick deflection (0..1) ignored as noise. */
  joystickDeadzone: 0.12,
} as const;

/** One point of the day/night colour cycle; colours are sRGB hex. */
export interface SkyKeyframe {
  /** Minute of the day, 0..1440. */
  readonly minute: number;
  readonly sky: number;
  readonly hemiSky: number;
  readonly hemiGround: number;
  readonly hemiIntensity: number;
  readonly sunColor: number;
  readonly sunIntensity: number;
}

const NIGHT: Omit<SkyKeyframe, 'minute'> = {
  sky: 0x16203a,
  hemiSky: 0x3e4c7c,
  hemiGround: 0x1d2416,
  hemiIntensity: 0.6,
  sunColor: 0x8fa3d9,
  sunIntensity: 0.4,
};
const MIDDAY: Omit<SkyKeyframe, 'minute'> = {
  sky: 0xbfe3ee,
  hemiSky: 0xcde9f2,
  hemiGround: 0x7d8f52,
  hemiIntensity: 1.05,
  sunColor: 0xfff1d6,
  sunIntensity: 1.7,
};

export const LIGHTING = {
  /** Keyframes must start at minute 0 and end at minute 1440. */
  keyframes: [
    { minute: 0, ...NIGHT },
    {
      minute: 300,
      sky: 0x4a5788,
      hemiSky: 0x7d8cc0,
      hemiGround: 0x3a3f2e,
      hemiIntensity: 0.95,
      sunColor: 0xb9a6d6,
      sunIntensity: 0.55,
    },
    {
      minute: 360,
      sky: 0xf2b08a,
      hemiSky: 0xf6c8a8,
      hemiGround: 0x5a5a38,
      hemiIntensity: 0.85,
      sunColor: 0xffc58f,
      sunIntensity: 1.0,
    },
    { minute: 480, ...MIDDAY },
    { minute: 960, ...MIDDAY },
    {
      minute: 1050,
      sky: 0xf6c48f,
      hemiSky: 0xf5d2a6,
      hemiGround: 0x6f6a40,
      hemiIntensity: 0.95,
      sunColor: 0xffb070,
      sunIntensity: 1.4,
    },
    {
      minute: 1110,
      sky: 0x8a6f9e,
      hemiSky: 0x9a86b0,
      hemiGround: 0x3c3a2a,
      hemiIntensity: 0.72,
      sunColor: 0xd0845e,
      sunIntensity: 0.6,
    },
    { minute: 1170, ...NIGHT, sky: 0x1f2a4a },
    { minute: 1440, ...NIGHT },
  ] as readonly SkyKeyframe[],
  /** Sun is above the horizon between these minutes. */
  sunrise: 330,
  sunset: 1110,
  /** Lamps fade on over [lampsOn, lampsOn + lampFade] and off over [lampsOff - lampFade, lampsOff]. */
  lampsOn: 1080,
  lampsOff: 360,
  lampFade: 10,
  /** Grey that overcast weather pulls the sky towards. */
  overcast: 0x8a929a,
  /** How quickly the scene eases into new weather (higher = faster). */
  weatherRate: 0.6,
  lampIntensity: 1.6,
  warungBulbIntensity: 6,
} as const;

/** How each weather tints the scene. */
export interface WeatherLook {
  /** Multiplier on all light intensities. */
  readonly light: number;
  /** 0..1 blend of sky colours toward overcast grey. */
  readonly gray: number;
  readonly fogNear: number;
  readonly fogFar: number;
}

export const WEATHER_LOOK: Readonly<Record<Weather, WeatherLook>> = {
  cerah: { light: 1, gray: 0, fogNear: 70, fogFar: 180 },
  berawan: { light: 0.85, gray: 0.3, fogNear: 55, fogFar: 155 },
  hujan: { light: 0.68, gray: 0.55, fogNear: 35, fogFar: 115 },
  hujanDeras: { light: 0.52, gray: 0.7, fogNear: 22, fogFar: 85 },
};

export const UI = {
  /** How long a toast stays on screen, in milliseconds. */
  toastMs: 3500,
  /** Most toasts shown at once; older ones drop off. */
  maxToasts: 3,
} as const;
