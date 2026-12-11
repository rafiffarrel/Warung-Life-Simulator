/**
 * Background music (brief §11): a gentle loop inspired by Sundanese degung,
 * composed in code. A skeleton melody (balungan) on the saron is elaborated
 * by the bonang, punctuated by the kenong and closed by a gong every cycle,
 * with a kendang pulse by day and a suling floating over the evening.
 */
import { MUSIC } from '../config/game';
import { gong } from './sfx';
import { metal, noise, runningGraph, tone, type AudioGraph } from './synth';

/** A five-tone scale in semitones above the base, close to the degung tuning. */
export const DEGUNG_STEPS = [0, 1, 5, 7, 8] as const;
const BASE_HZ = 293.66;

/** Frequency of a scale degree; every five degrees is an octave, negatives go below. */
export function degreeHz(degree: number): number {
  const n = DEGUNG_STEPS.length;
  const octave = Math.floor(degree / n);
  const step = DEGUNG_STEPS[degree - octave * n] ?? 0;
  return BASE_HZ * 2 ** (octave + step / 12);
}

/** One skeleton melody per gong cycle, each ending on the gong tone. */
export const BALUNGAN: readonly (readonly number[])[] = [
  [2, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 0],
  [3, 4, 5, 4, 3, 2, 3, 1, 2, 1, 0, -1, 0, 1, 2, 0],
  [0, -1, 0, 1, 2, 1, 2, 3, 4, 3, 2, 1, 2, 3, 1, 0],
  [4, 3, 2, 3, 1, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 0],
];

export type Voice = 'saron' | 'bonang' | 'kenong' | 'gong' | 'kendang' | 'suling';
export type Mood = 'day' | 'night';

export interface NoteEvent {
  /** Beat inside the cycle; halves are off-beats. */
  readonly beat: number;
  readonly voice: Voice;
  /** Scale degree; for the kendang 0 is the low stroke and 1 the high one. */
  readonly degree: number;
  /** Length in beats (only the suling holds its notes). */
  readonly beats: number;
}

/** Evening and night get the slower, sparser variation. */
export const moodAt = (minuteOfDay: number): Mood =>
  minuteOfDay >= MUSIC.nightFromMinute || minuteOfDay < MUSIC.nightToMinute ? 'night' : 'day';

/** Every note of one gong cycle, in time order. */
export function cycleNotes(cycle: number, mood: Mood): NoteEvent[] {
  const count = BALUNGAN.length;
  const melody = BALUNGAN[cycle % count] ?? [];
  const next = BALUNGAN[(cycle + 1) % count] ?? [];
  const events: NoteEvent[] = [];
  melody.forEach((degree, beat) => {
    events.push({ beat, voice: 'saron', degree, beats: 1 });
    if (mood === 'day' || beat % 2 === 0) {
      const following = melody[beat + 1] ?? next[0] ?? degree;
      events.push({ beat, voice: 'bonang', degree: degree + 5, beats: 0.5 });
      events.push({ beat: beat + 0.5, voice: 'bonang', degree: following + 5, beats: 0.5 });
    }
    if (beat % 4 === 3 && beat !== MUSIC.beatsPerCycle - 1) {
      events.push({ beat, voice: 'kenong', degree: degree - 5, beats: 2 });
    }
    if (mood === 'day' && beat % 4 === 0)
      events.push({ beat, voice: 'kendang', degree: 0, beats: 0.5 });
    if (mood === 'day' && beat % 4 === 2) {
      events.push({ beat: beat + 0.5, voice: 'kendang', degree: 1, beats: 0.5 });
    }
  });
  events.push({ beat: MUSIC.beatsPerCycle - 1, voice: 'gong', degree: 0, beats: 4 });
  if (mood === 'night' || cycle % 2 === 1) {
    for (const beat of [0, 6, 10]) {
      events.push({ beat, voice: 'suling', degree: (melody[beat + 2] ?? 0) + 5, beats: 3 });
    }
  }
  return events.sort((a, b) => a.beat - b.beat);
}

/** Seconds per beat for the mood. */
export const beatSeconds = (mood: Mood): number =>
  60 / (MUSIC.bpm * (mood === 'night' ? MUSIC.nightTempo : 1));

function play(g: AudioGraph, note: NoteEvent, at: number, beat: number): void {
  const out = g.music;
  switch (note.voice) {
    case 'saron':
      metal(g, out, { freq: degreeHz(note.degree), start: at, gain: 0.09, decay: 1.1 });
      return;
    case 'bonang':
      metal(g, out, { freq: degreeHz(note.degree), start: at, gain: 0.045, decay: 0.55 });
      return;
    case 'kenong':
      metal(g, out, { freq: degreeHz(note.degree), start: at, gain: 0.08, decay: 1.8 });
      return;
    case 'gong':
      gong(g, out, at, 0.22);
      return;
    case 'kendang':
      if (note.degree === 0) {
        tone(g, out, { freq: 140, to: 72, start: at, release: 0.25, gain: 0.12 });
      } else {
        noise(g, out, {
          start: at,
          filter: 'bandpass',
          freq: 900,
          q: 3,
          release: 0.06,
          gain: 0.07,
        });
      }
      return;
    case 'suling':
      tone(g, out, {
        freq: degreeHz(note.degree),
        type: 'triangle',
        start: at,
        attack: 0.3,
        hold: note.beats * beat * 0.6,
        release: 0.6,
        gain: 0.03,
        vibrato: { cents: 14, rate: 5 },
      });
      return;
  }
}

export interface MusicPlayer {
  readonly start: () => void;
  readonly stop: () => void;
  readonly setMood: (mood: Mood) => void;
}

/**
 * Schedules the loop a little ahead of the audio clock, so timing stays
 * steady even when the page is busy. A new mood starts with the next cycle.
 */
export function createMusic(): MusicPlayer {
  let timer: ReturnType<typeof setInterval> | null = null;
  let mood: Mood = 'day';
  let cycle = 0;
  let cycleStart: number | null = null;
  let beat = beatSeconds(mood);
  let pending: NoteEvent[] = [];

  const begin = (now: number): void => {
    beat = beatSeconds(mood);
    cycleStart = now + 0.1;
    pending = cycleNotes(cycle, mood);
  };

  const wake = (): void => {
    const g = runningGraph();
    if (!g) return;
    const now = g.ctx.currentTime;
    if (cycleStart === null || cycleStart + MUSIC.beatsPerCycle * beat < now) begin(now);
    const horizon = now + MUSIC.lookahead;
    for (;;) {
      if (pending.length === 0) {
        cycleStart = (cycleStart ?? now) + MUSIC.beatsPerCycle * beat;
        cycle += 1;
        beat = beatSeconds(mood);
        pending = cycleNotes(cycle, mood);
      }
      const note = pending[0];
      if (!note) return;
      const at = (cycleStart ?? now) + note.beat * beat;
      if (at > horizon) return;
      pending.shift();
      if (at >= now) play(g, note, at, beat);
    }
  };

  return {
    start: () => {
      if (timer === null) timer = setInterval(wake, MUSIC.wakeMs);
    },
    stop: () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
      cycleStart = null;
    },
    setMood: (next) => {
      mood = next;
    },
  };
}
