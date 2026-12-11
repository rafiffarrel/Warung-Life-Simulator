// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UI } from '../../config/game';
import { id } from '../../i18n/id';
import { simEvents } from '../../store/gameStore';
import { Toasts } from '../hud/Toasts';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Toasts', () => {
  it('shows a toast from the sim and hides it after a while', () => {
    render(<Toasts />);
    act(() => simEvents.emit({ type: 'toast', key: 'toast.sleepTooEarly', tone: 'info' }));
    expect(screen.getByText(id.toast.sleepTooEarly)).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(UI.toastMs + 1);
    });
    expect(screen.queryByText(id.toast.sleepTooEarly)).toBeNull();
  });

  it('keeps only the most recent toasts', () => {
    render(<Toasts />);
    act(() => {
      for (let i = 0; i < UI.maxToasts + 2; i += 1) {
        simEvents.emit({ type: 'toast', key: 'toast.ojekLimit', tone: 'info', vars: { max: i } });
      }
    });
    expect(screen.getAllByText(/^Ojek cuma muat/)).toHaveLength(UI.maxToasts);
    expect(screen.queryByText('Ojek cuma muat 0 pak.')).toBeNull();
  });

  it('merges a repeated message into one toast with a count', () => {
    render(<Toasts />);
    act(() => {
      simEvents.emit({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' });
      simEvents.emit({ type: 'toast', key: 'toast.sleepTooEarly', tone: 'info' });
      simEvents.emit({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' });
    });
    expect(screen.getAllByText(id.toast.dozedOff)).toHaveLength(1);
    expect(screen.getByText('×2')).toBeTruthy();
    const order = screen.getAllByRole('paragraph').map((p) => p.textContent);
    expect(order).toEqual([id.toast.sleepTooEarly, `${id.toast.dozedOff}×2`]);
  });

  it('fills in variables and writes amounts as Rupiah', () => {
    render(<Toasts />);
    act(() =>
      simEvents.emit({
        type: 'toast',
        key: 'toast.exchangedMasjid',
        tone: 'good',
        vars: { amount: 50_000 },
      }),
    );
    expect(
      screen.getByText('Pengurus masjid menukar Rp 50.000 jadi uang receh. Matur nuwun!'),
    ).toBeTruthy();
  });

  it('stops listening after unmount', () => {
    const { unmount } = render(<Toasts />);
    unmount();
    expect(() =>
      simEvents.emit({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' }),
    ).not.toThrow();
  });
});
