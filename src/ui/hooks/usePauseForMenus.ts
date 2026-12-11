import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { storyView } from '../story/storyView';

/** Whether any menu, report, celebration or story card covers the village. */
function menuOpen(): boolean {
  const ui = useUiStore.getState();
  return (
    ui.overlay !== 'none' ||
    ui.report !== null ||
    ui.levelUp !== null ||
    storyView(useGameStore.getState().sim) !== null
  );
}

/** Freezes the clock while a menu, the day report or a story card is open (D-58). */
export function usePauseForMenus(): void {
  useEffect(() => {
    const sync = (): void => useGameStore.getState().setPaused('menu', menuOpen());
    sync();
    const offUi = useUiStore.subscribe(sync);
    const offGame = useGameStore.subscribe(sync);
    return () => {
      offUi();
      offGame();
    };
  }, []);
}
