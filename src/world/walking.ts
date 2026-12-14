/** Whether Pak Darmo counts as walking, and how long he has stood still. */
export interface WalkingState {
  readonly walking: boolean;
  readonly stillFor: number;
}

export const NOT_WALKING: WalkingState = { walking: false, stillFor: 0 };

/**
 * Walking starts the moment he moves and ends only after he has stood still for
 * `settle` seconds, so a short pause between steps doesn't flick the HUD open and shut.
 */
export function nextWalking(
  state: WalkingState,
  moving: boolean,
  dt: number,
  settle: number,
): WalkingState {
  if (moving) return { walking: true, stillFor: 0 };
  const stillFor = state.stillFor + dt;
  return { walking: state.walking && stillFor < settle, stillFor };
}
