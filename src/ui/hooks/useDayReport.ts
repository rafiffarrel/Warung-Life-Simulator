import { useEffect } from 'react';
import { simEvents } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';

/** Shows the report whenever a day ends, and closes any open menu so it is seen. */
export function useDayReport(): void {
  useEffect(
    () =>
      simEvents.on('day/ended', (event) => {
        const ui = useUiStore.getState();
        ui.closeOverlay();
        ui.showReport({ report: event.report, dozedOff: event.cause === 'dozeOff' });
      }),
    [],
  );
}
