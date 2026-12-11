import type { JSX } from 'react';
import { useKeyboard } from './ui/hooks/useKeyboard';
import { usePauseWhenHidden } from './ui/hooks/usePauseWhenHidden';
import { ActionButton } from './ui/hud/ActionButton';
import { DevOverlay } from './ui/hud/DevOverlay';
import { Joystick } from './ui/hud/Joystick';
import { Toasts } from './ui/hud/Toasts';
import { TopBar } from './ui/hud/TopBar';
import { Scene } from './world/Scene';

export function App(): JSX.Element {
  usePauseWhenHidden();
  useKeyboard();
  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <Scene />
      <TopBar />
      <Toasts />
      <Joystick />
      <ActionButton />
      <DevOverlay />
    </div>
  );
}
