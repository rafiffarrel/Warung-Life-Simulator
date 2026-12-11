import { describe, expect, it } from 'vitest';
import { MUSIC } from '../../config/game';
import { BALUNGAN, beatSeconds, cycleNotes, DEGUNG_STEPS, degreeHz, moodAt } from '../music';

describe('degung scale', () => {
  it('maps degrees to frequencies, five degrees per octave', () => {
    expect(degreeHz(0)).toBeCloseTo(293.66, 2);
    expect(degreeHz(5)).toBeCloseTo(degreeHz(0) * 2, 6);
    expect(degreeHz(-5)).toBeCloseTo(degreeHz(0) / 2, 6);
    expect(degreeHz(2)).toBeCloseTo(293.66 * 2 ** (DEGUNG_STEPS[2] / 12), 6);
    expect(degreeHz(-1)).toBeLessThan(degreeHz(0));
  });

  it('rises with every degree', () => {
    for (let d = -6; d < 12; d += 1) expect(degreeHz(d + 1)).toBeGreaterThan(degreeHz(d));
  });
});

describe('composition', () => {
  it('has full cycles that end on the gong tone', () => {
    for (const melody of BALUNGAN) {
      expect(melody).toHaveLength(MUSIC.beatsPerCycle);
      expect(melody.at(-1)).toBe(0);
    }
  });

  it('plays a saron note every beat and one gong at the end of each cycle', () => {
    const notes = cycleNotes(0, 'day');
    expect(notes.filter((n) => n.voice === 'saron')).toHaveLength(MUSIC.beatsPerCycle);
    const gongs = notes.filter((n) => n.voice === 'gong');
    expect(gongs).toEqual([{ beat: MUSIC.beatsPerCycle - 1, voice: 'gong', degree: 0, beats: 4 }]);
  });

  it('keeps notes in time order inside the cycle', () => {
    for (let cycle = 0; cycle < BALUNGAN.length * 2; cycle += 1) {
      for (const mood of ['day', 'night'] as const) {
        const beats = cycleNotes(cycle, mood).map((n) => n.beat);
        expect(beats).toEqual([...beats].sort((a, b) => a - b));
        expect(Math.max(...beats)).toBeLessThan(MUSIC.beatsPerCycle);
      }
    }
  });

  it('is gentler at night: no kendang, half the bonang, always a suling, slower', () => {
    const day = cycleNotes(0, 'day');
    const night = cycleNotes(0, 'night');
    const count = (list: typeof day, voice: string): number =>
      list.filter((n) => n.voice === voice).length;
    expect(count(day, 'kendang')).toBeGreaterThan(0);
    expect(count(night, 'kendang')).toBe(0);
    expect(count(night, 'bonang')).toBe(count(day, 'bonang') / 2);
    expect(count(day, 'suling')).toBe(0);
    expect(count(cycleNotes(1, 'day'), 'suling')).toBeGreaterThan(0);
    expect(count(night, 'suling')).toBeGreaterThan(0);
    expect(beatSeconds('night')).toBeGreaterThan(beatSeconds('day'));
  });

  it('switches to the night mood in the evening and back at dawn', () => {
    expect(moodAt(12 * 60)).toBe('day');
    expect(moodAt(MUSIC.nightFromMinute)).toBe('night');
    expect(moodAt(2 * 60)).toBe('night');
    expect(moodAt(MUSIC.nightToMinute)).toBe('day');
  });

  it('is the same music every time', () => {
    expect(cycleNotes(3, 'day')).toEqual(cycleNotes(3, 'day'));
  });
});
