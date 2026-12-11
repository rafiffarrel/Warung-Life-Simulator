import { useEffect, useRef } from 'react';

/** Longest step one frame may take, so a hidden tab doesn't jump a mini-game ahead. */
const MAX_DT = 0.1;

/**
 * Calls `onFrame` with the seconds since the last frame while `active`.
 * Mini-games run on real time with the sim paused behind them.
 */
export function useTicker(onFrame: (dt: number) => void, active: boolean): void {
  const callback = useRef(onFrame);
  callback.current = onFrame;
  useEffect(() => {
    if (!active) return undefined;
    let last: number | null = null;
    let frame = requestAnimationFrame(function loop(now: number) {
      const dt = last === null ? 0 : Math.min(MAX_DT, (now - last) / 1000);
      last = now;
      callback.current(dt);
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
}
