/** Every player intent the sim understands. The UI may only change the game through these. */
export type Action = { readonly type: 'player/sleep' };

export type ActionType = Action['type'];
