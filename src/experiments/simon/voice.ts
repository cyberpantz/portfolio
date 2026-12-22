/**
 * Pattern Match's own instrument. Kept apart from lib/audio/toneGenerator,
 * which Kitchen Dodgeball also uses.
 *
 * Timing callbacks fire even when sound is off: the game's flow must never
 * depend on audio.
 */
import { getVolumeEnabled } from '@/lib/audio/volumeControl';

/** C major pentatonic, so any random sequence is a melody. */
export const PAD_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const SUB_C2 = 65.41;

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;

function graph(): { ctx: AudioContext; bus: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    const master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);

    const verb = ctx.createConvolver();
    verb.buffer = impulse(ctx, 1.2);
    const wet = ctx.createGain();
    wet.gain.value = 0.18;
    verb.connect(wet).connect(master);

    bus = ctx.createGain();
    bus.connect(master);
    bus.connect(verb);
  }
  return bus ? { ctx, bus } : null;
}

function impulse(c: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}

/** Call inside a user gesture; iOS will not start audio otherwise. */
export function unlockVoice(): void {
  const g = graph();
  // iOS can also leave the context 'interrupted' after a call.
  if (g && g.ctx.state !== 'running') g.ctx.resume().catch(() => {});
}

function live() {
  if (!getVolumeEnabled()) return null;
  return graph();
}

/** A mallet-like note: two detuned voices through a closing low-pass. */
function strike(freq: number, at: number, decay: number, velocity: number, out: AudioNode, c: AudioContext) {
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 2;
  filter.frequency.setValueAtTime(4200, at);
  filter.frequency.exponentialRampToValueAtTime(600, at + decay);

  const amp = c.createGain();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(velocity, at + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  filter.connect(amp).connect(out);

  for (const [type, detune, level] of [['triangle', 0, 0.7], ['sine', 6, 0.5]] as const) {
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    const g = c.createGain();
    g.gain.value = level;
    osc.connect(g).connect(filter);
    osc.start(at);
    osc.stop(at + decay + 0.05);
  }
}

/** Returns the note's audible length in ms, for timing the pad's fade. */
export function playPad(index: number, opts: { duration?: number; velocity?: number } = {}): number {
  const duration = opts.duration ?? 0.9;
  const g = live();
  if (g) strike(PAD_NOTES[index], g.ctx.currentTime, duration, opts.velocity ?? 0.5, g.bus, g.ctx);
  return duration * 1000;
}

export function playWrong(): void {
  const g = live();
  if (!g) return;
  const { ctx: c, bus: out } = g;
  const t = c.currentTime;

  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(90, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.25);
  const amp = c.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(0.9, t + 0.003);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(amp).connect(out);
  osc.start(t);
  osc.stop(t + 0.32);

  const noise = c.createBufferSource();
  const nb = c.createBuffer(1, Math.floor(c.sampleRate * 0.04), c.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noise.buffer = nb;
  const nf = c.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 900;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.35, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  noise.connect(nf).connect(ng).connect(out);
  noise.start(t);
}

export const WIN_STEP_MS = 110;

/**
 * The player's sequence as a fast run, then a chord on its notes.
 * onStep(i) fires in time with each note, sound or no sound; onChord
 * fires with the chord. Returns ms until the chord has rung out.
 */
export function playWinRun(
  sequence: number[],
  level: 1 | 2 | 3,
  onStep: (i: number) => void,
  onChord?: () => void,
): { total: number; cancel: () => void } {
  const timers: number[] = [];
  const base = live();
  // The run gets its own gain so leaving the takeover can silence notes
  // already booked on the audio clock; clearing timers alone cannot.
  const runGain = base ? base.ctx.createGain() : null;
  if (base && runGain) runGain.connect(base.bus);
  const g = base && runGain ? { ctx: base.ctx, bus: runGain } : null;
  const lead = 0.05;
  const chordAt = sequence.length * WIN_STEP_MS + 140;
  const tail = level === 3 ? 3.2 : level === 2 ? 2.4 : 1.8;

  sequence.forEach((pad, i) => {
    const ms = i * WIN_STEP_MS;
    if (g) strike(PAD_NOTES[pad], g.ctx.currentTime + lead + ms / 1000, 0.5, 0.42, g.bus, g.ctx);
    timers.push(window.setTimeout(() => onStep(i), lead * 1000 + ms));
  });

  if (g) {
    const t = g.ctx.currentTime + lead + chordAt / 1000;
    const distinct = [...new Set(sequence)].sort((a, b) => a - b).map((p) => PAD_NOTES[p]);
    const notes = level === 1 ? [PAD_NOTES[0], PAD_NOTES[3], PAD_NOTES[5]] : [PAD_NOTES[0], ...distinct, PAD_NOTES[5]];
    const v = 0.38 / Math.sqrt(notes.length);
    for (const f of new Set(notes)) strike(f, t, tail, v, g.bus, g.ctx);
    if (level >= 2) strike(PAD_NOTES[0] / 2, t, tail, 0.3, g.bus, g.ctx);
    if (level === 3) {
      const sub = g.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = SUB_C2;
      const sg = g.ctx.createGain();
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.exponentialRampToValueAtTime(0.6, t + 0.02);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + tail);
      sub.connect(sg).connect(g.bus);
      sub.start(t);
      sub.stop(t + tail + 0.05);
    }
  }
  if (onChord) timers.push(window.setTimeout(onChord, lead * 1000 + chordAt));

  return {
    total: lead * 1000 + chordAt + tail * 1000,
    cancel: () => {
      timers.forEach(clearTimeout);
      if (g && runGain) {
        const now = g.ctx.currentTime;
        runGain.gain.cancelScheduledValues(now);
        runGain.gain.setTargetAtTime(0, now, 0.02);
        window.setTimeout(() => runGain.disconnect(), 150);
      }
    },
  };
}

/** True once a gesture has started audio. Lets hover sounds stay silent until then. */
export function voiceReady(): boolean {
  return !!ctx && ctx.state === 'running' && getVolumeEnabled();
}
