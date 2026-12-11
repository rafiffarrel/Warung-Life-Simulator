import { describe, expect, it } from 'vitest';
import { AUDIO } from '../../config/game';
import { defaultSettings, parseSettings } from '../settings';

describe('settings', () => {
  it('defaults to medium graphics on touch screens and high elsewhere', () => {
    expect(defaultSettings(true)).toEqual({
      ...AUDIO.defaults,
      textSpeed: 'normal',
      graphics: 'medium',
    });
    expect(defaultSettings(false).graphics).toBe('high');
  });

  it('keeps valid stored values', () => {
    const stored = { master: 0.3, music: 0, sfx: 1, textSpeed: 'fast', graphics: 'low' };
    expect(parseSettings(stored, defaultSettings(false))).toEqual(stored);
  });

  it('clamps volumes and drops unknown or broken values', () => {
    const fallback = defaultSettings(false);
    expect(
      parseSettings(
        { master: 4, music: -1, sfx: 'keras', textSpeed: 'kilat', graphics: 'ultra', extra: 1 },
        fallback,
      ),
    ).toEqual({ ...fallback, master: 1, music: 0 });
    expect(parseSettings(null, fallback)).toBe(fallback);
    expect(parseSettings('loud', fallback)).toBe(fallback);
  });
});
