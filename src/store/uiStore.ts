import { create } from 'zustand';

/** Interface-only state that the simulation never sees. */
export interface UiStore {
  /** Interactable id the player is standing next to, if any. */
  readonly focus: string | null;
  /** Developer overlay (draw calls, fps, position) visible. */
  readonly debug: boolean;
  readonly setFocus: (focus: string | null) => void;
  readonly toggleDebug: () => void;
}

/** The developer overlay is available in dev builds, or in production with `?debug` in the URL. */
export function debugAllowed(
  dev: boolean = import.meta.env.DEV,
  search: string = window.location.search,
): boolean {
  return dev || new URLSearchParams(search).has('debug');
}

const startsInDebug = (): boolean =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');

export const useUiStore = create<UiStore>()((set) => ({
  focus: null,
  debug: startsInDebug(),
  setFocus: (focus) => set((s) => (s.focus === focus ? s : { focus })),
  toggleDebug: () => set((s) => ({ debug: !s.debug })),
}));
