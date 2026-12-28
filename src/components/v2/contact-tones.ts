// The contact menu's sounds: short plucks on a pentatonic scale. Browsers hold
// audio until the visitor has clicked or typed something, so hovering is silent
// until then.
import { getVolumeEnabled } from '../../lib/audio/volumeControl';

const NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];

let ctx: AudioContext | null = null;
let out: GainNode | null = null;

/** Call inside a click or key press. */
export function wakeTones(): void {
  if (!getVolumeEnabled() || typeof AudioContext === 'undefined') return;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.16;
    out.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

/** One pluck. `after` is in ms. */
export function pluck(step: number, { after = 0, level = 1, length = 0.28 } = {}): void {
  if (!ctx || !out || ctx.state === 'closed' || !getVolumeEnabled()) return;
  // A tone asked for while audio is still held would otherwise pile up and play later.
  if (ctx.state !== 'running' && after === 0) return;
  const at = ctx.currentTime + 0.005 + after / 1000;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(level, at + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  amp.connect(out);
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  const pitch = NOTES[step % NOTES.length];
  osc.frequency.value = pitch;
  osc.connect(amp);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

export function run(steps: number[], { start = 0, gap = 80, level = 0.7 } = {}): void {
  steps.forEach((s, i) => pluck(s, { after: start + i * gap + 1, level, length: 0.34 }));
}
