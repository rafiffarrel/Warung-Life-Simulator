import { create } from 'zustand';
import type { NpcId } from '../content/npcs';
import type { SideJobId } from '../content/sideJobs';
import type { TextKey } from '../i18n';
import type { DayEndCause } from '../sim/events';
import type { DayReport, Vec2 } from '../sim/state';

export type PhoneApp =
  | 'home'
  | 'belanja'
  | 'bukuKas'
  | 'bukuUtang'
  | 'renovasi'
  | 'tagihan'
  | 'pesan'
  | 'misi'
  | 'peta'
  | 'hadiah'
  | 'aduLaris'
  | 'pengaturan';
/** Sheets opened from the world or the HUD rather than the phone. */
export type SheetId = 'jar' | 'landlord' | 'level';
export type Overlay = 'none' | 'phone' | 'prices' | 'talk' | 'food' | 'sideJob' | 'pause' | SheetId;

/** The title screen, or the village. */
export type Screen = 'title' | 'game';

/** What the map marks and draws a path to: a resident (who moves) or a fixed spot. */
export type MapTarget =
  | { readonly kind: 'npc'; readonly npcId: NpcId }
  | { readonly kind: 'place'; readonly pos: Vec2; readonly label: TextKey };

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
  readonly screen: Screen;
  /** Focus id of what the player is standing next to: a place id, `npc:<id>` or `cat`. */
  readonly focus: string | null;
  /** Developer overlay (draw calls, fps, position) visible. */
  readonly debug: boolean;
  /** Pak Darmo is walking, or stopped only a moment ago; the guide card folds meanwhile. */
  readonly walking: boolean;
  readonly overlay: Overlay;
  readonly phoneApp: PhoneApp;
  readonly talk: TalkView | null;
  /** End-of-day report waiting to be read. */
  readonly report: ShownReport | null;
  /** The level just reached, while its celebration is on screen. */
  readonly levelUp: number | null;
  /** Marked on the Peta app, chosen from a mission. */
  readonly tracking: MapTarget | null;
  /** The side job whose mini-game sheet is open. */
  readonly sideJob: SideJobId | null;
  readonly setScreen: (screen: Screen) => void;
  /** Closes everything game-related, for a new or loaded game. */
  readonly resetUi: () => void;
  readonly openPause: () => void;
  readonly setFocus: (focus: string | null) => void;
  readonly setWalking: (walking: boolean) => void;
  readonly toggleDebug: () => void;
  readonly openPhone: (app?: PhoneApp) => void;
  readonly openPrices: () => void;
  readonly openFood: () => void;
  readonly openSheet: (sheet: SheetId) => void;
  readonly openSideJob: (jobId: SideJobId) => void;
  readonly openTalk: (npcId: NpcId, nodeId: string, line: TextKey) => void;
  readonly addTalkLine: (line: TalkLine) => void;
  readonly setGiving: (giving: boolean) => void;
  readonly closeOverlay: () => void;
  readonly showReport: (report: ShownReport | null) => void;
  readonly showLevelUp: (level: number | null) => void;
  readonly track: (target: MapTarget | null) => void;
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

const GAME_UI = {
  focus: null,
  walking: false,
  overlay: 'none',
  phoneApp: 'home',
  talk: null,
  report: null,
  levelUp: null,
  tracking: null,
  sideJob: null,
} as const satisfies Partial<UiStore>;

export const useUiStore = create<UiStore>()((set) => ({
  ...GAME_UI,
  screen: 'title',
  debug: startsInDebug(),
  setScreen: (screen) => set({ screen }),
  resetUi: () => set(GAME_UI),
  openPause: () => set({ overlay: 'pause', talk: null }),
  setFocus: (focus) => set((s) => (s.focus === focus ? s : { focus })),
  setWalking: (walking) => set((s) => (s.walking === walking ? s : { walking })),
  toggleDebug: () => set((s) => ({ debug: !s.debug })),
  openPhone: (app = 'home') => set({ overlay: 'phone', phoneApp: app, talk: null }),
  openPrices: () => set({ overlay: 'prices', talk: null }),
  openFood: () => set({ overlay: 'food', talk: null }),
  openSheet: (sheet) => set({ overlay: sheet, talk: null }),
  openSideJob: (sideJob) => set({ overlay: 'sideJob', sideJob, talk: null }),
  openTalk: (npcId, nodeId, line) =>
    set({
      overlay: 'talk',
      talk: { npcId, nodeId, lines: [{ from: 'npc', key: line }], giving: false },
    }),
  addTalkLine: (line) =>
    set((s) => (s.talk ? { talk: { ...s.talk, lines: [...s.talk.lines, line] } } : s)),
  setGiving: (giving) => set((s) => (s.talk ? { talk: { ...s.talk, giving } } : s)),
  closeOverlay: () => set({ overlay: 'none', talk: null, sideJob: null }),
  showReport: (report) => set({ report }),
  showLevelUp: (levelUp) => set({ levelUp }),
  track: (tracking) => set({ tracking }),
}));
