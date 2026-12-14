import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import { NEEDS, PLAYER, TIME, TUTORIAL } from '../config/game';
import { buildingAt } from '../content/village';
import type { Vec2 } from '../sim/state';
import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { damp, dampAngle } from './damp';
import { groundHeight } from './ground';
import { readMoveInput } from './input';
import { anyLow } from '../sim/systems/needs';
import { nearestTargetId } from './interactables';
import { worldMaterials } from './materials';
import { stepPlayer } from './playerController';
import { playerView } from './playerView';
import { buildPakDarmo } from './props/character';
import { NOT_WALKING, nextWalking } from './walking';

const STILL: Vec2 = { x: 0, z: 0 };
const TURN_RATE = 14;
const STEP_UP_RATE = 18;
const BOB_SETTLE_RATE = 10;

function placeFromSim(): void {
  const { pos, facing } = useGameStore.getState().sim.player;
  playerView.x = pos.x;
  playerView.z = pos.z;
  playerView.facing = facing;
  playerView.moving = false;
  playerView.inside = buildingAt(pos)?.id ?? null;
}

/**
 * Pak Darmo: walks at frame rate from keyboard/joystick input, collides with
 * the village, and reports his position to the sim a few times a second.
 * A dark silhouette shows through whatever hides him.
 */
export function Player(): JSX.Element {
  const group = useRef<Group>(null);
  const motion = useRef({
    yaw: 0,
    y: 0,
    bobPhase: 0,
    bob: 0,
    sinceReport: 0,
    reported: STILL,
    walking: NOT_WALKING,
  });
  const outfit = useGameStore((s) => s.sim.player.outfit);
  const geometry = useMemo(() => buildPakDarmo(outfit), [outfit]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const { flat, silhouette } = worldMaterials();

  useEffect(() => {
    const snap = (): void => {
      placeFromSim();
      const m = motion.current;
      m.yaw = playerView.facing;
      m.y = groundHeight(playerView);
      m.reported = { x: playerView.x, z: playerView.z };
    };
    snap();
    return useGameStore.subscribe((s) => s.sim.player.teleportSeq, snap);
  }, []);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const dt = Math.min(delta, TIME.maxFrameDelta);
    const m = motion.current;
    const { pauseReasons, dispatch, sim } = useGameStore.getState();
    const frozen = pauseReasons.length > 0 || sim.player.activity !== 'free';
    const input = frozen ? STILL : readMoveInput();
    const speed = PLAYER.speed * (anyLow(sim.player.needs) ? NEEDS.slowWalk : 1);

    const step = stepPlayer(
      { x: playerView.x, z: playerView.z },
      playerView.facing,
      input,
      dt,
      speed,
    );
    playerView.x = step.pos.x;
    playerView.z = step.pos.z;
    playerView.facing = step.facing;
    playerView.moving = step.moving;
    playerView.inside = buildingAt(step.pos)?.id ?? null;

    m.yaw = dampAngle(m.yaw, step.facing, TURN_RATE, dt);
    m.y = damp(m.y, groundHeight(step.pos), STEP_UP_RATE, dt);
    m.bobPhase += step.travelled * PLAYER.bobFrequency * Math.PI;
    m.bob = damp(m.bob, step.moving ? 1 : 0, BOB_SETTLE_RATE, dt);
    node.position.set(
      step.pos.x,
      m.y + Math.abs(Math.sin(m.bobPhase)) * PLAYER.bobHeight * m.bob,
      step.pos.z,
    );
    node.rotation.y = m.yaw;

    const ui = useUiStore.getState();
    ui.setFocus(frozen ? null : nearestTargetId(step.pos, sim));
    m.walking = nextWalking(m.walking, step.moving, dt, TUTORIAL.unfoldAfterStill);
    ui.setWalking(m.walking.walking);

    m.sinceReport += dt;
    const moved = m.reported.x !== step.pos.x || m.reported.z !== step.pos.z;
    if (moved && m.sinceReport >= PLAYER.reportInterval) {
      m.sinceReport = 0;
      m.reported = step.pos;
      dispatch({ type: 'player/setPosition', pos: step.pos, facing: step.facing });
    }
  });

  return (
    <group ref={group} name="player">
      <mesh geometry={geometry} material={silhouette} renderOrder={1} />
      <mesh geometry={geometry} material={flat} renderOrder={2} castShadow receiveShadow />
    </group>
  );
}
