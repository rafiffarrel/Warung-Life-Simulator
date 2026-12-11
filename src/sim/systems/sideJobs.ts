import { ECONOMY, SIDE_JOB } from '../../config/game';
import { SIDE_JOBS, type SideJobDef, type SideJobId } from '../../content/sideJobs';
import { LOCATIONS } from '../../content/village';
import { refuse, toast, type ToastKey, type SimResult } from '../events';
import { roundTo } from '../money';
import type { GameState } from '../state';
import { SECONDS_PER_MINUTE, minuteOfDay } from '../time';
import { goAway } from './away';
import { changeAffinity } from './social';
import { addToday } from './stats';
import { JOIN_RADIUS } from './worldEvents';

/** The job can be started at this minute of the day. */
export const jobWindowOpen = (def: SideJobDef, minute: number): boolean =>
  def.windows.some(([from, to]) => minute >= from && minute < to);

export const jobDoneToday = (state: GameState, id: SideJobId): boolean =>
  state.world.jobsDone.day === state.clock.day && state.world.jobsDone.ids.includes(id);

/** Why the job can't be done right now, or null when it can (checked before the mini-game too). */
export function sideJobProblem(state: GameState, id: SideJobId): ToastKey | null {
  const def = SIDE_JOBS[id];
  if (state.player.activity !== 'free') return 'toast.job.busy';
  if (jobDoneToday(state, id)) return 'toast.job.doneToday';
  if (!jobWindowOpen(def, minuteOfDay(state.clock))) return 'toast.job.closed';
  const spot = LOCATIONS[def.at];
  const { pos } = state.player;
  if (Math.hypot(pos.x - spot.x, pos.z - spot.z) > JOIN_RADIUS) return 'toast.job.far';
  if (state.player.needs.energi < def.energi + SIDE_JOB.energiMargin) return 'toast.job.tired';
  return null;
}

/** Wage for a mini-game score of 0..1: half for showing up, the rest for doing it well. */
export function wageFor(def: SideJobDef, score: number): number {
  const s = Number.isFinite(score) ? Math.min(1, Math.max(0, score)) : 0;
  return roundTo(def.wage * (SIDE_JOB.baseShare + (1 - SIDE_JOB.baseShare) * s), ECONOMY.priceStep);
}

/**
 * The mini-game is over: the resident pays (into savings, side income), it
 * costs Energi, and the time the work takes passes.
 */
export function finishSideJob(state: GameState, id: SideJobId, score: number): SimResult {
  const problem = sideJobProblem(state, id);
  if (problem) return refuse(state, problem);
  const def = SIDE_JOBS[id];
  const wage = wageFor(def, score);
  const { needs } = state.player;
  const today = state.world.jobsDone.day === state.clock.day ? state.world.jobsDone.ids : [];
  const paid: GameState = {
    ...state,
    wallet: { ...state.wallet, savings: state.wallet.savings + wage },
    player: { ...state.player, needs: { ...needs, energi: needs.energi - def.energi } },
    world: { ...state.world, jobsDone: { day: state.clock.day, ids: [...today, id] } },
  };
  const booked = addToday(changeAffinity(paid, def.npcId, SIDE_JOB.affinity), {
    sideIncome: wage,
    jobs: 1,
  });
  return {
    state: goAway(booked, { kind: 'job', id }, state.clock.t + def.minutes * SECONDS_PER_MINUTE),
    events: [toast('toast.job.paid', 'good', { amount: wage, npc: def.npcId })],
  };
}
