/**
 * The sound of /explorations: a recording for the opening, which the
 * animation keeps time with, and small synthesised sounds for the rest. Silent until someone turns
 * it on, which browsers require; the choice is kept for next time.
 */
/** Cut so that a moment in it is the same moment on the opening's clock. */
const TRACK = new URL('./opening.mp3', import.meta.url).href;
const KEY = 'fy-bench-sound';
/** A major pentatonic, so any notes that meet agree. */
const SCALE = [0, 2, 4, 7, 9];
const A3 = 220;
const note = (n: number) => A3 * 2 ** (Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5] / 12);

/** Bands an equalizer shows, evenly spaced to the ear. */
const BANDS = 28, LOWEST = 45, HIGHEST = 7000;

export interface Sound {
  /** Plays the opening's music, from `t` if it has yet to start, and says where it has got to. Null while it cannot be heard. */
  music(t: number): number | null;
  /** A small knock on wood. */
  tick(pan: number, loud?: number): void;
  /** A plucked note, `n` steps up the scale. */
  pluck(n: number, pan: number, loud?: number): void;
  /** Air moving: up in pitch or down, over `secs`. */
  whoosh(up: boolean, secs: number, loud?: number): void;
  /** Fades the music out. */
  hush(secs?: number): void;
  /** How strong each band is now, 0 to 1, low notes first. Null when nothing can be heard. */
  levels(): Float32Array | null;
  dispose(): void;
}

