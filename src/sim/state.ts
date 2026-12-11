import { WEATHER } from '../config/game';
import { dayStartTime } from './time';

/** Integer game-seconds since Day 1 00:00. */
export type GameSec = number;
/** 1-based gameplay day; a day runs from waking up until sleeping. */
export type DayIndex = number;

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

export interface GameState {
  readonly v: 1;
  readonly seed: number;
  /** mulberry32 internal state. */
  readonly rng: number;
  readonly clock: ClockState;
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
    world: { weather: { current: WEATHER.firstDay, plan: firstDayPlan } },
  };
}
