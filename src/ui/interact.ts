import { toast } from '../sim/events';
import { sideJobProblem } from '../sim/systems/sideJobs';
import { simEvents, useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { sheetFor, targetAction, targetAvailable, targetById } from '../world/interactables';

/** Uses whatever the player is standing next to (context button or the E key). */
export function interact(): void {
  const { focus, openSheet, openSideJob } = useUiStore.getState();
  const target = focus ? targetById(focus) : null;
  const { sim, dispatch } = useGameStore.getState();
  if (!target || !targetAvailable(target, sim)) return;
  if (target.type === 'place' && target.def.kind === 'sideJob') {
    // The same checks as the sim's, before the mini-game rather than after it.
    const problem = sideJobProblem(sim, target.def.jobId);
    if (problem) simEvents.emit(toast(problem, 'info'));
    else openSideJob(target.def.jobId);
    return;
  }
  const sheet = target.type === 'place' ? sheetFor(target.def) : null;
  if (sheet) {
    openSheet(sheet);
    return;
  }
  const action = targetAction(target);
  if (action) dispatch(action);
}
