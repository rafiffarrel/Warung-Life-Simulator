/**
 * Where the render loop stands between simulation ticks, written by `GameLoop` each frame:
 * `ticks` counts the ticks run so far, `alpha` (0..1) is how far it is toward the next one.
 */
export const simClock: { ticks: number; alpha: number } = { ticks: 0, alpha: 0 };
