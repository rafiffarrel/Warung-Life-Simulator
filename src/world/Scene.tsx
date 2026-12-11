import { Canvas } from '@react-three/fiber';
import type { JSX } from 'react';
import { CAMERA, QUALITY } from '../config/game';
import { useSettingsStore } from '../store/settingsStore';
import { useUiStore } from '../store/uiStore';
import { CameraRig } from './CameraRig';
import { Cat } from './Cat';
import { Customers } from './Customers';
import { DeliveryProps } from './DeliveryProps';
import { Festive } from './Festive';
import { ShelfGoods } from './ShelfGoods';
import { GameLoop } from './GameLoop';
import { Lighting } from './Lighting';
import { Npcs } from './Npcs';
import { PerfProbe } from './PerfProbe';
import { Player } from './Player';
import { Village } from './Village';
import { Celengan, WarungDressing } from './WarungDressing';
import { FloodWater, Rain } from './WeatherFx';

/**
 * The 3D view. Children run their per-frame work in this order: sim tick,
 * player movement, camera, lights, then the village's cut-away update.
 * A new graphics preset rebuilds the canvas so shadows switch cleanly.
 */
export function Scene(): JSX.Element {
  const debug = useUiStore((s) => s.debug);
  const graphics = useSettingsStore((s) => s.settings.graphics);
  const quality = QUALITY[graphics];
  return (
    <Canvas
      key={graphics}
      className="absolute inset-0"
      dpr={[...quality.dpr]}
      shadows={quality.shadows}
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
      <Festive />
      <Rain />
      <FloodWater />
      {debug && <PerfProbe />}
    </Canvas>
  );
}
