import type { JSX } from 'react';
import { useUiStore } from './store/uiStore';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { useAudio } from './ui/hooks/useAudio';
import { GameScreen } from './ui/screens/GameScreen';
import { Title } from './ui/screens/Title';

/** The title screen or a game, with sound throughout and a safety net for crashes. */
export function App(): JSX.Element {
  useAudio();
  const screen = useUiStore((s) => s.screen);
  return <ErrorBoundary>{screen === 'title' ? <Title /> : <GameScreen />}</ErrorBoundary>;
}
