/**
 * The guided first day (brief §10): order stock, put it on the shelves, open,
 * serve a few customers, close and sleep. Each step waits for the player.
 */
export const TUTORIAL_STEPS = ['order', 'unpack', 'open', 'serve', 'close', 'sleep'] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];
