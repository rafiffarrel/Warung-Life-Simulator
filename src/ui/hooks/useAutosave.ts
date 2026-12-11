import { useEffect } from 'react';
import { SAVE } from '../../config/game';
import { AUTOSAVE_EVENTS, isMajorAction } from '../../save/autosave';
import { toast } from '../../sim/events';
import { simEvents, storeEvents } from '../../store/gameStore';
import { saveTo } from '../session';

/**
 * Keeps the autosave slot current while a game is on screen (brief §9). A
 * failed write is reported once, pointing to the Kode Warung as a backup.
 */
export function useAutosave(): void {
  useEffect(() => {
    let warned = false;
    let queued = false;
    const save = (): void => {
      queued = false;
      if (saveTo('auto') || warned) return;
      warned = true;
      simEvents.emit(toast('toast.save.failed', 'warn'));
    };
    // Several triggers in one dispatch (a level-up during a purchase) make one save.
    const soon = (): void => {
      if (queued) return;
      queued = true;
      queueMicrotask(save);
    };
    const offs = [
      ...AUTOSAVE_EVENTS.map((type) => simEvents.on(type, soon)),
      storeEvents.on('dispatched', (event) => {
        if (event.before !== event.after && isMajorAction(event.action.type)) soon();
      }),
    ];
    const timer = setInterval(save, SAVE.intervalMs);
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') save();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', save);
    return () => {
      for (const off of offs) off();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', save);
    };
  }, []);
}
