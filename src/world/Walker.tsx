import { useFrame } from '@react-three/fiber';
import { useRef, type JSX } from 'react';
import type { BufferGeometry, Group } from 'three';
import { PLAYER, TIME } from '../config/game';
import type { Vec2 } from '../sim/state';
import { damp, dampAngle } from './damp';
import { groundHeight } from './ground';
import { followTick, lerpTrack, type PoseTrack } from './interpolate';
import { worldMaterials } from './materials';
import { simClock } from './simClock';

const LIFT_RATE = 12;
const TURN_RATE = 10;
/** A move longer than this between two ticks is a teleport, shown at once. */
const SNAP_DISTANCE = 2;

/** Where the sim has a walker right now; `lift` raises it off the ground (a cat on the counter). */
export interface Pose {
  readonly pos: Vec2;
  readonly facing: number;
  readonly lift?: number;
}

/**
 * Anyone the sim moves at 10 Hz (customers, residents, the cat). Between ticks the
 * walker glides at an even pace from the previous position to the newest, one tick
 * behind the sim, so walking looks smooth at any frame rate; with a little step bob.
 */
export function Walker({
  geometry,
  read,
}: {
  readonly geometry: BufferGeometry;
  readonly read: () => Pose | null;
}): JSX.Element {
  const group = useRef<Group>(null);
  const view = useRef<{
    track: PoseTrack;
    x: number;
    z: number;
    y: number;
    yaw: number;
    bob: number;
  } | null>(null);

  useFrame((_, delta) => {
    const node = group.current;
    const pose = read();
    if (!node || !pose) return;
    const dt = Math.min(delta, TIME.maxFrameDelta);
    const lift = pose.lift ?? 0;
    const v = (view.current ??= {
      track: followTick(null, pose.pos, simClock.ticks, SNAP_DISTANCE),
      x: pose.pos.x,
      z: pose.pos.z,
      y: lift,
      yaw: pose.facing,
      bob: 0,
    });
    const before = { x: v.x, z: v.z };
    v.track = followTick(v.track, pose.pos, simClock.ticks, SNAP_DISTANCE);
    const at = lerpTrack(v.track, simClock.alpha);
    v.x = at.x;
    v.z = at.z;
    v.y = damp(v.y, lift, LIFT_RATE, dt);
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