export function makeSound(button: HTMLButtonElement): Sound {
  let ctx: AudioContext | null = null;
  let on = false;
  let out!: GainNode, wet!: GainNode, noise!: AudioBuffer;
  let track: AudioBuffer | null = null, tape: { source: AudioBufferSourceNode; gain: GainNode; zero: number } | null = null;
  let ear!: AnalyserNode, heard!: Float32Array<ArrayBuffer>;
  const bands = new Float32Array(BANDS), peaks = new Float32Array(BANDS).fill(-52);

  function build() {
    const c = (ctx = new AudioContext());
    const limit = new DynamicsCompressorNode(c, { threshold: -14, ratio: 8, attack: 0.004, release: 0.2 });
    out = new GainNode(c, { gain: 0 });
    out.connect(limit).connect(c.destination);
    ear = new AnalyserNode(c, { fftSize: 2048, smoothingTimeConstant: 0.35 });
    heard = new Float32Array(ear.frequencyBinCount);
    out.connect(ear);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // A long hall, made from noise dying away.
    const hall = c.createBuffer(2, c.sampleRate * 3, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = hall.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2;
    }
    wet = new GainNode(c, { gain: 0.5 });
    wet.connect(new ConvolverNode(c, { buffer: hall })).connect(out);

    void fetch(TRACK).then((res) => res.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((b) => { track = b; }).catch(() => {});
    c.onstatechange = show;
  }

  /** The button says what can be heard, not what was asked for: a browser may still be holding it back. */
  function show() {
    const heard = on && ctx?.state === 'running';
    button.setAttribute('aria-pressed', String(heard));
    button.textContent = heard ? 'Sound on' : 'Sound off';
  }

  function turn(to: boolean) {
    on = to;
    if (on && !ctx) build();
    if (!ctx) return show();
    if (on) void ctx.resume();
    out.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.06);
    show();
  }

  const playing = () => on && ctx?.state === 'running';

  /** A voice that rises at once and dies away, dry and into the hall. */
  function voice(source: AudioScheduledSourceNode, through: AudioNode[], pan: number, loud: number, attack: number, fall: number, hall = 0.5) {
    const c = ctx!, t = c.currentTime, g = new GainNode(c, { gain: 0 }), p = new StereoPannerNode(c, { pan: Math.max(-1, Math.min(1, pan)) * 0.8 });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + fall);
    [...through, g, p].reduce((a, b) => a.connect(b), source as AudioNode);
    p.connect(out);
    p.connect(new GainNode(c, { gain: hall })).connect(wet);
    source.start(t);
    source.stop(t + attack + fall + 0.05);
  }

  const sound: Sound = {
    music(t) {
      if (!playing() || !track) return null;
      const now = ctx!.currentTime;
      if (tape) return now - tape.zero;
      if (t >= track.duration) return null;
      const source = new AudioBufferSourceNode(ctx!, { buffer: track }), gain = new GainNode(ctx!, { gain: 0 });
      gain.gain.setTargetAtTime(0.62, now, 0.015);
      source.connect(gain).connect(out);
      source.start(now, t);
      tape = { source, gain, zero: now - t };
      return t;
    },
    tick(pan, loud = 1) {
      if (!playing()) return;
      voice(new OscillatorNode(ctx!, { type: 'sine', frequency: 830 }), [], pan, 0.05 * loud, 0.001, 0.05, 0.3);
    },
    pluck(n, pan, loud = 1) {
      if (!playing()) return;
      const f = note(n);
      voice(new OscillatorNode(ctx!, { type: 'triangle', frequency: f }), [], pan, 0.13 * loud, 0.004, 0.9);
      voice(new OscillatorNode(ctx!, { type: 'sine', frequency: f * 3 }), [], pan, 0.03 * loud, 0.002, 0.22);
    },
    whoosh(up, secs, loud = 1) {
      if (!playing()) return;
      const t = ctx!.currentTime, band = new BiquadFilterNode(ctx!, { type: 'bandpass', frequency: up ? 220 : 2600, Q: 0.9 });
      band.frequency.exponentialRampToValueAtTime(up ? 2600 : 220, t + secs);
      voice(new AudioBufferSourceNode(ctx!, { buffer: noise, loop: true }), [band], 0, 0.2 * loud, secs * 0.6, secs * 0.6, 0.6);
    },
    hush(secs = 0.15) {
      if (!ctx || !tape) return;
      tape.gain.gain.setTargetAtTime(0, ctx.currentTime, secs);
      tape.source.stop(ctx.currentTime + secs * 8);
      tape = null;
    },
    levels() {
      if (!playing()) return null;
      ear.getFloatFrequencyData(heard);
      const bin = ctx!.sampleRate / ear.fftSize, edge = (i: number) => (LOWEST * (HIGHEST / LOWEST) ** (i / BANDS)) / bin;
      let top = -120;
      for (let i = 0; i < BANDS; i++) {
        let db = -120;
        for (let k = Math.round(edge(i)); k <= Math.max(Math.round(edge(i)), Math.round(edge(i + 1)) - 1); k++) db = Math.max(db, heard[k]);
        // High notes carry less energy than the ear gives them credit for.
        db += (26 * i) / BANDS;
        bands[i] = db;
        top = Math.max(top, db);
      }
      for (let i = 0; i < BANDS; i++) {
        const db = bands[i];
        // Against its own recent loudest, or the bass would move and nothing else; and
        // against the loudest band now, or a hit that reaches them all would be a flat block.
        peaks[i] = Math.max(-52, db, peaks[i] - 0.05);
        bands[i] = Math.max(0, 1 + (db - peaks[i]) / 26) * Math.max(0.12, 1 + (db - top) / 48);
      }
      return bands;
    },
    dispose() {
      listening.abort();
      void ctx?.close();
      ctx = null;
      on = false;
    },
  };

  const listening = new AbortController(), { signal } = listening;
  const keep = (v: boolean) => { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch {} };
  button.addEventListener('click', () => {
    const to = button.getAttribute('aria-pressed') !== 'true';
    turn(to);
    keep(to);
  }, { signal });
  // Turned on last time but held back by the browser: the first press lets it through.
  for (const e of ['pointerdown', 'keydown'] as const) window.addEventListener(e, (ev) => {
    if (on && ctx?.state === 'suspended' && !(ev.target as Element).closest?.('[data-sound]')) void ctx.resume();
  }, { signal, capture: true });
  const rest = () => { if (ctx && on) void (document.hidden ? ctx.suspend() : ctx.resume()); };
  document.addEventListener('visibilitychange', rest, { signal });
  window.addEventListener('pagehide', () => void ctx?.suspend(), { signal });
  window.addEventListener('pageshow', (e) => { if (e.persisted) rest(); }, { signal });
  try { if (localStorage.getItem(KEY) === 'on') turn(true); } catch {}
  show();
  button.hidden = false;
  return sound;
}
