import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { sheetFor, targetAction, targetAvailable, targetById } from '../world/interactables';

/** Uses whatever the player is standing next to (context button or the E key). */
export function interact(): void {
  const { focus, openSheet } = useUiStore.getState();
  const target = focus ? targetById(focus) : null;
  const { sim, dispatch } = useGameStore.getState();
  if (!target || !targetAvailable(target, sim)) return;
  const sheet = target.type === 'place' ? sheetFor(target.def) : null;
  if (sheet) {
    openSheet(sheet);
    return;
  }
  const action = targetAction(target);
  if (action) dispatch(action);
}
