/**
 * Save slots in Web Storage (plan §4.6): `wk:save:auto`, `wk:save:1..3`, and
 * the settings under their own key (D-26). Every call survives a blocked or
 * full storage: reads come back empty and writes report failure.
 */
import { walletTotal, type Rupiah } from '../sim/money';
import { migrate } from './migrate';
import type { SaveFile } from './schema';

export type SlotId = 'auto' | 1 | 2 | 3;
export type ManualSlot = Exclude<SlotId, 'auto'>;

export const MANUAL_SLOTS: readonly ManualSlot[] = [1, 2, 3];
export const SLOT_IDS: readonly SlotId[] = ['auto', ...MANUAL_SLOTS];
export const SETTINGS_KEY = 'wk:settings';

export const slotKey = (slot: SlotId): string => `wk:save:${slot}`;

/** The parts of Web Storage the save layer uses, so tests can pass a map. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The browser's localStorage, or null where it is blocked (private modes, sandboxed frames). */
export function browserStore(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export type SlotRead =
  | { readonly kind: 'empty' }
  | { readonly kind: 'broken' }
  | { readonly kind: 'ok'; readonly file: SaveFile };

/** Reads, parses, migrates and validates one slot. */
export function readSlot(slot: SlotId, store: KeyValueStore | null = browserStore()): SlotRead {
  const text = readText(slotKey(slot), store);
  if (text === null) return { kind: 'empty' };
  const file = migrate(parseJson(text));
  return file ? { kind: 'ok', file } : { kind: 'broken' };
}

export function writeSlot(
  slot: SlotId,
  file: SaveFile,
  store: KeyValueStore | null = browserStore(),
): boolean {
  return writeText(slotKey(slot), JSON.stringify(file), store);
}

export function clearSlot(slot: SlotId, store: KeyValueStore | null = browserStore()): void {
  try {
    store?.removeItem(slotKey(slot));
  } catch {
    return;
  }
}

export interface SlotEntry {
  readonly slot: SlotId;
  readonly read: SlotRead;
}

export const listSlots = (store: KeyValueStore | null = browserStore()): SlotEntry[] =>
  SLOT_IDS.map((slot) => ({ slot, read: readSlot(slot, store) }));

/** The save written most recently, for "Lanjutkan". */
export function latestSave(
  entries: readonly SlotEntry[],
): { readonly slot: SlotId; readonly file: SaveFile } | null {
  let best: { slot: SlotId; file: SaveFile } | null = null;
  for (const { slot, read } of entries) {
    if (read.kind !== 'ok') continue;
    if (!best || Date.parse(read.file.updatedAt) > Date.parse(best.file.updatedAt)) {
      best = { slot, file: read.file };
    }
  }
  return best;
}

export interface SaveSummary {
  readonly day: number;
  readonly money: Rupiah;
  readonly level: number;
  readonly updatedAt: string;
}

export function summarize(file: SaveFile): SaveSummary {
  const { state } = file;
  return {
    day: state.clock.day,
    money: walletTotal(state.wallet),
    level: state.progression.level,
    updatedAt: file.updatedAt,
  };
}

/** Parsed JSON under a key, or null when missing or unreadable. */
export function readJson(key: string, store: KeyValueStore | null = browserStore()): unknown {
  const text = readText(key, store);
  return text === null ? null : parseJson(text);
}

export function writeJson(
  key: string,
  value: unknown,
  store: KeyValueStore | null = browserStore(),
): boolean {
  return writeText(key, JSON.stringify(value), store);
}

function readText(key: string, store: KeyValueStore | null): string | null {
  try {
    return store ? store.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeText(key: string, text: string, store: KeyValueStore | null): boolean {
  if (!store) return false;
  try {
    store.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
