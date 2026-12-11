import { create } from 'zustand';
import { defaultSettings, parseSettings, type Settings } from '../save/settings';
import { readJson, SETTINGS_KEY, writeJson } from '../save/storage';

export interface SettingsStore {
  readonly settings: Settings;
  /** Changes some settings and stores them right away. */
  readonly update: (patch: Partial<Settings>) => void;
}

const coarsePointer = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

/** Stored settings, or the defaults for this device. */
export const loadSettings = (): Settings =>
  parseSettings(readJson(SETTINGS_KEY), defaultSettings(coarsePointer()));

export const useSettingsStore = create<SettingsStore>()((set, get) => ({
  settings: loadSettings(),
  update: (patch) => {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    writeJson(SETTINGS_KEY, settings);
  },
}));

/** Whether the player's system asks for less motion. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
