/**
 * Player settings (brief §10), stored apart from the save slots (D-26).
 * Anything missing or out of range in the stored copy falls back to the default.
 */
import { AUDIO } from '../config/game';

export const TEXT_SPEEDS = ['slow', 'normal', 'fast'] as const;
export type TextSpeed = (typeof TEXT_SPEEDS)[number];

export const QUALITIES = ['low', 'medium', 'high'] as const;
export type Quality = (typeof QUALITIES)[number];

export interface Settings {
  /** Volumes, 0..1. */
  readonly master: number;
  readonly music: number;
  readonly sfx: number;
  readonly textSpeed: TextSpeed;
  readonly graphics: Quality;
}

export type VolumeKey = 'master' | 'music' | 'sfx';

/** Phones start on the medium preset to stay cool; mouse-and-keyboard machines on high. */
export function defaultSettings(coarsePointer: boolean): Settings {
  return {
    ...AUDIO.defaults,
    textSpeed: 'normal',
    graphics: coarsePointer ? 'medium' : 'high',
  };
}

const volume = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;

const oneOf = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
  options.find((option) => option === value) ?? fallback;

export function parseSettings(raw: unknown, fallback: Settings): Settings {
  if (typeof raw !== 'object' || raw === null) return fallback;
  const r = raw as Partial<Record<keyof Settings, unknown>>;
  return {
    master: volume(r.master, fallback.master),
    music: volume(r.music, fallback.music),
    sfx: volume(r.sfx, fallback.sfx),
    textSpeed: oneOf(TEXT_SPEEDS, r.textSpeed, fallback.textSpeed),
    graphics: oneOf(QUALITIES, r.graphics, fallback.graphics),
  };
}
