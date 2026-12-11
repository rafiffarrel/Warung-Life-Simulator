import { INTERACTABLES, type InteractableDef, type InteractableKind } from '../content/village';
import type { TextKey } from '../i18n';
import type { Action } from '../sim/actions';
import type { GameState, Vec2 } from '../sim/state';

/** Whether an interactable is offered right now (boxes only when there are some to unpack). */
export function isAvailable(def: InteractableDef, state: GameState): boolean {
  switch (def.kind) {
    case 'boxes':
      return state.boxes.length > 0;
    case 'counter':
      return state.player.activity === 'free';
    case 'bed':
    case 'exchange':
      return true;
  }
}

/** The closest available interactable whose radius contains `pos`. */
export function nearestInteractable(
  pos: Vec2,
  candidates: readonly InteractableDef[] = INTERACTABLES,
): InteractableDef | null {
  let best: InteractableDef | null = null;
  let bestDist = Infinity;
  for (const candidate of candidates) {
    const dist = Math.hypot(candidate.pos.x - pos.x, candidate.pos.z - pos.z);
    if (dist <= candidate.radius && dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }
  return best;
}

/** The sim action an interaction triggers. */
export function actionFor(def: InteractableDef): Action {
  switch (def.kind) {
    case 'bed':
      return { type: 'player/sleep' };
    case 'counter':
      return { type: 'counter/enter' };
    case 'boxes':
      return { type: 'stock/unpack' };
    case 'exchange':
      return { type: 'money/exchange', at: def.place };
  }
}

/** Label shown on the context button. */
export const INTERACTION_LABEL: Readonly<Record<InteractableKind, TextKey>> = {
  bed: 'action.bed',
  counter: 'action.counter',
  boxes: 'action.boxes',
  exchange: 'action.exchange',
};

export function interactableById(id: string): InteractableDef | null {
  return INTERACTABLES.find((i) => i.id === id) ?? null;
}
