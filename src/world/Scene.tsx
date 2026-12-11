import { Canvas } from '@react-three/fiber';
import type { JSX } from 'react';
import { CAMERA, RENDER, WORLD } from '../config/game';
import { GameLoop } from './GameLoop';
import { PALETTE } from './palette';

const pitch = (CAMERA.pitchDeg * Math.PI) / 180;
const cameraPosition: [number, number, number] = [
  0,
  CAMERA.distance * Math.sin(pitch),
  CAMERA.distance * Math.cos(pitch),
];

export function Scene(): JSX.Element {
  return (
    <Canvas
      className="absolute inset-0"
      dpr={RENDER.dpr}
      shadows
      camera={{ fov: CAMERA.fov, near: CAMERA.near, far: CAMERA.far, position: cameraPosition }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
    >
      <GameLoop />
      <color attach="background" args={[PALETTE.sky]} />
      <hemisphereLight args={[PALETTE.sky, PALETTE.skyGround, 1.1]} />
      <directionalLight position={[30, 50, 20]} intensity={1.8} color={PALETTE.sun} castShadow />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[WORLD.size, WORLD.size]} />
        <meshLambertMaterial color={PALETTE.ground} />
      </mesh>
    </Canvas>
  );
}
