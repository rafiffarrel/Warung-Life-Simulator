/**
 * The fishing reel mini-game (plan §11): a fish darts up and down a bar and
 * Pak Darmo keeps the green box on it by holding the button. Staying on the
 * fish fills the catch meter; full lands it, empty loses it. Positions are
 * 0 (bottom) to 1 (top). Pure, so it can be tested without a browser.
 */
import { MINIGAMES } from '../../config/game';

const R = MINIGAMES.reel;

export type Random = () => number;

export interface ReelState {
  /** Centre of the green box and its speed. */
  readonly box: number;
  readonly boxVel: number;
  readonly boxSize: number;
  /** Where the fish is and where it is swimming to. */
  readonly fish: number;
  readonly target: number;
  readonly fishSpeed: number;
  readonly progress: number;
  readonly outcome: 'landed' | 'lost' | null;
}

export function createReel(difficulty: number, random: Random): ReelState {
  const d = Math.min(1, Math.max(0, difficulty));
  const boxSize = R.zoneSize - R.zoneShrink * d;
  return {
    box: boxSize / 2,
    boxVel: 0,
    boxSize,
    fish: 0.5,
    target: random(),
    fishSpeed: R.fishSpeed + R.fishSpeedExtra * d,
    progress: R.progressStart,
    outcome: null,
  };
}

/** Whether the fish is inside the green box. */
export const onFish = (s: ReelState): boolean => Math.abs(s.fish - s.box) <= s.boxSize / 2;

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Advances the game by `dt` seconds with the button held or not. */
export function stepReel(s: ReelState, dt: number, holding: boolean, random: Random): ReelState {
  if (s.outcome) return s;
  const half = s.boxSize / 2;
  let boxVel = s.boxVel + (holding ? R.lift : -R.gravity) * dt;
  let box = s.box + boxVel * dt;
  if (box < half || box > 1 - half) {
    box = Math.min(1 - half, Math.max(half, box));
    boxVel = 0;
  }
  const gap = s.target - s.fish;
  const move = Math.sign(gap) * Math.min(Math.abs(gap), s.fishSpeed * dt);
  const fish = clamp01(s.fish + move);
  const arrived = Math.abs(s.target - fish) < 0.01;
  const target = arrived ? random() : s.target;
  const next = { ...s, box, boxVel, fish, target };
  const progress = clamp01(s.progress + (onFish(next) ? R.gain : -R.drain) * dt);
  const outcome = progress >= 1 ? 'landed' : progress <= 0 ? 'lost' : null;
  return { ...next, progress, outcome };
}
