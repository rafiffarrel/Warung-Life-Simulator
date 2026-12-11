import type { JSX } from 'react';
import { usePauseWhenHidden } from './ui/hooks/usePauseWhenHidden';
import { Toasts } from './ui/hud/Toasts';
import { TopBar } from './ui/hud/TopBar';
import { Scene } from './world/Scene';

export function App(): JSX.Element {
  usePauseWhenHidden();
  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <Scene />
      <TopBar />
      <Toasts />
    </div>
  );
}
