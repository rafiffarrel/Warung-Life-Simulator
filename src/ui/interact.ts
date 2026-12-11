import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { actionFor, interactableById, isAvailable } from '../world/interactables';

/** Uses whatever the player is standing next to (context button or the E key). */
export function interact(): void {
  const { focus } = useUiStore.getState();
  const target = focus ? interactableById(focus) : null;
  const { sim, dispatch } = useGameStore.getState();
  if (target && isAvailable(target, sim)) dispatch(actionFor(target));
}
