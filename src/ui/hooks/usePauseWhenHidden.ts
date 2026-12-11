import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';

/** Pauses the simulation while the browser tab is hidden. */
export function usePauseWhenHidden(): void {
  useEffect(() => {
    const { setPaused } = useGameStore.getState();
    const sync = (): void => setPaused('hidden', document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
}
