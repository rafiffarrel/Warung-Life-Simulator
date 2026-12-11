/**
 * Lifting gas tubes for Pak RT (plan §11): a needle sweeps a bar and Pak
 * Darmo taps while it is in the green zone, five tubes, each a bit faster.
 * Pure, so it can be tested.
 */
import { MINIGAMES } from '../../config/game';
import type { Random } from './reel';

const T = MINIGAMES.timing;

export interface TimingState {
  readonly time: number;
  /** Centre of the green zone for the current tube. */
  readonly zone: number;
  /** Score of each lifted tube: 1 in the zone, 0.5 just beside it, 0 otherwise. */
  readonly results: readonly number[];
}

const newZone = (random: Random): number => T.zone / 2 + random() * (1 - T.zone);

export function createTiming(random: Random): TimingState {
  return { time: 0, zone: newZone(random), results: [] };
}

export const timingDone = (s: TimingState): boolean => s.results.length >= T.tubes;

/** Where the needle is, 0..1, bouncing back and forth faster for each tube. */
export function needleAt(s: TimingState): number {
  const speed = T.speed + T.speedUp * s.results.length;
  const phase = (s.time * speed) % 2;
  return phase <= 1 ? phase : 2 - phase;
}

export function advanceTiming(s: TimingState, dt: number): TimingState {
  return timingDone(s) ? s : { ...s, time: s.time + dt };
}

/** Grades where the needle is now and moves to the next tube. */
export function tapTiming(s: TimingState, random: Random): { state: TimingState; result: number } {
  if (timingDone(s)) return { state: s, result: 0 };
  const off = Math.abs(needleAt(s) - s.zone) - T.zone / 2;
  const result = off <= 0 ? 1 : off <= T.near ? 0.5 : 0;
  return {
    state: { time: 0, zone: newZone(random), results: [...s.results, result] },
    result,
  };
}

export const timingScore = (s: TimingState): number =>
  s.results.reduce((sum, r) => sum + r, 0) / T.tubes;
