import { ITEMS } from '../../content/items';
import {
  MISSIONS,
  SIDE_MISSIONS,
  type Condition,
  type MissionId,
  type Reward,
} from '../../content/missions';
import type { NpcId } from '../../content/npcs';
import type { TaskSpec } from '../../content/tasks';
import { pipe, refuse, toast, type SimEvent, type SimResult } from '../events';
import { addDenoms, exactNotes } from '../money';
import type { GameState, MissionProgress } from '../state';
import { pickDailies } from './dailies';
import { takeUnits } from './inventory';
import { spareUnits } from './needs';
import { canTalkTo, changeAffinity } from './social';
import { addToday, changeReputation, recordItemSale } from './stats';
import { sinceMorning, sinceNow, taskProgress, totals } from './tasks';

const none = (state: GameState): SimResult => ({ state, events: [] });

export function conditionMet(state: GameState, condition: Condition): boolean {
  switch (condition.kind) {
    case 'level':
      return state.progression.level >= condition.min;
    case 'affinity':
      return state.npcs[condition.npcId].affinity >= condition.min;
    case 'missionDone':
      return state.missions.done.includes(condition.id);
  }
}

/** The step a side-story is waiting on, or null if it isn't running. */
export function currentStep(state: GameState, id: MissionId): TaskSpec | null {
  const progress = state.missions.active[id];
  return progress ? (MISSIONS[id].steps[progress.step] ?? null) : null;
}

const setActive = (
  state: GameState,
  id: MissionId,
  progress: MissionProgress | null,
): GameState => {
  const active = { ...state.missions.active };
  if (progress) active[id] = progress;
  else delete active[id];
  return { ...state, missions: { ...state.missions, active } };
};

/**
 * A resident offers their side-stories during a chat, once the conditions
 * are met (D-101). The offer starts counting from that chat, so a first
 * "talk to" step is already done by it.
 */
export function offerMissions(state: GameState, npcId: NpcId): SimResult {
  let next = state;
  const events: SimEvent[] = [];
  for (const mission of SIDE_MISSIONS) {
    if (mission.giver !== npcId) continue;
    if (next.missions.active[mission.id] || next.missions.done.includes(mission.id)) continue;
    if (!mission.requires.every((c) => conditionMet(next, c))) continue;
    next = setActive(next, mission.id, { step: 0, since: sinceNow(next) });
    events.push(toast('toast.mission.new', 'info', { mission: mission.id }));
  }
  return { state: next, events };
}

export function applyReward(state: GameState, reward: Reward): GameState {
  switch (reward.kind) {
    case 'money':
      return addToday(
        { ...state, wallet: { ...state.wallet, savings: state.wallet.savings + reward.amount } },
        { rewards: reward.amount },
      );
    case 'reputation':
      return changeReputation(state, reward.amount);
    case 'affinity':
      return changeAffinity(state, reward.npcId, reward.amount);
    case 'unlockItem':
      return state.shop.unlocked.includes(reward.itemId)
        ? state
        : { ...state, shop: { ...state.shop, unlocked: [...state.shop.unlocked, reward.itemId] } };
    case 'upgradeDiscount':
      return {
        ...state,
        progression: {
          ...state.progression,
          discounts: { ...state.progression.discounts, [reward.upgradeId]: reward.pct },
        },
      };
    case 'loyal':
      return {
        ...state,
        npcs: { ...state.npcs, [reward.npcId]: { ...state.npcs[reward.npcId], loyal: true } },
      };
    case 'perk':
      return state.progression.perks.includes(reward.perk)
        ? state
        : {
            ...state,
            progression: {
              ...state.progression,
              perks: [...state.progression.perks, reward.perk],
            },
          };
  }
}

