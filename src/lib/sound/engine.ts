"use client";

/**
 * Synthesised sound palette from the Sangam sound world (docs/PLAN-v2.md §2a): no audio files.
 * yāḻ pluck (Karplus–Strong), paṟai and muracu drums, conch, bell, stylus scratch, leaf rustle.
 * The AudioContext is created lazily on the first sound, which always follows a user gesture
 * (autoplay rules). Every call is a no-op when sound is muted or Web Audio is unavailable.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = 0.7;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

export function setSoundVolume(v: number): void {
  volume = Math.min(1, Math.max(0, v));
  if (master) master.gain.value = volume;
}

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (!enabled || typeof window === "undefined") return null;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return { ctx, out: master! };
  } catch {
    return null;
  }
}

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

/** Plucked string (Karplus–Strong), rendered into a buffer: the yāḻ. */
function pluckBuffer(
  c: AudioContext,
  freq: number,
  seconds: number,
  brightness: number,
): AudioBuffer {
  const len = Math.ceil(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const out = buf.getChannelData(0);
  const period = Math.max(2, Math.round(c.sampleRate / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = ring[idx]!;
    out[i] = v;
    ring[idx] = (v * brightness + ring[next]! * (1 - brightness)) * 0.996;
    idx = next;
  }
  return buf;
}

// Notes of a pentatonic mode in the spirit of an old Tamil pann (Sa Ri Ga Pa Da), around D4.
const PANN = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];

/** Yāḻ pluck; `step` walks up the mode so consecutive correct answers rise in pitch. */
export function pluck(step = 0, gain = 0.5): void {
  const a = audio();
  if (!a) return;
  const freq = PANN[Math.abs(step) % PANN.length]!;
  const src = a.ctx.createBufferSource();
  src.buffer = pluckBuffer(a.ctx, freq, 1.6, 0.5);
  const g = a.ctx.createGain();
  g.gain.value = gain;
  src.connect(g).connect(a.out);
  src.start();
}

/** A soft rising arpeggio: a whole couplet restored. */
export function chime(): void {
  [0, 2, 4, 7].forEach((s, i) => window.setTimeout(() => pluck(s, 0.42), i * 110));
}

/** One stroke on a drum: a skin "thump" with a quick pitch drop plus a slap of noise. */
function drumHit(
  a: { ctx: AudioContext; out: GainNode },
  when: number,
  freq: number,
  gain: number,
): void {
  const osc = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq * 1.8, when);
  osc.frequency.exponentialRampToValueAtTime(freq, when + 0.08);
  g.gain.setValueAtTime(gain, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.45);
  osc.connect(g).connect(a.out);
  osc.start(when);
  osc.stop(when + 0.5);

  const n = a.ctx.createBufferSource();
  n.buffer = noiseBuffer(a.ctx, 0.08);
  const bp = a.ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1800;
  const ng = a.ctx.createGain();
  ng.gain.setValueAtTime(gain * 0.5, when);
  ng.gain.exponentialRampToValueAtTime(0.001, when + 0.07);
  n.connect(bp).connect(ng).connect(a.out);
  n.start(when);
}

/** Paṟai announcement: the rhythm "ta-ka-dhim" — used when an achievement is unlocked. */
export function parai(): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  [0, 0.14, 0.28, 0.56].forEach((d, i) =>
    drumHit(a, t + d, i === 3 ? 140 : 210, i === 3 ? 0.9 : 0.6),
  );
}

/** Muracu roll, rising: rank-up. */
export function muracu(): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  for (let i = 0; i < 12; i++) drumHit(a, t + i * 0.07, 90, 0.15 + i * 0.06);
  drumHit(a, t + 0.95, 70, 1);
}

/** Conch (சங்கு): a breathy drone with a slow swell — the day's first lesson. */
export function conch(): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.5);
  g.gain.setValueAtTime(0.35, t + 1.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
  const lp = a.ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1400;
  g.connect(lp).connect(a.out);
  for (const [f, type] of [
    [196, "sawtooth"],
    [196.8, "triangle"],
    [392, "sine"],
  ] as const) {
    const o = a.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f * 0.97, t);
    o.frequency.linearRampToValueAtTime(f, t + 0.4);
    o.connect(g);
    o.start(t);
    o.stop(t + 2.1);
  }
}

/** Small bronze bell: inharmonic partials with long decay — a leaf lit gold. */
export function bell(): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  for (const [ratio, amp, decay] of [
    [1, 0.4, 2.2],
    [2.76, 0.18, 1.4],
    [5.4, 0.1, 0.9],
    [8.93, 0.05, 0.5],
  ] as const) {
    const o = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    o.frequency.value = 880 * ratio;
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(a.out);
    o.start(t);
    o.stop(t + decay);
  }
}

function filteredNoise(
  seconds: number,
  type: BiquadFilterType,
  freq: number,
  gain: number,
  q = 1,
): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const n = a.ctx.createBufferSource();
  n.buffer = noiseBuffer(a.ctx, seconds);
  const f = a.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + seconds * 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  n.connect(f).connect(g).connect(a.out);
  n.start(t);
}

/** Stylus incising the leaf. */
export function scratch(): void {
  filteredNoise(0.16, "bandpass", 3200, 0.25, 4);
}

/** A palm leaf turning. */
export function rustle(): void {
  filteredNoise(0.35, "highpass", 2500, 0.12);
}

/** A gentle "not quite": a muted low pluck, never harsh. */
export function thud(): void {
  const a = audio();
  if (!a) return;
  const src = a.ctx.createBufferSource();
  src.buffer = pluckBuffer(a.ctx, 146.83, 0.5, 0.2);
  const g = a.ctx.createGain();
  g.gain.value = 0.35;
  src.connect(g).connect(a.out);
  src.start();
}
