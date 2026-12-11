import { useEffect, useState } from 'react';
import { JUICE } from '../../config/game';
import { prefersReducedMotion } from '../../store/settingsStore';
import { countUpValue } from './countUp';

interface Roll {
  readonly from: number;
  readonly to: number;
  /** Bumps on every change, to restart CSS animations keyed on it. */
  readonly id: number;
}

export interface CountUp {
  readonly shown: number;
  /** Which way the latest change went, while the roll is still running. */
  readonly rolling: 'up' | 'down' | null;
  readonly id: number;
}

/** A number that rolls to each new value instead of jumping (at once under reduced motion). */
export function useCountUp(value: number, durationMs: number = JUICE.countUpMs): CountUp {
  const [still] = useState(prefersReducedMotion);
  const [roll, setRoll] = useState<Roll>({ from: value, to: value, id: 0 });
  const [progress, setProgress] = useState(1);
  if (value !== roll.to) {
    // A change mid-roll starts the next roll from what is on screen now.
    setRoll({ from: countUpValue(roll.from, roll.to, progress), to: value, id: roll.id + 1 });
    setProgress(still ? 1 : 0);
  }
  useEffect(() => {
    if (roll.id === 0 || still) return undefined;
    let frame = 0;
    let start: number | null = null;
    const step = (now: number): void => {
      start ??= now;
      const p = Math.min(1, (now - start) / durationMs);
      setProgress(p);
      if (p < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [roll.id, still, durationMs]);
  const running = progress < 1 && roll.to !== roll.from;
  return {
    shown: countUpValue(roll.from, roll.to, progress),
    rolling: running ? (roll.to > roll.from ? 'up' : 'down') : null,
    id: roll.id,
  };
}
