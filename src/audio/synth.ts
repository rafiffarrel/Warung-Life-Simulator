/**
 * The Web Audio graph and the few building blocks every sound is made of
 * (brief §11): enveloped oscillators and filtered noise. Nothing is loaded
 * from files. The context is created lazily and only starts on a user gesture.
 */
import { AUDIO } from '../config/game';

export interface AudioGraph {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  readonly music: GainNode;
  readonly sfx: GainNode;
  /** Two seconds of white noise, shared by rustles, splashes and rain. */
  readonly noise: AudioBuffer;
}

export interface Volumes {
  readonly master: number;
  readonly music: number;
  readonly sfx: number;
}

let graph: AudioGraph | null = null;
let volumes: Volumes = AUDIO.defaults;

/** Silence is a tiny positive number: exponential ramps cannot reach zero. */
export const SILENT = 0.0001;

function audioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (typeof window.AudioContext === 'function') return window.AudioContext;
  const legacy = (window as unknown as { webkitAudioContext?: typeof AudioContext })
    .webkitAudioContext;
  return typeof legacy === 'function' ? legacy : null;
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // A fixed LCG keeps the noise identical on every run.
  let seed = 0x2f6b1d;
  for (let i = 0; i < data.length; i += 1) {
    seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
    data[i] = seed / 0x80000000 - 1;
  }
  return buffer;
}

function build(): AudioGraph | null {
  const Ctor = audioContextClass();
  if (!Ctor) return null;
  try {
    const ctx = new Ctor();
    const master = ctx.createGain();
    const music = ctx.createGain();
    const sfx = ctx.createGain();
    music.connect(master);
    sfx.connect(master);
    master.connect(ctx.destination);
    master.gain.value = volumes.master;
    music.gain.value = volumes.music;
    sfx.gain.value = volumes.sfx;
    return { ctx, master, music, sfx, noise: makeNoise(ctx) };
  } catch {
    return null;
  }
}

/** The graph once a gesture has unlocked it and the tab is visible, else null. */
export function runningGraph(): AudioGraph | null {
  return graph && graph.ctx.state === 'running' ? graph : null;
}

/** Creates or resumes the audio context; call from a user gesture. */
export function unlockAudio(): void {
  graph ??= build();
  if (graph && graph.ctx.state !== 'running') graph.ctx.resume().catch(() => undefined);
}

/** Pauses all sound while the tab is hidden, and picks it up again after. */
export function setAudioSuspended(suspended: boolean): void {
  if (!graph) return;
  const change = suspended ? graph.ctx.suspend() : graph.ctx.resume();
  change.catch(() => undefined);
}

export function setVolumes(next: Volumes): void {
  volumes = next;
  if (!graph) return;
  const at = graph.ctx.currentTime;
  graph.master.gain.setTargetAtTime(next.master, at, 0.05);
  graph.music.gain.setTargetAtTime(next.music, at, 0.05);
  graph.sfx.gain.setTargetAtTime(next.sfx, at, 0.05);
}

/** Attack, hold and release of a sound, in seconds. */
export interface Envelope {
  /** Absolute start time on the audio clock. */
  readonly start: number;
  readonly attack?: number;
  readonly hold?: number;
  readonly release: number;
  readonly gain: number;
}

function envelopeGain(g: AudioGraph, env: Envelope): { node: GainNode; end: number } {
  const node = g.ctx.createGain();
  const attack = env.attack ?? 0.005;
  const peak = env.start + attack;
  const fall = peak + (env.hold ?? 0);
  const end = fall + env.release;
  node.gain.setValueAtTime(SILENT, env.start);
  node.gain.exponentialRampToValueAtTime(Math.max(SILENT, env.gain), peak);
  node.gain.setValueAtTime(Math.max(SILENT, env.gain), fall);
  node.gain.exponentialRampToValueAtTime(SILENT, end);
  return { node, end };
}

export interface ToneSpec extends Envelope {
  readonly freq: number;
  /** Glides to this frequency by the end of the sound. */
  readonly to?: number;
  readonly type?: OscillatorType;
  /** Vibrato depth in cents and rate in Hz. */
  readonly vibrato?: { readonly cents: number; readonly rate: number };
}

/** One enveloped oscillator into `out`; it disconnects itself when done. */
export function tone(g: AudioGraph, out: AudioNode, spec: ToneSpec): void {
  const osc = g.ctx.createOscillator();
  osc.type = spec.type ?? 'sine';
  const { node, end } = envelopeGain(g, spec);
  osc.frequency.setValueAtTime(spec.freq, spec.start);
  if (spec.to !== undefined) osc.frequency.exponentialRampToValueAtTime(spec.to, end);
  const extras: AudioNode[] = [];
  if (spec.vibrato) {
    const lfo = g.ctx.createOscillator();
    const depth = g.ctx.createGain();
    lfo.frequency.value = spec.vibrato.rate;
    depth.gain.value = spec.vibrato.cents;
    lfo.connect(depth).connect(osc.detune);
    lfo.start(spec.start);
    lfo.stop(end + 0.05);
    extras.push(lfo, depth);
  }
  osc.connect(node).connect(out);
  osc.start(spec.start);
  osc.stop(end + 0.05);
  osc.onended = () => {
    osc.disconnect();
    node.disconnect();
    for (const extra of extras) extra.disconnect();
  };
}

export interface NoiseSpec extends Envelope {
  readonly filter: BiquadFilterType;
  readonly freq: number;
  /** Sweeps the filter to this frequency by the end. */
  readonly to?: number;
  readonly q?: number;
}

/** A burst of filtered noise into `out`. */
export function noise(g: AudioGraph, out: AudioNode, spec: NoiseSpec): void {
  const source = g.ctx.createBufferSource();
  source.buffer = g.noise;
  source.loop = true;
  const filter = g.ctx.createBiquadFilter();
  filter.type = spec.filter;
  filter.Q.value = spec.q ?? 1;
  const { node, end } = envelopeGain(g, spec);
  filter.frequency.setValueAtTime(spec.freq, spec.start);
  if (spec.to !== undefined) filter.frequency.exponentialRampToValueAtTime(spec.to, end);
  source.connect(filter).connect(node).connect(out);
  // Start somewhere different in the buffer each time so bursts do not sound identical.
  source.start(spec.start, (spec.start * 7.31) % 1.5);
  source.stop(end + 0.05);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    node.disconnect();
  };
}

/** A struck metal bar: a few inharmonic partials, the higher ones dying first. */
export function metal(
  g: AudioGraph,
  out: AudioNode,
  spec: {
    readonly freq: number;
    readonly start: number;
    readonly gain: number;
    readonly decay: number;
  },
): void {
  const partials = [
    { ratio: 1, gain: 1, decay: 1 },
    { ratio: 2.76, gain: 0.32, decay: 0.45 },
    { ratio: 5.4, gain: 0.12, decay: 0.2 },
  ];
  for (const p of partials) {
    tone(g, out, {
      freq: spec.freq * p.ratio,
      start: spec.start,
      attack: 0.003,
      release: spec.decay * p.decay,
      gain: spec.gain * p.gain,
    });
  }
}
