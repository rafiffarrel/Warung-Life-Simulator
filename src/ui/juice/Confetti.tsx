import type { CSSProperties, JSX } from 'react';
import { JUICE } from '../../config/game';
import { confettiPieces } from './confetti';

type PieceStyle = CSSProperties & Record<`--${string}`, string>;

const PIECES = confettiPieces(JUICE.confettiPieces);

/** A one-off burst of paper bits from the middle of the screen; hidden under reduced motion. */
export function Confetti(): JSX.Element {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
      aria-hidden
      data-testid="confetti"
    >
      {PIECES.map((piece, i) => {
        const style: PieceStyle = {
          backgroundColor: piece.color,
          animationDelay: `${piece.delayMs}ms`,
          '--x': `${piece.x}px`,
          '--peak': `${piece.peak}px`,
          '--fall': `${piece.fall}px`,
          '--spin': `${piece.spin}deg`,
        };
        return (
          <span
            key={i}
            className={`absolute left-1/2 top-[42%] block animate-confetti ${piece.round ? 'h-3 w-3 rounded-full' : 'h-4 w-2.5 rounded-sm'}`}
            style={style}
          />
        );
      })}
    </div>
  );
}
