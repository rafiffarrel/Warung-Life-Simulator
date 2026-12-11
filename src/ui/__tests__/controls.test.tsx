// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INPUT } from '../../config/game';
import { id } from '../../i18n/id';
import type { SimEvent } from '../../sim/events';
import { createInitialState } from '../../sim/state';
import { simEvents, useGameStore } from '../../store/gameStore';
import { debugAllowed, useUiStore } from '../../store/uiStore';
import { inputState } from '../../world/input';
import { perfStats } from '../../world/perfStats';
import { playerView } from '../../world/playerView';
import { useKeyboard } from '../hooks/useKeyboard';
import { ActionButton } from '../hud/ActionButton';
import { DevOverlay } from '../hud/DevOverlay';
import { Joystick } from '../hud/Joystick';

function collectToasts(): { keys: string[]; off: () => void } {
  const keys: string[] = [];
  const off = simEvents.on('toast', (event: Extract<SimEvent, { type: 'toast' }>) =>
    keys.push(event.key),
  );
  return { keys, off };
}

beforeEach(() => {
  useGameStore.setState({ sim: createInitialState(1), pauseReasons: [] });
  useUiStore.setState({ focus: null, debug: false });
});

afterEach(() => {
  cleanup();
  inputState.keys.clear();
  inputState.joystick = { x: 0, z: 0 };
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('ActionButton', () => {
  it('stays hidden when nothing is in reach', () => {
    render(<ActionButton />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers Tidur next to the bed and sends the sleep request', () => {
    const toasts = collectToasts();
    useUiStore.getState().setFocus('darmoBed');
    render(<ActionButton />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(id.action.bed) }));
    expect(toasts.keys).toEqual(['toast.sleepTooEarly']);
    toasts.off();
  });

  it('ends the day when used in the evening', () => {
    useGameStore.setState((s) => ({ sim: { ...s.sim, clock: { ...s.sim.clock, t: 20 * 3600 } } }));
    useUiStore.getState().setFocus('darmoBed');
    render(<ActionButton />);
    fireEvent.click(screen.getByRole('button'));
    expect(useGameStore.getState().sim.clock.day).toBe(2);
  });

  it('ignores an unknown focus id', () => {
    useUiStore.getState().setFocus('ghost');
    render(<ActionButton />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Joystick', () => {
  it('only appears on touch screens', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query !== '(pointer: coarse)' }));
    render(<Joystick />);
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('turns a drag into movement and stops on release', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)' }));
    render(<Joystick />);
    const stick = screen.getByRole('group', { name: id.controls.joystick });
    const r = INPUT.joystickRadius;
    stick.getBoundingClientRect = () => new DOMRect(0, 0, r * 2, r * 2);
    stick.setPointerCapture = vi.fn();
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: r, clientY: r });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: r * 2, clientY: r });
    expect(inputState.joystick.x).toBeCloseTo(1);
    fireEvent.pointerMove(stick, { pointerId: 2, clientX: r, clientY: 0 });
    expect(inputState.joystick.z).toBe(0);
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(inputState.joystick).toEqual({ x: 0, z: 0 });
  });
});

describe('useKeyboard', () => {
  it('holds movement keys while pressed', () => {
    renderHook(() => useKeyboard());
    fireEvent.keyDown(window, { code: 'KeyW' });
    expect(inputState.keys.has('KeyW')).toBe(true);
    fireEvent.keyUp(window, { code: 'KeyW' });
    expect(inputState.keys.size).toBe(0);
  });

  it('lets go of every key when the window loses focus', () => {
    renderHook(() => useKeyboard());
    fireEvent.keyDown(window, { code: 'KeyA' });
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    fireEvent.blur(window);
    expect(inputState.keys.size).toBe(0);
  });

  it('uses the focused object with E, once per press', () => {
    const toasts = collectToasts();
    useUiStore.getState().setFocus('darmoBed');
    renderHook(() => useKeyboard());
    fireEvent.keyDown(window, { code: 'KeyE' });
    fireEvent.keyDown(window, { code: 'KeyE', repeat: true });
    expect(toasts.keys).toHaveLength(1);
    toasts.off();
  });

  it('ignores shortcuts with modifier keys', () => {
    renderHook(() => useKeyboard());
    fireEvent.keyDown(window, { code: 'KeyW', ctrlKey: true });
    expect(inputState.keys.size).toBe(0);
  });

  it('toggles the developer overlay with the backtick key in dev builds', () => {
    renderHook(() => useKeyboard());
    fireEvent.keyDown(window, { code: 'Backquote' });
    expect(useUiStore.getState().debug).toBe(true);
  });
});

describe('DevOverlay', () => {
  it('is hidden unless debug is on', () => {
    render(<DevOverlay />);
    expect(screen.queryByTestId('dev-overlay')).toBeNull();
  });

  it('shows renderer numbers and the player position, refreshing as they change', () => {
    vi.useFakeTimers();
    perfStats.calls = 12;
    playerView.x = -33.4;
    playerView.z = 20.6;
    useUiStore.setState({ debug: true });
    render(<DevOverlay />);
    const overlay = screen.getByTestId('dev-overlay');
    expect(overlay.textContent).toContain(id.dev.calls);
    expect(overlay.textContent).toContain('12 / 150');
    expect(overlay.textContent).toContain('-33.4, 20.6');
    perfStats.calls = 151;
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(overlay.textContent).toContain('151 / 150 (lewat batas)');
  });
});

describe('uiStore', () => {
  it('does not notify when the focus stays the same', () => {
    const listener = vi.fn();
    const off = useUiStore.subscribe(listener);
    useUiStore.getState().setFocus(null);
    expect(listener).not.toHaveBeenCalled();
    useUiStore.getState().setFocus('darmoBed');
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });

  it('allows the overlay in dev builds or with ?debug', () => {
    expect(debugAllowed(true, '')).toBe(true);
    expect(debugAllowed(false, '?debug')).toBe(true);
    expect(debugAllowed(false, '?seed=1')).toBe(false);
  });
});
