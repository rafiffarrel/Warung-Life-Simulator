import type { GameState } from '../../sim/state';

/** Which full-screen story card is due: a semester scene, the ending, or none. */
export type StoryView = 'beat' | 'ending' | null;

export function storyView(state: GameState): StoryView {
  if (state.story.pending) return 'beat';
  if (state.won && !state.story.endingSeen) return 'ending';
  return null;
}
