import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { targetAction, targetAvailable, targetById } from '../world/interactables';

/** Uses whatever the player is standing next to (context button or the E key). */
export function interact(): void {
  const { focus } = useUiStore.getState();
  const target = focus ? targetById(focus) : null;
  const { sim, dispatch } = useGameStore.getState();
  if (target && targetAvailable(target, sim)) dispatch(targetAction(target));
}
