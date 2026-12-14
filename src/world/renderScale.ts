/**
 * The pixel ratio to render at: the preset's range capped at the screen's own ratio,
 * then scaled by `factor` (0..1, from the performance monitor) from the top of that
 * range down to its floor. Rounded to a tenth so small swings don't resize the canvas.
 */
export function renderPixelRatio(
  range: readonly [number, number],
  screenRatio: number,
  factor: number,
): number {
  const top = Math.min(range[1], Math.max(1, screenRatio));
  const floor = Math.min(range[0], top);
  const f = Math.min(1, Math.max(0, factor));
  return Math.round((floor + (top - floor) * f) * 10) / 10;
}
