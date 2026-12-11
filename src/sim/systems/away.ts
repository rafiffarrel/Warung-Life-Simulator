import { toast, type SimResult } from '../events';
import type { AwayReason, GameSec, GameState } from '../state';

/**
 * Sends Pak Darmo off to a gathering or a side job: he stays where he is and
 * the clock runs fast until `until` (plan §4, D-33). The warung is left as
 * it is; closing it first is his choice.
 */
export function goAway(state: GameState, reason: AwayReason, until: GameSec): GameState {
  return {
    ...state,
    player: { ...state.player, activity: 'away', away: { reason, until }, restUntil: null },
  };
}

/** Brings him back when the gathering or the job is over. */
export function updateAway(state: GameState): SimResult {
  const { away, activity } = state.player;
  if (activity !== 'away' || !away || state.clock.t < away.until) return { state, events: [] };
  return {
    state: { ...state, player: { ...state.player, activity: 'free', away: null } },
    events: [toast(away.reason.kind === 'event' ? 'toast.join.done' : 'toast.job.done', 'good')],
  };
}
