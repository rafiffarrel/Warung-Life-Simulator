import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import {
  BoxGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  type InstancedMesh,
  type Mesh,
} from 'three';
import { QUALITY, WEATHER_FX, WORLD } from '../config/game';
import { createRng } from '../sim/rng';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import { playerView } from './playerView';
import { fallen, floodLevel, rainCount } from './weatherFx';

const MAX_STREAKS = Math.max(...Object.values(WEATHER_FX.rain));
const RAIN_SEED = 0x7a1;

interface Streak {
  readonly dx: number;
  readonly dz: number;
}

/** Fixed offsets of every streak around the player (their heights live in a ref). */
function makeStreaks(): { offsets: Streak[]; heights: Float32Array } {
  const rng = createRng(RAIN_SEED);
  const heights = new Float32Array(MAX_STREAKS);
  const offsets = Array.from({ length: MAX_STREAKS }, (_, i) => {
    const r = WEATHER_FX.rainRadius * Math.sqrt(rng.next());
    const a = rng.next() * Math.PI * 2;
    heights[i] = rng.next() * WEATHER_FX.rainTop;
    return { dx: Math.cos(a) * r, dz: Math.sin(a) * r };
  });
  return { offsets, heights };
}

/** Scratch object for composing instance matrices. */
const dummy = new Object3D();

/** Rain: thin streaks falling in a column around Pak Darmo, as many as the weather calls for. */
export function Rain(): JSX.Element {
  const mesh = useRef<InstancedMesh>(null);
  const streaks = useRef(makeStreaks());
  const { geometry, material } = useMemo(
    () => ({
      geometry: new BoxGeometry(0.025, 0.55, 0.025),
      material: new MeshBasicMaterial({
        color: 0xd6e6f0,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const { graphics } = useSettingsStore.getState().settings;
    const count = rainCount(
      useGameStore.getState().sim.world.weather.current,
      QUALITY[graphics].particles,
    );
    m.count = count;
    m.visible = count > 0;
    if (count === 0) return;
    const dy = WEATHER_FX.rainSpeed * Math.min(delta, 0.1);
    const { offsets, heights } = streaks.current;
    for (let i = 0; i < count; i += 1) {
      const s = offsets[i];
      if (!s) continue;
      const y = fallen(heights[i] ?? 0, dy);
      heights[i] = y;
      // A slight lean sells the wind.
      dummy.position.set(playerView.x + s.dx, y, playerView.z + s.dz);
      dummy.rotation.set(0, 0, 0.12);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, MAX_STREAKS]}
      frustumCulled={false}
      visible={false}
    />
  );
}

/** Banjir: a sheet of muddy water that creeps up toward the floors while the flood warning runs. */
export function FloodWater(): JSX.Element {
  const mesh = useRef<Mesh>(null);
  const level = useRef(0);
  const { geometry, material } = useMemo(
    () => ({
      geometry: new PlaneGeometry(WORLD.size, WORLD.size).rotateX(-Math.PI / 2),
      material: new MeshLambertMaterial({
        color: 0x7d8f78,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const { world, clock } = useGameStore.getState().sim;
    const target = floodLevel(world.flood, clock.t);
    const rate = 1 - Math.exp(-WEATHER_FX.floodRate * Math.min(delta, 0.1));
    level.current += (target - level.current) * rate;
    m.visible = level.current > 0.005;
    m.position.y = level.current;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} visible={false} receiveShadow />;
}
