import { useEffect, useMemo, type JSX } from 'react';
import { NPC_IDS, NPCS, type NpcId } from '../content/npcs';
import type { GameState } from '../sim/state';
import { useGameStore } from '../store/gameStore';
import { buildPerson } from './props/people';
import { Walker } from './Walker';

/** Residents out and about: not indoors, and not at the warung (they are drawn as customers there). */
export const visibleNpcs = (sim: GameState): NpcId[] =>
  NPC_IDS.filter((id) => !sim.npcs[id].indoors && !sim.npcs[id].shopping);

function Resident({ id }: { readonly id: NpcId }): JSX.Element {
  const geometry = useMemo(() => buildPerson(NPCS[id].look), [id]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <Walker geometry={geometry} read={() => useGameStore.getState().sim.npcs[id]} />;
}

/** The twelve residents going about their day. */
export function Npcs(): JSX.Element {
  const roster = useGameStore((s) => visibleNpcs(s.sim).join(','));
  const ids = roster === '' ? [] : (roster.split(',') as NpcId[]);
  return (
    <>
      {ids.map((id) => (
        <Resident key={id} id={id} />
      ))}
    </>
  );
}
