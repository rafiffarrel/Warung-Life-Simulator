import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type JSX } from 'react';
import { worldMaterials } from './materials';
import { playerView } from './playerView';
import { applyCutaway, buildVillageMeshes } from './villageMeshes';

/** The static village, with the walk-in building the player is in shown cut away. */
export function Village(): JSX.Element {
  const village = useMemo(() => buildVillageMeshes(worldMaterials()), []);
  useEffect(() => () => village.dispose(), [village]);
  useFrame(() => applyCutaway(village.interiors, playerView.inside));
  return <primitive object={village.root} />;
}
