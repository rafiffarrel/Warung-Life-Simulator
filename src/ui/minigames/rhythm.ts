/**
 * Planting rice for Mang Ujang (plan §11): seedlings come on a steady beat
 * and Pak Darmo taps as each ring closes. Pure, so it can be tested.
 */
import { MINIGAMES } from '../../config/game';

const R = MINIGAMES.rhythm;

export type Grade = 'perfect' | 'good' | 'miss';

export interface RhythmState {
  readonly time: number;
  /** Seconds at which each seedling is due. */
  readonly beats: readonly number[];
  readonly grades: readonly (Grade | null)[];
}

export function createRhythm(): RhythmState {
  const beats = Array.from({ length: R.beats }, (_, i) => R.lead + i * R.interval);
  return { time: 0, beats, grades: beats.map(() => null) };
}

/** The first seedling not yet planted or missed. */
export const nextBeat = (s: RhythmState): number => s.grades.findIndex((g) => g === null);

export const rhythmDone = (s: RhythmState): boolean => nextBeat(s) === -1;

const withGrade = (s: RhythmState, index: number, grade: Grade): RhythmState => ({
  ...s,
  grades: s.grades.map((g, i) => (i === index ? grade : g)),
});

/** Moves time on; a seedling whose window has passed untouched is missed. */
export function advanceRhythm(s: RhythmState, dt: number): RhythmState {
  let next: RhythmState = { ...s, time: s.time + dt };
  for (let i = nextBeat(next); i !== -1; i = nextBeat(next)) {
    const due = next.beats[i] ?? 0;
    if (next.time <= due + R.good) break;
    next = withGrade(next, i, 'miss');
  }
  return next;
}

/** A tap: grades the next seedling if it is close enough; a tap far too early does nothing. */
export function tapRhythm(s: RhythmState): { state: RhythmState; grade: Grade | null } {
  const i = nextBeat(s);
  if (i === -1) return { state: s, grade: null };
  const off = Math.abs(s.time - (s.beats[i] ?? 0));
  if (off > R.interval / 2) return { state: s, grade: null };
  const grade: Grade = off <= R.perfect ? 'perfect' : off <= R.good ? 'good' : 'miss';
  return { state: withGrade(s, i, grade), grade };
}

/** 0..1: perfect taps count fully, good ones partly. */
export function rhythmScore(s: RhythmState): number {
  const points = s.grades.reduce(
    (sum, g) => sum + (g === 'perfect' ? 1 : g === 'good' ? R.goodScore : 0),
    0,
  );
  return points / s.beats.length;
}
