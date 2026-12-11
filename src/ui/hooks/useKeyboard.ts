import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { debugAllowed, useUiStore } from '../../store/uiStore';
import { MOVE_KEYS, inputState } from '../../world/input';
import { interact } from '../interact';

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement;

/**
 * P opens or closes the phone; Escape closes whatever is on top, then leaves the counter,
 * gets up from a rest or reels in an empty line, and otherwise pauses; Enter hands over the kresek.
 */
function menuKey(code: string): boolean {
  const ui = useUiStore.getState();
  const { sim, dispatch } = useGameStore.getState();
  if (code === 'KeyP' && ui.report === null) {
    if (ui.overlay === 'phone') ui.closeOverlay();
    else ui.openPhone();
    return true;
  }
  if (code === 'Escape') {
    if (ui.report !== null) ui.showReport(null);
    else if (ui.overlay !== 'none') ui.closeOverlay();
    else if (sim.player.activity === 'counter') dispatch({ type: 'counter/leave' });
    else if (sim.player.activity === 'resting') dispatch({ type: 'player/wake' });
    else if (sim.player.fishing?.bitten === false) dispatch({ type: 'fishing/stop' });
    else ui.openPause();
    return true;
  }
  const serving = sim.player.activity === 'counter' && sim.checkout !== null;
  if (code === 'Enter' && serving && ui.overlay === 'none' && ui.report === null) {
    dispatch({ type: 'checkout/confirm' });
    return true;
  }
  return false;
}

/**
 * WASD/arrow keys walk, E uses the focused object, P/Escape/Enter drive the menus and
 * the counter, backtick toggles the developer overlay.
 */
export function useKeyboard(): void {
  useEffect(() => {
    const allowDebug = debugAllowed();
    const onDown = (event: KeyboardEvent): void => {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (MOVE_KEYS[event.code]) {
        inputState.keys.add(event.code);
        event.preventDefault();
        return;
      }
      if (event.repeat) return;
      const pressesButton = event.code === 'Enter' && event.target instanceof HTMLButtonElement;
      if (!pressesButton && menuKey(event.code)) event.preventDefault();
      else if (event.code === 'KeyE') interact();
      else if (event.code === 'Backquote' && allowDebug) useUiStore.getState().toggleDebug();
    };
    const onUp = (event: KeyboardEvent): void => {
      inputState.keys.delete(event.code);
    };
    const release = (): void => inputState.keys.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', release);
      release();
    };
  }, []);
}
