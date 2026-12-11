/** Where each confetti piece flies: a fixed, even spread (no randomness, so it renders the same every time). */

export interface ConfettiPiece {
  /** Sideways travel by the end, in px. */
  readonly x: number;
  /** Height of the arc's top (negative is up), in px. */
  readonly peak: number;
  /** Where it has fallen to by the end, in px below the start. */
  readonly fall: number;
  /** Turns over the flight, in degrees. */
  readonly spin: number;
  readonly delayMs: number;
  readonly color: string;
  readonly round: boolean;
}

/** Palette colours (terracotta, sun, teal, paddy, cream). */
export const CONFETTI_COLORS = ['#e08a63', '#f2b632', '#5fb8b2', '#a3cf72', '#f4e9d4'] as const;

const GOLDEN_ANGLE = 137.508;

/** Spreads the pieces around a golden-angle spiral so no two fly the same way. */
export function confettiPieces(count: number): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * GOLDEN_ANGLE * Math.PI) / 180;
    const reach = 120 + ((i * 53) % 140);
    return {
      x: Math.round(Math.cos(angle) * reach),
      peak: -Math.round(150 + Math.abs(Math.sin(angle)) * 160),
      fall: Math.round(220 + ((i * 41) % 160)),
      spin: (i % 2 === 0 ? 1 : -1) * (240 + ((i * 67) % 480)),
      delayMs: (i % 6) * 35,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? CONFETTI_COLORS[0],
      round: i % 3 === 0,
    };
  });
}
