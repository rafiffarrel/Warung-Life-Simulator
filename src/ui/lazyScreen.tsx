/**
 * Code-split screens (brief §12, M8): the 3D game, phone apps, mini-games and
 * story scenes load on first use. Unlike `React.lazy` alone, a screen that has
 * been preloaded renders straight away, without a frame of fallback.
 */
import { Suspense, lazy, type ComponentType, type JSX, type ReactNode } from 'react';

export interface LazyScreen<P extends object> {
  (props: P): JSX.Element;
  /** Starts loading the screen's code; resolves once it can render without waiting. */
  readonly preload: () => Promise<void>;
}

const preloaders: (() => Promise<void>)[] = [];

export function lazyScreen<P extends object>(
  load: () => Promise<ComponentType<P>>,
  fallback: ReactNode = null,
): LazyScreen<P> {
  let loaded: ComponentType<P> | null = null;
  let pending: Promise<ComponentType<P>> | null = null;
  const fetchScreen = (): Promise<ComponentType<P>> => {
    pending ??= load().then(
      (component) => {
        loaded = component;
        return component;
      },
      (error: unknown) => {
        pending = null;
        throw error;
      },
    );
    return pending;
  };
  // The deferred part only ever sees `{ args }`, so its props type stays concrete.
  const Deferred = lazy(async () => {
    const Component = await fetchScreen();
    return { default: ({ args }: { readonly args: P }) => <Component {...args} /> };
  });

  function Screen(props: P): JSX.Element {
    const Component = loaded;
    return (
      <Suspense fallback={fallback}>
        {Component ? <Component {...props} /> : <Deferred args={props} />}
      </Suspense>
    );
  }
  const preload = async (): Promise<void> => {
    await fetchScreen();
  };
  preloaders.push(preload);
  return Object.assign(Screen, { preload });
}

/**
 * Loads every lazy screen, including those declared by the modules it loads
 * (the game declares the phone apps). A screen that fails loads again when opened.
 */
export async function preloadScreens(): Promise<void> {
  for (let done = 0; done < preloaders.length;) {
    const batch = preloaders.slice(done);
    done = preloaders.length;
    await Promise.all(batch.map((preload) => preload().catch(() => undefined)));
  }
}

/** Runs `task` when the browser is idle (or soon, where idle callbacks are missing). */
export function whenIdle(task: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout: 4000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, 1200);
  return () => window.clearTimeout(id);
}
