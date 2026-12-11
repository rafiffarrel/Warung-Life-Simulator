import type { JSX } from 'react';
import { useGameStore } from './store/gameStore';
import { useUiStore } from './store/uiStore';
import { CounterView } from './ui/counter/CounterView';
import { FishingOverlay } from './ui/fishing/FishingOverlay';
import { FoodSheet } from './ui/food/FoodSheet';
import { useDayReport } from './ui/hooks/useDayReport';
import { useKeyboard } from './ui/hooks/useKeyboard';
import { usePauseForMenus } from './ui/hooks/usePauseForMenus';
import { usePauseWhenHidden } from './ui/hooks/usePauseWhenHidden';
import { useTalk } from './ui/hooks/useTalk';
import { ActionButton } from './ui/hud/ActionButton';
import { AwayOverlay } from './ui/hud/AwayOverlay';
import { DevOverlay } from './ui/hud/DevOverlay';
import { FloodCard } from './ui/hud/EventBanner';
import { Joystick } from './ui/hud/Joystick';
import { RestOverlay } from './ui/hud/RestOverlay';
import { SalePops } from './ui/hud/SalePops';
import { Toasts } from './ui/hud/Toasts';
import { TopBar } from './ui/hud/TopBar';
import { SideJobSheet } from './ui/minigames/SideJobSheet';
import { Phone } from './ui/phone/Phone';
import { CelenganSheet } from './ui/places/CelenganSheet';
import { LandlordSheet } from './ui/places/LandlordSheet';
import { PriceEditor } from './ui/prices/PriceEditor';
import { LevelSheet } from './ui/progress/LevelSheet';
import { LevelUp, useLevelUp } from './ui/progress/LevelUp';
import { DayReport } from './ui/report/DayReport';
import { StoryScene } from './ui/story/StoryScene';
import { storyView } from './ui/story/storyView';
import { TalkSheet } from './ui/talk/TalkSheet';
import { Scene } from './world/Scene';

/** Walking controls only make sense when Pak Darmo is free and no menu covers the village. */
function useFreeRoam(): boolean {
  const free = useGameStore((s) => s.sim.player.activity === 'free');
  const clear = useUiStore((s) => s.overlay === 'none' && s.report === null && s.levelUp === null);
  const story = useGameStore((s) => storyView(s.sim) !== null);
  return free && clear && !story;
}

export function App(): JSX.Element {
  usePauseWhenHidden();
  usePauseForMenus();
  useDayReport();
  useTalk();
  useKeyboard();
  useLevelUp();
  const roam = useFreeRoam();
  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <Scene />
      <TopBar />
      <Toasts />
      <SalePops />
      {roam && <Joystick />}
      {roam && <ActionButton />}
      <FloodCard />
      <RestOverlay />
      <AwayOverlay />
      <FishingOverlay />
      <CounterView />
      <Phone />
      <PriceEditor />
      <FoodSheet />
      <SideJobSheet />
      <TalkSheet />
      <LevelSheet />
      <CelenganSheet />
      <LandlordSheet />
      <DayReport />
      <LevelUp />
      <StoryScene />
      <DevOverlay />
    </div>
  );
}
