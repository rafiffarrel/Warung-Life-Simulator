import { useEffect } from 'react';
import { debugAllowed, useUiStore } from '../../store/uiStore';
import { MOVE_KEYS, inputState } from '../../world/input';
import { interact } from '../interact';

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement;

/** WASD/arrow keys walk, E uses the focused object, backtick toggles the developer overlay. */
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
      if (event.code === 'KeyE') interact();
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
