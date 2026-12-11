// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { createInitialState } from '../sim/state';
import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../store/uiStore';
import { preloadScreens } from '../ui/lazyScreen';

vi.mock('../world/Scene', () => ({
  Scene: () => <div data-testid="scene" />,
}));

// Code-split screens render at once in tests, as they do once preloaded in the game.
beforeAll(preloadScreens);

beforeEach(() => {
  useGameStore.setState({ sim: createInitialState(1), pauseReasons: [] });
  useUiStore.setState({ screen: 'game' });
});

afterEach(cleanup);

describe('App', () => {
  it('renders the scene with the HUD showing day, date, clock and weather', () => {
    render(<App />);
    expect(screen.getByTestId('scene')).toBeTruthy();
    expect(screen.getByText('Hari ke-1')).toBeTruthy();
    expect(screen.getByText('Senin, 1 Agustus')).toBeTruthy();
    expect(screen.getByText('05:00')).toBeTruthy();
    expect(screen.getByLabelText('Cuaca: Cerah')).toBeTruthy();
  });

  it('updates the clock as the sim ticks', () => {
    render(<App />);
    act(() => {
      for (let i = 0; i < 5 * 75; i += 1) useGameStore.getState().step();
    });
    expect(screen.getByText('06:15')).toBeTruthy();
  });

  it('pauses the sim while the tab is hidden', () => {
    render(<App />);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(useGameStore.getState().pauseReasons).toEqual(['hidden']);
    hidden.mockReturnValue(false);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(useGameStore.getState().pauseReasons).toEqual([]);
  });
});
