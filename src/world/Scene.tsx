import { Canvas } from '@react-three/fiber';
import type { JSX } from 'react';
import { CAMERA, RENDER } from '../config/game';
import { useUiStore } from '../store/uiStore';
import { CameraRig } from './CameraRig';
import { Cat } from './Cat';
import { Customers } from './Customers';
import { DeliveryProps } from './DeliveryProps';
import { ShelfGoods } from './ShelfGoods';
import { GameLoop } from './GameLoop';
import { Lighting } from './Lighting';
import { Npcs } from './Npcs';
import { PerfProbe } from './PerfProbe';
import { Player } from './Player';
import { Village } from './Village';
import { Celengan, WarungDressing } from './WarungDressing';

/**
 * The 3D view. Children run their per-frame work in this order: sim tick,
 * player movement, camera, lights, then the village's cut-away update.
 */
export function Scene(): JSX.Element {
  const debug = useUiStore((s) => s.debug);
  return (
    <Canvas
      className="absolute inset-0"
      dpr={RENDER.dpr}
      shadows
      flat
      camera={{ fov: CAMERA.fov, near: CAMERA.near, far: CAMERA.far }}
    >
      <GameLoop />
      <Player />
      <CameraRig />
      <Lighting />
      <Village />
      <Customers />
      <Npcs />
      <Cat />
      <DeliveryProps />
      <ShelfGoods />
      <WarungDressing />
      <Celengan />
      {debug && <PerfProbe />}
    </Canvas>
  );
}
