import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';

/** Freezes the clock while the phone, the price list or the day report is open (D-58). */
export function usePauseForMenus(): void {
  useEffect(() => {
    const sync = (overlayOpen: boolean): void =>
      useGameStore.getState().setPaused('menu', overlayOpen);
    const open = (s: { overlay: string; report: unknown }): boolean =>
      s.overlay !== 'none' || s.report !== null;
    sync(open(useUiStore.getState()));
    return useUiStore.subscribe((s) => sync(open(s)));
  }, []);
}
