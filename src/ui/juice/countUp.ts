/** The money counter's roll from one amount to the next. */
import { JUICE } from '../../config/game';

/** Fast start, gentle landing. */
export const easeOutCubic = (p: number): number => 1 - (1 - p) ** 3;

/** The amount shown `progress` (0–1) of the way from `from` to `to`: whole steps, exact at the end. */
export function countUpValue(from: number, to: number, progress: number): number {
  if (progress >= 1) return to;
  if (progress <= 0) return from;
  const raw = from + (to - from) * easeOutCubic(progress);
  return Math.round(raw / JUICE.countUpStep) * JUICE.countUpStep;
}
