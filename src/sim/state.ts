import { WEATHER } from '../config/game';
import { HOME_FACING, HOME_SPAWN } from '../content/village';
import { dayStartTime } from './time';

/** Integer game-seconds since Day 1 00:00. */
export type GameSec = number;
/** 1-based gameplay day; a day runs from waking up until sleeping. */
export type DayIndex = number;

/** A point on the ground plane, in metres (+x east, +z south). */
export interface Vec2 {
  readonly x: number;
  readonly z: number;
}

export const WEATHERS = ['cerah', 'berawan', 'hujan', 'hujanDeras'] as const;
export type Weather = (typeof WEATHERS)[number];

export interface ClockState {
  readonly t: GameSec;
  readonly day: DayIndex;
}

export interface WeatherState {
  readonly current: Weather;
  /** One entry per segment in WEATHER.segmentStartHours. */
  readonly plan: readonly Weather[];
}

export interface PlayerState {
  readonly pos: Vec2;
  /** Heading in radians; 0 faces south (toward the camera). */
  readonly facing: number;
  /** Bumped whenever the sim moves the player directly, so the render layer snaps to `pos`. */
  readonly teleportSeq: number;
}

export interface GameState {
  readonly v: 1;
  readonly seed: number;
  /** mulberry32 internal state. */
  readonly rng: number;
  readonly clock: ClockState;
  readonly player: PlayerState;
  readonly world: {
    readonly weather: WeatherState;
  };
}

export function createInitialState(seed: number): GameState {
  const firstDayPlan = WEATHER.segmentStartHours.map(() => WEATHER.firstDay);
  return {
    v: 1,
    seed: seed >>> 0,
    rng: seed >>> 0,
    clock: { t: dayStartTime(1), day: 1 },
    player: { pos: HOME_SPAWN, facing: HOME_FACING, teleportSeq: 0 },
    world: { weather: { current: WEATHER.firstDay, plan: firstDayPlan } },
  };
}