/** Moves a side-story to its next step, finishing it after the last one. */
function nextStep(state: GameState, id: MissionId): SimResult {
  const progress = state.missions.active[id];
  if (!progress) return none(state);
  const mission = MISSIONS[id];
  const step = progress.step + 1;
  if (step < mission.steps.length) {
    return { state: setActive(state, id, { step, since: sinceNow(state) }), events: [] };
  }
  let next = setActive(state, id, null);
  next = { ...next, missions: { ...next.missions, done: [...next.missions.done, id] } };
  for (const reward of mission.rewards) next = applyReward(next, reward);
  return { state: next, events: [toast('toast.mission.done', 'good', { mission: id })] };
}

/** Finishes every step that is already met; deliveries wait for a chat. */
function advanceMissions(state: GameState): SimResult {
  let next = state;
  const events: SimEvent[] = [];
  for (const id of Object.keys(state.missions.active) as MissionId[]) {
    for (;;) {
      const progress = next.missions.active[id];
      const step = currentStep(next, id);
      if (!progress || !step || !taskProgress(next, step, progress.since).done) break;
      const moved = nextStep(next, id);
      next = moved.state;
      events.push(...moved.events);
    }
  }
  return { state: next, events };
}

/**
 * Hands the goods a side-story asks for to the resident in a chat. They pay
 * the fair (reference) price in cash, which goes in the drawer.
 */
export function deliverForMission(state: GameState, id: MissionId): SimResult {
  const step = currentStep(state, id);
  if (step?.kind !== 'deliver') return none(state);
  if (!canTalkTo(state, step.npcId)) return refuse(state, 'toast.mission.far', { npc: step.npcId });
  if (spareUnits(state, step.itemId) < step.qty) {
    return refuse(state, 'toast.mission.short', { itemId: step.itemId, qty: step.qty });
  }
  const taken = takeUnits(state.shop.shelf, step.itemId, step.qty);
  if (!taken) return refuse(state, 'toast.mission.short', { itemId: step.itemId, qty: step.qty });
  const revenue = ITEMS[step.itemId].refPrice * step.qty;
  let next: GameState = {
    ...state,
    shop: { ...state.shop, shelf: taken.shelf },
    wallet: { ...state.wallet, drawer: addDenoms(state.wallet.drawer, exactNotes(revenue)) },
  };
  next = recordItemSale(next, step.itemId, step.qty, revenue, taken.cost);
  next = addToday(next, { revenue, cogs: taken.cost });
  const moved = nextStep(next, id);
  const advanced = advanceMissions(moved.state);
  return {
    state: advanced.state,
    events: [
      toast('toast.mission.delivered', 'good', { npc: step.npcId, amount: revenue }),
      ...moved.events,
      ...advanced.events,
    ],
  };
}

/** Pays out the day's tasks as they are completed. */
function updateDailies(state: GameState): SimResult {
  const { daily } = state.missions;
  if (daily.day !== state.clock.day) return none(state);
  const pending = daily.ids.filter((id) => !daily.done.includes(id));
  if (pending.length === 0) return none(state);
  const from = sinceMorning(state);
  const now = totals(state);
  let next = state;
  const events: SimEvent[] = [];
  for (const id of pending) {
    const [task] = MISSIONS[id].steps;
    if (!task || !taskProgress(state, task, from, now).done) continue;
    for (const reward of MISSIONS[id].rewards) next = applyReward(next, reward);
    const { daily: d } = next.missions;
    next = { ...next, missions: { ...next.missions, daily: { ...d, done: [...d.done, id] } } };
    events.push(toast('toast.daily.done', 'good', { mission: id }));
  }
  return { state: next, events };
}

/** A fresh set of daily tasks for the day that just started. */
export function rollDailies(state: GameState): GameState {
  const { day } = state.clock;
  return {
    ...state,
    missions: { ...state.missions, daily: { day, ids: pickDailies(state.seed, day), done: [] } },
  };
}

/** Per-tick mission upkeep: finished steps and daily tasks. */
export const updateMissions = (state: GameState): SimResult =>
  pipe(state, advanceMissions, updateDailies);
