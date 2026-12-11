import { INTERACTABLES, type InteractableDef, type InteractableKind } from '../content/village';
import type { TextKey } from '../i18n';
import type { Action } from '../sim/actions';
import type { Vec2 } from '../sim/state';

/** The closest interactable whose radius contains `pos`. */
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
export function actionFor(kind: InteractableKind): Action {
  switch (kind) {
    case 'bed':
      return { type: 'player/sleep' };
  }
}

/** Label shown on the context button. */
export const INTERACTION_LABEL: Readonly<Record<InteractableKind, TextKey>> = {
  bed: 'action.bed',
};

export function interactableById(id: string): InteractableDef | null {
  return INTERACTABLES.find((i) => i.id === id) ?? null;
}
