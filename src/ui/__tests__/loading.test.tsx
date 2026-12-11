// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UI } from '../../config/game';
import { createInitialState } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { lazyScreen, preloadScreens, whenIdle } from '../lazyScreen';
import { LoadingPanel, LoadingScreen, WorldLoading } from '../screens/LoadingScreen';
import { SPLASH_CSS, splashHtml } from '../screens/splash';

afterEach(cleanup);

function Hello({ name }: { readonly name: string }): JSX.Element {
  return <p>Halo {name}</p>;
}

describe('lazy screens', () => {
  it('shows the fallback until the code arrives, then the screen', async () => {
    let resolve: (c: typeof Hello) => void = () => undefined;
    const Lazy = lazyScreen(() => new Promise<typeof Hello>((r) => (resolve = r)), <p>sebentar</p>);
    render(<Lazy name="Raka" />);
    expect(screen.getByText('sebentar')).toBeTruthy();
    await act(async () => {
      resolve(Hello);
      await Promise.resolve();
    });
    expect(screen.getByText('Halo Raka')).toBeTruthy();
  });

  it('renders at once, with no fallback frame, once preloaded', async () => {
    const Lazy = lazyScreen(() => Promise.resolve(Hello), <p>sebentar</p>);
    await Lazy.preload();
    render(<Lazy name="Teh Imas" />);
    expect(screen.queryByText('sebentar')).toBeNull();
    expect(screen.getByText('Halo Teh Imas')).toBeTruthy();
  });

  it('tries again after a failed load', async () => {
    const load = vi
      .fn<() => Promise<typeof Hello>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(Hello);
    const Lazy = lazyScreen(load);
    await expect(Lazy.preload()).rejects.toThrow('offline');
    await Lazy.preload();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('preloads screens declared while preloading, and shrugs off failures', async () => {
    const inner = vi.fn(() => Promise.resolve(Hello));
    lazyScreen(() => {
      lazyScreen(inner);
      return Promise.resolve(Hello);
    });
    lazyScreen(() => Promise.reject(new Error('offline')));
    await preloadScreens();
    expect(inner).toHaveBeenCalledTimes(1);
  });

  it('runs idle work later and can cancel it', () => {
    vi.useFakeTimers();
    const task = vi.fn();
    whenIdle(task);
    const cancel = whenIdle(task);
    cancel();
    vi.runAllTimers();
    expect(task).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('loading screen', () => {
  it('shows the name, a status and a tip that changes with the day', () => {
    useGameStore.setState({ sim: createInitialState(1) });
    const { unmount } = render(<LoadingScreen />);
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Warung Kampung')).toBeTruthy();
    const tip = (): string | null | undefined =>
      document.querySelector('.wk-splash-tip')?.textContent;
    const first = tip();
    unmount();
    const sim = createInitialState(1);
    useGameStore.setState({ sim: { ...sim, clock: { ...sim.clock, day: 2 } } });
    render(<LoadingScreen />);
    expect(tip()).toMatch(/^Tips: /);
    expect(tip()).not.toBe(first);
  });

  it('covers the village until its first frame, then fades away', () => {
    vi.useFakeTimers();
    useGameStore.setState({ sim: createInitialState(1) });
    const { rerender } = render(<WorldLoading ready={false} />);
    expect(screen.getByRole('status').className).not.toContain('wk-splash-out');
    rerender(<WorldLoading ready />);
    expect(screen.getByRole('status').className).toContain('wk-splash-out');
    act(() => {
      vi.advanceTimersByTime(UI.loadingFadeMs);
    });
    expect(screen.queryByRole('status')).toBeNull();
    vi.useRealTimers();
  });

  it('has a small inline version for apps and mini-games', () => {
    render(<LoadingPanel />);
    expect(screen.getByRole('status').textContent).toContain('Memuat');
  });
});

describe('first-paint splash', () => {
  it('is plain HTML with escaped text', () => {
    const html = splashHtml(
      'Warung <Kampung>',
      'Memuat & "siap"',
      '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n',
    );
    expect(html).toContain('Warung &lt;Kampung&gt;');
    expect(html).toContain('Memuat &amp; &quot;siap&quot;');
    expect(html).toContain('role="status"');
    expect(html).toContain('<svg class="wk-splash-icon" aria-hidden="true" xmlns=');
  });

  it('stays still for players who ask for reduced motion', () => {
    expect(SPLASH_CSS).toContain('prefers-reduced-motion:reduce');
  });
});
