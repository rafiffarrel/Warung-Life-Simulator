import { lazyScreen } from '../lazyScreen';
import { LoadingScreen } from './LoadingScreen';

/** The 3D game and its HUD: three.js and the village load only when a game starts. */
export const GameScreen = lazyScreen(
  () => import('../../Game').then((m) => m.Game),
  <LoadingScreen />,
);
