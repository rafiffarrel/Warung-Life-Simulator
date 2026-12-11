import { useEffect, useMemo, type JSX } from 'react';
import { NPCS, isNpcId } from '../content/npcs';
import { useGameStore } from '../store/gameStore';
import { buildPerson, buildWarga } from './props/people';
import { Walker, type Pose } from './Walker';

function customerPose(id: number): Pose | null {
  return useGameStore.getState().sim.customers.find((c) => c.id === id) ?? null;
}

/** One customer: a named resident looks like themselves, anyone else by their look seed. */
function CustomerFigure({
  id,
  look,
  npc,
}: {
  readonly id: number;
  readonly look: number;
  readonly npc: string;
}): JSX.Element {
  const geometry = useMemo(
    () => (isNpcId(npc) ? buildPerson(NPCS[npc].look) : buildWarga(look)),
    [look, npc],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <Walker geometry={geometry} read={() => customerPose(id)} />;
}

/** Every customer walking to, waiting at or leaving the warung. */
export function Customers(): JSX.Element {
  const roster = useGameStore((s) =>
    s.sim.customers.map((c) => `${c.id}:${c.look}:${c.npcId ?? ''}`).join(','),
  );
  const people = roster === '' ? [] : roster.split(',').map((entry) => entry.split(':'));
  return (
    <>
      {people.map(([id = '0', look = '0', npc = '']) => (
        <CustomerFigure key={id} id={Number(id)} look={Number(look)} npc={npc} />
      ))}
    </>
  );
}
