import { useEffect, useMemo, type JSX } from 'react';
import { FURNITURE } from '../content/village';
import { useGameStore } from '../store/gameStore';
import { buildCat } from './props/cat';
import { Walker, type Pose } from './Walker';

const COUNTER_TOP = FURNITURE.find((f) => f.kind === 'counter')?.height ?? 1;

function catPose(): Pose {
  const { cat } = useGameStore.getState().sim;
  return { pos: cat.pos, facing: cat.facing, lift: cat.mode === 'nap' ? COUNTER_TOP : 0 };
}

/** Belang: wanders between her spots, curls up on the warung counter for her naps. */
export function Cat(): JSX.Element {
  const napping = useGameStore((s) => s.sim.cat.mode === 'nap');
  const geometry = useMemo(() => buildCat(napping), [napping]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <Walker geometry={geometry} read={catPose} />;
}
