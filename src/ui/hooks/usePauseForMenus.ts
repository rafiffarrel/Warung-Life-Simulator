import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { storyView } from '../story/storyView';

/** Whether any menu, report, celebration, story card or the reel mini-game covers the village. */
function menuOpen(): boolean {
  const ui = useUiStore.getState();
  const { sim } = useGameStore.getState();
  return (
    ui.overlay !== 'none' ||
    ui.report !== null ||
    ui.levelUp !== null ||
    storyView(sim) !== null ||
    sim.player.fishing?.bitten === true
  );
}

/** Freezes the clock while a menu, the day report, a story card or a fish on the line is open (D-58). */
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
