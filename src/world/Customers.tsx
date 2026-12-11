import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import { PLAYER, TIME } from '../config/game';
import type { Customer } from '../sim/state';
import { useGameStore } from '../store/gameStore';
import { damp, dampAngle } from './damp';
import { groundHeight } from './ground';
import { worldMaterials } from './materials';
import { buildWarga } from './props/people';

const FOLLOW_RATE = 12;
const TURN_RATE = 10;

function findCustomer(id: number): Customer | undefined {
  return useGameStore.getState().sim.customers.find((c) => c.id === id);
}

/** One villager, eased toward the sim's 10 Hz positions so the walk looks smooth at 60 fps. */
function CustomerFigure({ id, look }: { readonly id: number; readonly look: number }): JSX.Element {
  const group = useRef<Group>(null);
  const geometry = useMemo(() => buildWarga(look), [look]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const view = useRef<{ x: number; z: number; yaw: number; bob: number } | null>(null);

  useFrame((_, delta) => {
    const node = group.current;
    const c = findCustomer(id);
    if (!node || !c) return;
    const dt = Math.min(delta, TIME.maxFrameDelta);
    const v = (view.current ??= { x: c.pos.x, z: c.pos.z, yaw: c.facing, bob: 0 });
    const before = { x: v.x, z: v.z };
    v.x = damp(v.x, c.pos.x, FOLLOW_RATE, dt);
    v.z = damp(v.z, c.pos.z, FOLLOW_RATE, dt);
    v.yaw = dampAngle(v.yaw, c.facing, TURN_RATE, dt);
    const stepped = Math.hypot(v.x - before.x, v.z - before.z);
    v.bob += stepped * PLAYER.bobFrequency * Math.PI;
    const lift = stepped > 0.001 ? Math.abs(Math.sin(v.bob)) * PLAYER.bobHeight : 0;
    node.position.set(v.x, groundHeight(v) + lift, v.z);
    node.rotation.y = v.yaw;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={worldMaterials().flat} castShadow />
    </group>
  );
}

/** Every customer walking to, waiting at or leaving the warung. */
export function Customers(): JSX.Element {
  const roster = useGameStore((s) => s.sim.customers.map((c) => `${c.id}:${c.look}`).join(','));
  const people =
    roster === '' ? [] : roster.split(',').map((entry) => entry.split(':').map(Number));
  return (
    <>
      {people.map(([id = 0, look = 0]) => (
        <CustomerFigure key={id} id={id} look={look} />
      ))}
    </>
  );
}
