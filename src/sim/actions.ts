import type { Vec2 } from './state';

/** Every player intent the sim understands. The UI may only change the game through these. */
export type Action =
  | { readonly type: 'player/sleep' }
  | { readonly type: 'player/setPosition'; readonly pos: Vec2; readonly facing: number };
