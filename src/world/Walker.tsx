import { useFrame } from '@react-three/fiber';
import { useRef, type JSX } from 'react';
import type { BufferGeometry, Group } from 'three';
import { PLAYER, TIME } from '../config/game';
import type { Vec2 } from '../sim/state';
import { damp, dampAngle } from './damp';
import { groundHeight } from './ground';
import { worldMaterials } from './materials';

const FOLLOW_RATE = 12;
const TURN_RATE = 10;

/** Where the sim has a walker right now; `lift` raises it off the ground (a cat on the counter). */
export interface Pose {
  readonly pos: Vec2;
  readonly facing: number;
  readonly lift?: number;
}

/**
 * Anyone the sim moves at 10 Hz (customers, residents, the cat), eased toward
 * the latest pose so walking looks smooth at 60 fps, with a little step bob.
 */
export function Walker({
  geometry,
  read,
}: {
  readonly geometry: BufferGeometry;
  readonly read: () => Pose | null;
}): JSX.Element {
  const group = useRef<Group>(null);
  const view = useRef<{ x: number; z: number; y: number; yaw: number; bob: number } | null>(null);

  useFrame((_, delta) => {
    const node = group.current;
    const pose = read();
    if (!node || !pose) return;
    const dt = Math.min(delta, TIME.maxFrameDelta);
    const lift = pose.lift ?? 0;
    const v = (view.current ??= {
      x: pose.pos.x,
      z: pose.pos.z,
      y: lift,
      yaw: pose.facing,
      bob: 0,
    });
    const before = { x: v.x, z: v.z };
    v.x = damp(v.x, pose.pos.x, FOLLOW_RATE, dt);
    v.z = damp(v.z, pose.pos.z, FOLLOW_RATE, dt);
    v.y = damp(v.y, lift, FOLLOW_RATE, dt);
    v.yaw = dampAngle(v.yaw, pose.facing, TURN_RATE, dt);
    const stepped = Math.hypot(v.x - before.x, v.z - before.z);
    v.bob += stepped * PLAYER.bobFrequency * Math.PI;
    const bob = stepped > 0.001 ? Math.abs(Math.sin(v.bob)) * PLAYER.bobHeight : 0;
    node.position.set(v.x, groundHeight(v) + v.y + bob, v.z);
    node.rotation.y = v.yaw;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={worldMaterials().flat} castShadow />
    </group>
  );
}
