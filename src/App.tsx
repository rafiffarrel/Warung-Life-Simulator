import type { JSX } from 'react';
import { useGameStore } from './store/gameStore';
import { useUiStore } from './store/uiStore';
import { CounterView } from './ui/counter/CounterView';
import { FoodSheet } from './ui/food/FoodSheet';
import { useDayReport } from './ui/hooks/useDayReport';
import { useKeyboard } from './ui/hooks/useKeyboard';
import { usePauseForMenus } from './ui/hooks/usePauseForMenus';
import { usePauseWhenHidden } from './ui/hooks/usePauseWhenHidden';
import { useTalk } from './ui/hooks/useTalk';
import { ActionButton } from './ui/hud/ActionButton';
import { DevOverlay } from './ui/hud/DevOverlay';
import { Joystick } from './ui/hud/Joystick';
import { RestOverlay } from './ui/hud/RestOverlay';
import { SalePops } from './ui/hud/SalePops';
import { Toasts } from './ui/hud/Toasts';
import { TopBar } from './ui/hud/TopBar';
import { Phone } from './ui/phone/Phone';
import { PriceEditor } from './ui/prices/PriceEditor';
import { DayReport } from './ui/report/DayReport';
import { TalkSheet } from './ui/talk/TalkSheet';
import { Scene } from './world/Scene';

/** Walking controls only make sense when Pak Darmo is free and no menu covers the village. */
function useFreeRoam(): boolean {
  const free = useGameStore((s) => s.sim.player.activity === 'free');
  const clear = useUiStore((s) => s.overlay === 'none' && s.report === null);
  return free && clear;
}

export function App(): JSX.Element {
  usePauseWhenHidden();
  usePauseForMenus();
  useDayReport();
  useTalk();
  useKeyboard();
  const roam = useFreeRoam();
  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <Scene />
      <TopBar />
      <Toasts />
      <SalePops />
      {roam && <Joystick />}
      {roam && <ActionButton />}
      <RestOverlay />
      <CounterView />
      <Phone />
      <PriceEditor />
      <FoodSheet />
      <TalkSheet />
      <DayReport />
      <DevOverlay />
    </div>
  );
}
