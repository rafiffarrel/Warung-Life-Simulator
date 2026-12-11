import { useEffect, useMemo, type JSX } from 'react';
import { SEASONS, type SeasonId } from '../content/events';
import { seasonActive } from '../sim/systems/calendar';
import { useGameStore } from '../store/gameStore';
import { worldMaterials } from './materials';
import { buildFestive } from './props/festive';

/** The season whose decorations are up on `day`, if any. */
export function festiveSeason(day: number): SeasonId | null {
  return (Object.keys(SEASONS) as SeasonId[]).find((s) => seasonActive(s, day)) ?? null;
}

/** Bunting for Agustusan and ketupat for Lebaran, up for the whole season. */
export function Festive(): JSX.Element | null {
  const season = useGameStore((s) => festiveSeason(s.sim.clock.day));
  const geometry = useMemo(() => (season ? buildFestive(season) : null), [season]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!geometry) return null;
  return <mesh geometry={geometry} material={worldMaterials().flat} castShadow />;
}
