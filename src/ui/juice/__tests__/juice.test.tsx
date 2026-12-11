// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JUICE } from '../../../config/game';
import { CONFETTI_COLORS, confettiPieces } from '../confetti';
import { Confetti } from '../Confetti';
import { countUpValue, easeOutCubic } from '../countUp';
import { useCountUp } from '../useCountUp';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const RAF = { toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] as const };

function reduceMotion(on: boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({ matches: on && query.includes('reduce'), media: query }) as MediaQueryList,
  );
}

describe('money roll', () => {
  it('eases out from start to end', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });

  it('steps in whole hundreds and lands exactly', () => {
    expect(countUpValue(900_000, 912_345, 0)).toBe(900_000);
    expect(countUpValue(900_000, 912_345, 1)).toBe(912_345);
    const mid = countUpValue(900_000, 912_345, 0.5);
    expect(mid % JUICE.countUpStep).toBe(0);
    expect(mid).toBeGreaterThan(900_000);
    expect(mid).toBeLessThan(912_345);
    expect(countUpValue(5_000, 1_000, 0.5)).toBeLessThan(5_000);
  });

  it('rolls to a new value over its duration, tinted by direction', () => {
    reduceMotion(false);
    vi.useFakeTimers({ toFake: [...RAF.toFake] });
    const { result, rerender } = renderHook(({ v }) => useCountUp(v, 600), {
      initialProps: { v: 1_000 },
    });
    expect(result.current).toEqual({ shown: 1_000, rolling: null, id: 0 });
    rerender({ v: 11_000 });
    expect(result.current.shown).toBe(1_000);
    expect(result.current.rolling).toBe('up');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.shown).toBeGreaterThan(1_000);
    expect(result.current.shown).toBeLessThan(11_000);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current).toEqual({ shown: 11_000, rolling: null, id: 1 });
    rerender({ v: 4_000 });
    expect(result.current.rolling).toBe('down');
  });

  it('jumps straight to the new value under reduced motion', () => {
    reduceMotion(true);
    const { result, rerender } = renderHook(({ v }) => useCountUp(v), {
      initialProps: { v: 1_000 },
    });
    rerender({ v: 2_500 });
    expect(result.current).toEqual({ shown: 2_500, rolling: null, id: 1 });
  });
});

describe('confetti', () => {
  it('spreads pieces every way, in palette colours, the same each time', () => {
    const pieces = confettiPieces(24);
    expect(pieces).toEqual(confettiPieces(24));
    expect(pieces.some((p) => p.x < -50)).toBe(true);
    expect(pieces.some((p) => p.x > 50)).toBe(true);
    expect(pieces.every((p) => p.peak < 0 && p.fall > 0)).toBe(true);
    expect(new Set(pieces.map((p) => p.color))).toEqual(new Set(CONFETTI_COLORS));
  });

  it('renders a decorative burst hidden from screen readers', () => {
    render(<Confetti />);
    const burst = screen.getByTestId('confetti');
    expect(burst.getAttribute('aria-hidden')).toBe('true');
    expect(burst.className).toContain('motion-reduce:hidden');
    expect(burst.children).toHaveLength(JUICE.confettiPieces);
  });
});
