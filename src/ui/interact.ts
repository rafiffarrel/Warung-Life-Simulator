import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { actionFor, interactableById } from '../world/interactables';

/** Uses whatever the player is standing next to (context button or the E key). */
export function interact(): void {
  const { focus } = useUiStore.getState();
  const target = focus ? interactableById(focus) : null;
  if (target) useGameStore.getState().dispatch(actionFor(target.kind));
}
