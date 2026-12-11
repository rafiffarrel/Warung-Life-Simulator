import { create } from 'zustand';
import type { NpcId } from '../content/npcs';
import type { TextKey } from '../i18n';
import type { DayEndCause } from '../sim/events';
import type { DayReport } from '../sim/state';

export type PhoneApp = 'home' | 'belanja' | 'bukuKas' | 'bukuUtang';
export type Overlay = 'none' | 'phone' | 'prices' | 'talk' | 'food';

export interface ShownReport {
  readonly report: DayReport;
  readonly cause: DayEndCause;
}

/** One line in a chat: what a resident said, or what Pak Darmo answered. */
export interface TalkLine {
  readonly from: 'npc' | 'darmo';
  readonly key: TextKey;
}

/** The chat sheet: who, the node it opened on, and everything said so far. */
export interface TalkView {
  readonly npcId: NpcId;
  readonly nodeId: string;
  readonly lines: readonly TalkLine[];
  readonly giving: boolean;
}

/** Interface-only state that the simulation never sees. */
export interface UiStore {
  /** Focus id of what the player is standing next to: a place id, `npc:<id>` or `cat`. */
  readonly focus: string | null;
  /** Developer overlay (draw calls, fps, position) visible. */
  readonly debug: boolean;
  readonly overlay: Overlay;
  readonly phoneApp: PhoneApp;
  readonly talk: TalkView | null;
  /** End-of-day report waiting to be read. */
  readonly report: ShownReport | null;
  readonly setFocus: (focus: string | null) => void;
  readonly toggleDebug: () => void;
  readonly openPhone: (app?: PhoneApp) => void;
  readonly openPrices: () => void;
  readonly openFood: () => void;
  readonly openTalk: (npcId: NpcId, nodeId: string, line: TextKey) => void;
  readonly addTalkLine: (line: TalkLine) => void;
  readonly setGiving: (giving: boolean) => void;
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
  talk: null,
  report: null,
  setFocus: (focus) => set((s) => (s.focus === focus ? s : { focus })),
  toggleDebug: () => set((s) => ({ debug: !s.debug })),
  openPhone: (app = 'home') => set({ overlay: 'phone', phoneApp: app, talk: null }),
  openPrices: () => set({ overlay: 'prices', talk: null }),
  openFood: () => set({ overlay: 'food', talk: null }),
  openTalk: (npcId, nodeId, line) =>
    set({
      overlay: 'talk',
      talk: { npcId, nodeId, lines: [{ from: 'npc', key: line }], giving: false },
    }),
  addTalkLine: (line) =>
    set((s) => (s.talk ? { talk: { ...s.talk, lines: [...s.talk.lines, line] } } : s)),
  setGiving: (giving) => set((s) => (s.talk ? { talk: { ...s.talk, giving } } : s)),
  closeOverlay: () => set({ overlay: 'none', talk: null }),
  showReport: (report) => set({ report }),
}));
