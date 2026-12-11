import { SOCIAL } from '../../config/game';
import {
  DIALOGUE,
  MUST_SAY,
  dialogueNode,
  type DialogueCondition,
  type DialogueNode,
  type TimeOfDay,
} from '../../content/dialogue';
import type { ItemId } from '../../content/items';
import { NPCS, type NpcId } from '../../content/npcs';
import { refuse, toast, type SimEvent, type SimResult } from '../events';
import { withRng } from '../rng';
import type { GameState, NpcState } from '../state';
import { SECONDS_PER_HOUR, secondsIntoDay } from '../time';
import { takeUnits } from './inventory';
import { spareUnits } from './needs';
import { addToday } from './stats';

/** Moves a resident's affinity by `delta`, kept within 0..100. */
export function changeAffinity(state: GameState, npcId: NpcId, delta: number): GameState {
  if (delta === 0) return state;
  const npc = state.npcs[npcId];
  const affinity = Math.min(100, Math.max(0, npc.affinity + delta));
  return { ...state, npcs: { ...state.npcs, [npcId]: { ...npc, affinity } } };
}

const withNpc = (state: GameState, npcId: NpcId, patch: Partial<NpcState>): GameState => ({
  ...state,
  npcs: { ...state.npcs, [npcId]: { ...state.npcs[npcId], ...patch } },
});

export function timeOfDay(state: GameState): TimeOfDay {
  const hour = (secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;
  if (hour >= 4 && hour < 10) return 'pagi';
  if (hour >= 10 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 18.5) return 'sore';
  return 'malam';
}

export const owes = (state: GameState, npcId: NpcId): boolean =>
  state.debts.some((d) => d.npcId === npcId);

function holds(state: GameState, npcId: NpcId, c: DialogueCondition): boolean {
  const npc = state.npcs[npcId];
  switch (c.kind) {
    case 'affinity':
      return npc.affinity >= (c.min ?? 0) && npc.affinity <= (c.max ?? 100);
    case 'weather':
      return c.is.includes(state.world.weather.current);
    case 'time':
      return timeOfDay(state) === c.is;
    case 'activity':
      return c.is.includes(npc.activity);
    case 'firstTalk':
      return npc.talks === 0;
    case 'owes':
      return owes(state, npcId);
  }
}

/** Dialogue nodes a resident could say right now. */
export function candidates(state: GameState, npcId: NpcId): DialogueNode[] {
  return DIALOGUE.filter(
    (n) => (n.npc === npcId || n.npc === 'any') && n.when.every((c) => holds(state, npcId, c)),
  );
}

/** Someone Pak Darmo can walk up to: outside, not shopping and close enough. */
export function canTalkTo(state: GameState, npcId: NpcId): boolean {
  const npc = state.npcs[npcId];
  if (npc.indoors || npc.shopping) return false;
  const { pos } = state.player;
  return Math.hypot(pos.x - npc.pos.x, pos.z - npc.pos.z) <= SOCIAL.talkRadius + 0.6;
}

/** Affinity for the first chat of the day: chatty residents enjoy it more. */
export const talkGain = (npcId: NpcId): number =>
  Math.round(SOCIAL.talk * (0.5 + NPCS[npcId].personality.chattiness));

/**
 * Starts a chat (brief §7.4): a first meeting or an open debt is always
 * mentioned; otherwise a weighted pick that avoids repeating the last line.
 * The first chat of the day adds affinity.
 */
export function talkTo(state: GameState, npcId: NpcId): SimResult {
  if (!canTalkTo(state, npcId)) return { state, events: [] };
  const npc = state.npcs[npcId];
  const options = candidates(state, npcId);
  const must = options
    .filter((n) => n.priority >= MUST_SAY)
    .sort((a, b) => b.priority - a.priority)[0];
  const fresh = options.filter((n) => n.priority < MUST_SAY && n.id !== npc.lastNode);
  const pool = fresh.length > 0 ? fresh : options.filter((n) => n.priority < MUST_SAY);
  const { value: node, rng } = withRng(
    state.rng,
    (r) => must ?? (pool.length > 0 ? r.weighted(pool.map((n) => [n, n.priority] as const)) : null),
  );
  if (!node) return { state, events: [] };
  const firstToday = npc.lastTalkDay !== state.clock.day;
  let next = withNpc(addToday({ ...state, rng }, { talks: 1 }), npcId, {
    talks: npc.talks + 1,
    lastTalkDay: state.clock.day,
    lastTalkAt: state.clock.t,
    lastNode: node.id,
    openNode: node.choices ? node.id : null,
  });
  if (firstToday) next = changeAffinity(next, npcId, talkGain(npcId));
  return { state: next, events: [{ type: 'dialogue', npcId, nodeId: node.id }] };
}

/** Answers the question of today's chat; each question can be answered once. */
export function chooseReply(state: GameState, npcId: NpcId, choice: number): SimResult {
  const npc = state.npcs[npcId];
  const node = npc.openNode ? dialogueNode(npc.openNode) : null;
  const picked = node?.choices?.[choice];
  if (!picked) return { state, events: [] };
  const next = changeAffinity(withNpc(state, npcId, { openNode: null }), npcId, picked.affinity);
  return { state: next, events: [{ type: 'npc/said', npcId, key: picked.reply }] };
}

/** Gives one item from the shelf; favourites please them most. Once a day per resident. */
export function giveGift(state: GameState, npcId: NpcId, itemId: ItemId): SimResult {
  const npc = state.npcs[npcId];
  if (npc.lastGiftDay === state.clock.day)
    return refuse(state, 'toast.gift.already', { npc: npcId });
  if (spareUnits(state, itemId) <= 0) return refuse(state, 'toast.eat.none');
  const taken = takeUnits(state.shop.shelf, itemId, 1);
  if (!taken) return refuse(state, 'toast.eat.none');
  const favourite = NPCS[npcId].prefs.some((p) => p.itemId === itemId);
  let next: GameState = { ...state, shop: { ...state.shop, shelf: taken.shelf } };
  next = withNpc(next, npcId, { lastGiftDay: state.clock.day });
  next = changeAffinity(next, npcId, favourite ? SOCIAL.giftFavourite : SOCIAL.giftOther);
  next = addToday(next, { ownUse: taken.cost, gifts: 1 });
  const events: SimEvent[] = [
    toast(favourite ? 'toast.gift.favourite' : 'toast.gift.thanks', 'good', { npc: npcId, itemId }),
  ];
  return { state: next, events };
}
