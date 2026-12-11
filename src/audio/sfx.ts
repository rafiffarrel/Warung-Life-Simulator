/**
 * Every sound effect as a small recipe of tones and noise (brief §11). The
 * prayer-time cue is a bedug drum and a soft gong, never a voice (D-12).
 */
import { metal, noise, runningGraph, SILENT, tone, type AudioGraph } from './synth';

export const SFX_IDS = [
  'coin',
  'kresek',
  'drawer',
  'qris',
  'honk',
  'rooster',
  'bedug',
  'meow',
  'levelUp',
  'bell',
  'splash',
  'tap',
  'success',
  'shutter',
] as const;
export type SfxId = (typeof SFX_IDS)[number];

type Recipe = (g: AudioGraph, out: AudioNode, t: number) => void;

const RECIPES: Readonly<Record<SfxId, Recipe>> = {
  coin: (g, out, t) => {
    tone(g, out, { freq: 2637, start: t, release: 0.14, gain: 0.16 });
    tone(g, out, { freq: 3951, start: t + 0.05, release: 0.22, gain: 0.12 });
  },
  kresek: (g, out, t) => {
    const bursts = [0, 0.035, 0.08, 0.12, 0.17, 0.21];
    bursts.forEach((at, i) => {
      noise(g, out, {
        start: t + at,
        filter: 'bandpass',
        freq: 3200 + (i % 3) * 900,
        q: 1.4,
        release: 0.05,
        gain: 0.18 - i * 0.015,
      });
    });
  },
  drawer: (g, out, t) => {
    noise(g, out, { start: t, filter: 'lowpass', freq: 500, release: 0.12, gain: 0.3 });
    metal(g, out, { freq: 1568, start: t + 0.09, gain: 0.12, decay: 0.6 });
    metal(g, out, { freq: 2093, start: t + 0.09, gain: 0.09, decay: 0.5 });
  },
  qris: (g, out, t) => {
    tone(g, out, { freq: 1760, type: 'square', start: t, hold: 0.06, release: 0.02, gain: 0.05 });
    tone(g, out, {
      freq: 2349,
      type: 'square',
      start: t + 0.12,
      hold: 0.09,
      release: 0.03,
      gain: 0.05,
    });
  },
  honk: (g, out, t) => {
    for (const at of [0, 0.22]) {
      for (const freq of [415, 523]) {
        tone(g, out, {
          freq,
          type: 'sawtooth',
          start: t + at,
          attack: 0.01,
          hold: 0.12,
          release: 0.05,
          gain: 0.035,
        });
      }
    }
  },
  rooster: (g, out, t) => {
    const contour: readonly [number, number, number][] = [
      [0, 520, 760],
      [0.18, 760, 690],
      [0.34, 700, 980],
      [0.62, 980, 560],
    ];
    for (const [at, from, to] of contour) {
      tone(g, out, {
        freq: from,
        to,
        type: 'sawtooth',
        start: t + at,
        attack: 0.03,
        hold: 0.08,
        release: 0.12,
        gain: 0.025,
      });
    }
  },
  bedug: (g, out, t) => {
    const hits = [0, 0.9, 1.6, 2.1, 2.45, 2.7];
    hits.forEach((at, i) => {
      const gain = i < 2 ? 0.32 : 0.24;
      tone(g, out, { freq: 92, to: 58, start: t + at, release: 0.9, gain });
      noise(g, out, { start: t + at, filter: 'lowpass', freq: 220, release: 0.12, gain: 0.2 });
    });
    gong(g, out, t + 3.4, 0.12);
  },
  meow: (g, out, t) => {
    tone(g, out, {
      freq: 520,
      to: 430,
      type: 'triangle',
      start: t,
      attack: 0.06,
      hold: 0.12,
      release: 0.25,
      gain: 0.08,
      vibrato: { cents: 40, rate: 7 },
    });
    tone(g, out, { freq: 690, to: 560, start: t + 0.02, attack: 0.05, release: 0.3, gain: 0.04 });
  },
  levelUp: (g, out, t) => {
    const notes = [587, 622, 784, 880, 932, 1175];
    notes.forEach((freq, i) => metal(g, out, { freq, start: t + i * 0.11, gain: 0.1, decay: 0.8 }));
    for (const freq of [587, 880, 1175]) {
      metal(g, out, { freq, start: t + notes.length * 0.11, gain: 0.08, decay: 1.6 });
    }
  },
  bell: (g, out, t) => {
    metal(g, out, { freq: 1480, start: t, gain: 0.12, decay: 0.7 });
    metal(g, out, { freq: 1480, start: t + 0.18, gain: 0.09, decay: 0.9 });
  },
  splash: (g, out, t) => {
    noise(g, out, {
      start: t,
      filter: 'bandpass',
      freq: 1800,
      to: 350,
      q: 0.8,
      attack: 0.01,
      release: 0.35,
      gain: 0.3,
    });
    tone(g, out, { freq: 300, to: 120, start: t, release: 0.15, gain: 0.08 });
  },
  tap: (g, out, t) => {
    tone(g, out, { freq: 880, to: 620, start: t, release: 0.06, gain: 0.08 });
  },
  success: (g, out, t) => {
    metal(g, out, { freq: 784, start: t, gain: 0.1, decay: 0.6 });
    metal(g, out, { freq: 1175, start: t + 0.12, gain: 0.1, decay: 0.9 });
  },
  shutter: (g, out, t) => {
    for (let i = 0; i < 9; i += 1) {
      noise(g, out, {
        start: t + i * 0.06,
        filter: 'bandpass',
        freq: 500 + i * 70,
        q: 2,
        release: 0.05,
        gain: 0.12,
      });
    }
  },
};

/** The deep, slow gong that closes the bedug and each music cycle. */
export function gong(g: AudioGraph, out: AudioNode, start: number, gain: number): void {
  for (const detune of [-1.2, 1.2]) {
    tone(g, out, { freq: 73.4 + detune, start, attack: 0.02, release: 4, gain: gain / 2 });
  }
  tone(g, out, { freq: 110.5, start, attack: 0.02, release: 2.4, gain: gain / 4 });
}

/** Plays an effect now, if audio is unlocked. */
export function playSfx(id: SfxId): void {
  const g = runningGraph();
  if (!g) return;
  RECIPES[id](g, g.sfx, g.ctx.currentTime + 0.01);
}

interface RainLoop {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
}

let rain: RainLoop | null = null;

/** Sets the steady rain hiss; 0 lets it fade out. */
export function setRain(level: number): void {
  const g = runningGraph();
  if (!g) return;
  if (!rain && level > 0) {
    const source = g.ctx.createBufferSource();
    source.buffer = g.noise;
    source.loop = true;
    const low = g.ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 2600;
    const high = g.ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 380;
    const gain = g.ctx.createGain();
    gain.gain.value = SILENT;
    source.connect(low).connect(high).connect(gain).connect(g.sfx);
    source.start();
    rain = { source, gain };
  }
  rain?.gain.gain.setTargetAtTime(Math.max(SILENT, level), g.ctx.currentTime, 1.2);
}
