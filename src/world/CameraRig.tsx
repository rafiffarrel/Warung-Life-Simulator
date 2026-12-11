import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { CAMERA } from '../config/game';
import { COUNTER_SPOT } from '../content/village';
import { useGameStore } from '../store/gameStore';
import { damp } from './damp';
import { playerView } from './playerView';

const PITCH = (CAMERA.pitchDeg * Math.PI) / 180;
/** A player jump longer than this (a teleport) moves the camera instantly instead of gliding. */
const SNAP_DISTANCE = 10;
const WHEEL_SENSITIVITY = 0.0012;

const clampZoom = (zoom: number): number =>
  Math.min(CAMERA.maxZoom, Math.max(CAMERA.minZoom, zoom));

/** Portrait screens see less sideways, so the camera backs off a little. */
export function portraitBoost(aspect: number): number {
  if (aspect >= CAMERA.portraitAspect) return 1;
  return Math.min(CAMERA.maxPortraitBoost, CAMERA.portraitAspect / aspect);
}

/**
 * Fixed-angle follow camera with wheel and pinch zoom; it moves closer
 * indoors and frames the counter while Pak Darmo serves.
 */
export function CameraRig(): null {
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  const target = useRef<Vector3 | null>(null);
  const zoom = useRef({ current: 1, wanted: 1, indoor: 1, counter: 0 });

  useEffect(() => {
    const pointers = new Map<number, { x: number; y: number }>();
    const spread = (): number => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault();
      zoom.current.wanted = clampZoom(
        zoom.current.wanted * Math.exp(event.deltaY * WHEEL_SENSITIVITY),
      );
    };
    const onDown = (event: PointerEvent): void => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    };
    const onMove = (event: PointerEvent): void => {
      if (!pointers.has(event.pointerId)) return;
      const before = spread();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const after = spread();
      if (before > 0 && after > 0)
        zoom.current.wanted = clampZoom((zoom.current.wanted * before) / after);
    };
    const onUp = (event: PointerEvent): void => {
      pointers.delete(event.pointerId);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    return () => {
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, [canvas]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const z = zoom.current;
    z.current = damp(z.current, z.wanted, CAMERA.zoomRate, dt);
    z.indoor = damp(z.indoor, playerView.inside ? CAMERA.indoorFactor : 1, CAMERA.zoomRate, dt);
    const serving = useGameStore.getState().sim.player.activity === 'counter';
    z.counter = damp(z.counter, serving ? 1 : 0, CAMERA.zoomRate, dt);

    const goal = serving
      ? new Vector3(COUNTER_SPOT.x, CAMERA.targetHeight, COUNTER_SPOT.z + CAMERA.counterFocusOffset)
      : new Vector3(playerView.x, CAMERA.targetHeight, playerView.z);
    const t = target.current;
    if (!t || t.distanceTo(goal) > SNAP_DISTANCE) {
      target.current = goal;
    } else {
      t.set(
        damp(t.x, goal.x, CAMERA.followRate, dt),
        goal.y,
        damp(t.z, goal.z, CAMERA.followRate, dt),
      );
    }
    const focus = target.current ?? goal;
    const boost = portraitBoost(state.size.width / state.size.height);
    const follow = CAMERA.distance * boost * z.current * z.indoor;
    const distance = follow + (CAMERA.counterDistance * boost - follow) * z.counter;
    camera.position.set(
      focus.x,
      focus.y + distance * Math.sin(PITCH),
      focus.z + distance * Math.cos(PITCH),
    );
    camera.lookAt(focus);
  });

  return null;
}
