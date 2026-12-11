import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import { levelDef } from '../content/levels';
import { isUpgradeId } from '../content/upgrades';
import { useGameStore } from '../store/gameStore';
import { worldMaterials } from './materials';
import { playerView } from './playerView';
import { buildCelengan, buildWarungDressing } from './props/warungLook';

/** The warung's paint, roof, string lights and renovation props, rebuilt as it grows. */
export function WarungDressing(): JSX.Element {
  const level = useGameStore((s) => s.sim.progression.level);
  const owned = useGameStore((s) => s.sim.progression.kioskOwned);
  const upgrades = useGameStore((s) => [...s.sim.progression.upgrades].sort().join(','));
  const dressing = useMemo(
    () =>
      buildWarungDressing({
        look: levelDef(level).look,
        owned,
        upgrades: upgrades.split(',').filter(isUpgradeId),
      }),
    [level, owned, upgrades],
  );
  useEffect(
    () => () => {
      const { solid, lamps, roof, south, southLow } = dressing;
      for (const g of [solid, lamps, roof, south, southLow]) g?.dispose();
    },
    [dressing],
  );
  const roof = useRef<Mesh>(null);
  const south = useRef<Mesh>(null);
  const southLow = useRef<Mesh>(null);
  useFrame(() => {
    const inside = playerView.inside === 'warung';
    if (roof.current) roof.current.visible = !inside;
    if (south.current) south.current.visible = !inside;
    if (southLow.current) southLow.current.visible = inside;
  });
  const { flat, lamp } = worldMaterials();
  return (
    <>
      <mesh geometry={dressing.solid} material={flat} castShadow receiveShadow />
      {dressing.lamps && <mesh geometry={dressing.lamps} material={lamp} />}
      {dressing.roof && (
        <mesh ref={roof} geometry={dressing.roof} material={flat} castShadow receiveShadow />
      )}
      {dressing.south && (
        <mesh ref={south} geometry={dressing.south} material={flat} castShadow receiveShadow />
      )}
      {dressing.southLow && (
        <mesh ref={southLow} geometry={dressing.southLow} material={flat} visible={false} />
      )}
    </>
  );
}

/** The celengan on Pak Darmo's table. */
export function Celengan(): JSX.Element {
  const hasMoney = useGameStore((s) => s.sim.wallet.jar > 0);
  const geometry = useMemo(() => buildCelengan(hasMoney), [hasMoney]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={worldMaterials().flat} castShadow receiveShadow />;
}
