import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import { TIME } from '../config/game';
import { BOX_SPOT } from '../content/village';
import { useGameStore } from '../store/gameStore';
import { damp, dampAngle } from './damp';
import { OUTDOOR_TOP } from './ground';
import { worldMaterials } from './materials';
import { buildBoxStack, buildCourier } from './props/delivery';

const FOLLOW_RATE = 14;
/** Facing west along the road (the courier rides from east to west). */
const WESTWARD = -Math.PI / 2;

/** The courier's motorbike while it is out on a delivery. */
function CourierBike(): JSX.Element {
  const group = useRef<Group>(null);
  const geometry = useMemo(() => buildCourier(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const view = useRef<{ x: number; z: number; yaw: number } | null>(null);

  useFrame((_, delta) => {
    const node = group.current;
    const courier = useGameStore.getState().sim.courier;
    if (!node || !courier) return;
    const dt = Math.min(delta, TIME.maxFrameDelta);
    const v = (view.current ??= { x: courier.pos.x, z: courier.pos.z, yaw: WESTWARD });
    v.x = damp(v.x, courier.pos.x, FOLLOW_RATE, dt);
    v.z = damp(v.z, courier.pos.z, FOLLOW_RATE, dt);
    v.yaw = dampAngle(v.yaw, WESTWARD, FOLLOW_RATE, dt);
    node.position.set(v.x, OUTDOOR_TOP, v.z);
    node.rotation.y = v.yaw;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={worldMaterials().flat} castShadow />
    </group>
  );
}

/** Delivered boxes stacked by the warung until they are unpacked. */
function BoxStack({ count }: { readonly count: number }): JSX.Element {
  const geometry = useMemo(() => buildBoxStack(count), [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      material={worldMaterials().flat}
      position={[BOX_SPOT.x, OUTDOOR_TOP, BOX_SPOT.z]}
      castShadow
      receiveShadow
    />
  );
}

export function DeliveryProps(): JSX.Element {
  const riding = useGameStore((s) => s.sim.courier !== null);
  const boxes = useGameStore((s) => s.sim.boxes.length);
  return (
    <>
      {riding && <CourierBike />}
      {boxes > 0 && <BoxStack count={boxes} />}
    </>
  );
}
