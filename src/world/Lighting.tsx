import { useFrame } from '@react-three/fiber';
import { useRef, type JSX } from 'react';
import type { Color, DirectionalLight, Fog, HemisphereLight, PointLight } from 'three';
import { LIGHTING, RENDER, WEATHER_LOOK, type WeatherLook } from '../config/game';
import { WARUNG_BULB } from '../content/village';
import { SECONDS_PER_MINUTE, secondsIntoDay } from '../sim/time';
import { useGameStore } from '../store/gameStore';
import { blendLook, lightingAt } from './lighting';
import { worldMaterials } from './materials';
import { playerView } from './playerView';

const SUN_DISTANCE = 60;
const LAMP_GLOW_OPACITY = 0.22;
const LAMP_EMISSIVE = 1.4;
/** The Lampu Terang renovation makes the warung bulb this much brighter. */
const BRIGHT_LAMP = 1.8;

/**
 * Sky, fog, sun/moon, ambient light, lamps and the warung bulb, all following
 * the clock and weather (and going dark in a power cut).
 */
export function Lighting(): JSX.Element {
  const background = useRef<Color>(null);
  const fog = useRef<Fog>(null);
  const hemi = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const bulb = useRef<PointLight>(null);
  const look = useRef<WeatherLook>(WEATHER_LOOK[useGameStore.getState().sim.world.weather.current]);

  useFrame((_, delta) => {
    const { clock, world, progression } = useGameStore.getState().sim;
    const rate = 1 - Math.exp(-LIGHTING.weatherRate * Math.min(delta, 0.1));
    look.current = blendLook(look.current, WEATHER_LOOK[world.weather.current], rate);
    const powered = !world.events.some((e) => e.id === 'matiListrik');
    const light = lightingAt(
      (secondsIntoDay(clock) / SECONDS_PER_MINUTE) % 1440,
      look.current,
      powered,
    );

    background.current?.setHex(light.sky);
    if (fog.current) {
      fog.current.color.setHex(light.sky);
      fog.current.near = light.fogNear;
      fog.current.far = light.fogFar;
    }

    if (hemi.current) {
      hemi.current.color.setHex(light.hemiSky);
      hemi.current.groundColor.setHex(light.hemiGround);
      hemi.current.intensity = light.hemiIntensity;
    }
    const s = sun.current;
    if (s) {
      s.color.setHex(light.sunColor);
      s.intensity = light.sunIntensity;
      const [dx, dy, dz] = light.sunDir;
      s.position.set(
        playerView.x + dx * SUN_DISTANCE,
        dy * SUN_DISTANCE,
        playerView.z + dz * SUN_DISTANCE,
      );
      s.target.position.set(playerView.x, 0, playerView.z);
      s.target.updateMatrixWorld();
    }
    const { lamp, glow } = worldMaterials();
    lamp.emissiveIntensity = light.lamps * LAMP_EMISSIVE;
    glow.opacity = light.lamps * LAMP_GLOW_OPACITY;
    glow.visible = light.lamps > 0;
    const bright = progression.upgrades.includes('lampu_terang') ? BRIGHT_LAMP : 1;
    if (bulb.current) {
      bulb.current.intensity = light.lamps * LIGHTING.warungBulbIntensity * bright;
    }
  });

  const range = RENDER.shadowRange;
  return (
    <>
      <color ref={background} attach="background" />
      <fog ref={fog} attach="fog" args={[0xffffff, 1, 2]} />
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[RENDER.shadowMapSize, RENDER.shadowMapSize]}
        shadow-camera-left={-range}
        shadow-camera-right={range}
        shadow-camera-top={range}
        shadow-camera-bottom={-range}
        shadow-camera-near={1}
        shadow-camera-far={SUN_DISTANCE * 2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <pointLight
        ref={bulb}
        position={[WARUNG_BULB.x, WARUNG_BULB.y, WARUNG_BULB.z]}
        color={0xffc777}
        distance={10}
        decay={2}
        intensity={0}
      />
    </>
  );
}
