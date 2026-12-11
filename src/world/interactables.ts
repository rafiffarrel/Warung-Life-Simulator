import { SOCIAL } from '../config/game';
import { NPC_IDS, isNpcId, type NpcId } from '../content/npcs';
import { SIDE_JOBS } from '../content/sideJobs';
import { INTERACTABLES, type InteractableDef } from '../content/village';
import type { TextKey } from '../i18n';
import type { Action } from '../sim/actions';
import type { GameState, Vec2 } from '../sim/state';
import { pantryValue, pondOpen } from '../sim/systems/fishing';
import { mealOpen } from '../sim/systems/needs';
import { jobDoneToday, jobWindowOpen } from '../sim/systems/sideJobs';
import { joinableAt } from '../sim/systems/worldEvents';
import { minuteOfDay } from '../sim/time';

/** Whether an interactable is offered right now (boxes only when there are some to unpack). */
export function isAvailable(def: InteractableDef, state: GameState): boolean {
  switch (def.kind) {
    case 'boxes':
      return state.boxes.length > 0;
    case 'counter':
    case 'rest':
      return state.player.activity === 'free';
    case 'meal':
      return mealOpen(state);
    case 'fishing':
      return state.player.activity === 'free' && pondOpen(state);
    case 'sellFish':
      return pantryValue(state) > 0 && mealOpen(state);
    case 'gathering':
      return state.player.activity === 'free' && joinableAt(state, def.place) !== null;
    case 'sideJob':
      return (
        state.player.activity === 'free' &&
        jobWindowOpen(SIDE_JOBS[def.jobId], minuteOfDay(state.clock)) &&
        !jobDoneToday(state, def.jobId)
      );
    case 'bed':
    case 'exchange':
    case 'broom':
    case 'jar':
    case 'landlord':
      return true;
  }
}

/** Places that open a sheet instead of acting straight away. */
export type PlaceSheet = 'jar' | 'landlord';

export function sheetFor(def: InteractableDef): PlaceSheet | null {
  return def.kind === 'jar' || def.kind === 'landlord' ? def.kind : null;
}

/** The sim action an interaction triggers, or null when it opens a sheet or a mini-game. */
export function actionFor(def: InteractableDef): Action | null {
  switch (def.kind) {
    case 'bed':
      return { type: 'player/sleep' };
    case 'counter':
      return { type: 'counter/enter' };
    case 'boxes':
      return { type: 'stock/unpack' };
    case 'exchange':
      return { type: 'money/exchange', at: def.place };
    case 'meal':
      return { type: 'player/buyMeal' };
    case 'rest':
      return { type: 'player/rest' };
    case 'broom':
      return { type: 'shop/sweep' };
    case 'fishing':
      return { type: 'fishing/cast' };
    case 'sellFish':
      return { type: 'fishing/sell' };
    case 'gathering':
      return { type: 'event/join', place: def.place };
    case 'jar':
    case 'landlord':
    case 'sideJob':
      return null;
  }
}

/** Label shown on the context button. */
export function placeLabel(def: InteractableDef): TextKey {
  if (def.kind === 'gathering') return `events.action.${def.place}`;
  if (def.kind === 'sideJob') return `jobs.names.${def.jobId}`;
  return `action.${def.kind}`;
}

export function interactableById(id: string): InteractableDef | null {
  return INTERACTABLES.find((i) => i.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Everything Pak Darmo can use: fixed places plus the residents and Belang,
// who move. Focus ids are the place id, `npc:<id>` or `cat`.

export type Target =
  | { readonly type: 'place'; readonly def: InteractableDef }
  | { readonly type: 'npc'; readonly npcId: NpcId }
  | { readonly type: 'cat' };

export const npcFocusId = (npcId: NpcId): string => `npc:${npcId}`;
export const CAT_FOCUS_ID = 'cat';

export function targetById(id: string): Target | null {
  if (id === CAT_FOCUS_ID) return { type: 'cat' };
  if (id.startsWith('npc:')) {
    const npcId = id.slice(4);
    return isNpcId(npcId) ? { type: 'npc', npcId } : null;
  }
  const def = interactableById(id);
  return def ? { type: 'place', def } : null;
}

/** A resident Pak Darmo can walk up to: outside and not at the warung as a customer. */
export const canApproach = (state: GameState, npcId: NpcId): boolean =>
  !state.npcs[npcId].indoors && !state.npcs[npcId].shopping;

export function targetAvailable(target: Target, state: GameState): boolean {
  switch (target.type) {
    case 'place':
      return isAvailable(target.def, state);
    case 'npc':
      return canApproach(state, target.npcId);
    case 'cat':
      return true;
  }
}

export function targetAction(target: Target): Action | null {
  switch (target.type) {
    case 'place':
      return actionFor(target.def);
    case 'npc':
      return { type: 'npc/talk', npcId: target.npcId };
    case 'cat':
      return { type: 'cat/pet' };
  }
}

export function targetLabel(target: Target): TextKey {
  switch (target.type) {
    case 'place':
      return placeLabel(target.def);
    case 'npc':
      return 'action.talk';
    case 'cat':
      return 'action.pet';
  }
}

/**
 * The focus id of the closest usable thing in reach: an available place within
 * its radius, or a resident or Belang within talking distance.
 */
export function nearestTargetId(pos: Vec2, state: GameState): string | null {
  let best: string | null = null;
  let bestDist = Infinity;
  const consider = (id: string, at: Vec2, radius: number): void => {
    const dist = Math.hypot(at.x - pos.x, at.z - pos.z);
    if (dist <= radius && dist < bestDist) {
      best = id;
      bestDist = dist;
    }
  };
  for (const def of INTERACTABLES) {
    if (isAvailable(def, state)) consider(def.id, def.pos, def.radius);
  }
  if (state.player.activity === 'free') {
    for (const id of NPC_IDS) {
      if (canApproach(state, id)) consider(npcFocusId(id), state.npcs[id].pos, SOCIAL.talkRadius);
    }
    consider(CAT_FOCUS_ID, state.cat.pos, SOCIAL.talkRadius);
  }
  return best;
}
