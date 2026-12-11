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
} as const;

export const CAMERA = {
  fov: 45,
  /** Downward angle of the follow camera, in degrees. */
  pitchDeg: 50,
  /** Distance from the camera to its target, in world units. */
  distance: 38,
  near: 0.5,
  far: 400,
} as const;

export const RENDER = {
  /** Device-pixel-ratio range handed to the canvas (High quality preset). */
  dpr: [1, 1.75] as [number, number],
} as const;

export const UI = {
  /** How long a toast stays on screen, in milliseconds. */
  toastMs: 3500,
  /** Most toasts shown at once; older ones drop off. */
  maxToasts: 3,
} as const;
