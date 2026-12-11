import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { TIME } from '../config/game';
import { fixedSteps } from '../store/fixedStep';
import { useGameStore } from '../store/gameStore';

/** Drives the 10 Hz simulation from the render loop with an accumulator. */
export function GameLoop(): null {
  const carried = useRef(0);
  useFrame((_, delta) => {
    const { pauseReasons, step } = useGameStore.getState();
    if (pauseReasons.length > 0) {
      carried.current = 0;
      return;
    }
    const { steps, remainder } = fixedSteps(carried.current, delta, TIME.simDt, TIME.maxFrameDelta);
    carried.current = remainder;
    for (let i = 0; i < steps; i += 1) step();
  });
  return null;
}
