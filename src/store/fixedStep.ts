export interface FixedStepResult {
  /** Number of fixed sim steps to run this frame. */
  readonly steps: number;
  /** Leftover real time carried into the next frame, in seconds. */
  readonly remainder: number;
}

/**
 * Accumulator for a fixed-timestep loop. Frame time is clamped to
 * `maxFrame` so a long stall (tab switch, breakpoint) can't trigger a
 * burst of catch-up steps.
 */
export function fixedSteps(
  carried: number,
  frameDelta: number,
  stepSize: number,
  maxFrame: number,
): FixedStepResult {
  const total = carried + Math.min(Math.max(frameDelta, 0), maxFrame);
  const steps = Math.floor(total / stepSize + 1e-9);
  return { steps, remainder: Math.max(0, total - steps * stepSize) };
}
