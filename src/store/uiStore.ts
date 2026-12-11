import { create } from 'zustand';
import type { DayReport } from '../sim/state';

export type PhoneApp = 'home' | 'belanja' | 'bukuKas';
export type Overlay = 'none' | 'phone' | 'prices';

export interface ShownReport {
  readonly report: DayReport;
  readonly dozedOff: boolean;
}

/** Interface-only state that the simulation never sees. */
export interface UiStore {
  /** Interactable id the player is standing next to, if any. */
  readonly focus: string | null;
  /** Developer overlay (draw calls, fps, position) visible. */
  readonly debug: boolean;
  readonly overlay: Overlay;
  readonly phoneApp: PhoneApp;
  /** End-of-day report waiting to be read. */
  readonly report: ShownReport | null;
  readonly setFocus: (focus: string | null) => void;
  readonly toggleDebug: () => void;
  readonly openPhone: (app?: PhoneApp) => void;
  readonly openPrices: () => void;
  readonly closeOverlay: () => void;
  readonly showReport: (report: ShownReport | null) => void;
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
  overlay: 'none',
  phoneApp: 'home',
  report: null,
  setFocus: (focus) => set((s) => (s.focus === focus ? s : { focus })),
  toggleDebug: () => set((s) => ({ debug: !s.debug })),
  openPhone: (app = 'home') => set({ overlay: 'phone', phoneApp: app }),
  openPrices: () => set({ overlay: 'prices' }),
  closeOverlay: () => set({ overlay: 'none' }),
  showReport: (report) => set({ report }),
}));
