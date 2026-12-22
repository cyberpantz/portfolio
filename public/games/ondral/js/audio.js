// Music. If music/manifest.json exists the game plays those stems (see stems.js). Without it, this built-in synth plays:
// a live dubstep band: 140 BPM half-time, E minor pentatonic, with a triplet "desert blues" guitar.
// The wobble bass and the guitar share the same triplet grid, which is what glues the two styles together.
// One bar = 48 ticks: a 16th note is 3 ticks, an eighth-note triplet is 4.
import { StemPlayer } from './stems.js';
export const BPM = 140;
const TICK = 60 / BPM / 12, BAR = TICK * 48;
const E1 = 41.203, st = n => Math.pow(2, n / 12);
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

// Bass patterns: [length in 16ths, semitones above E, wobbles per beat, voice]. w = wobble, g = growl, s = sub only, r = rest
const BASS = {
  hub: [[[6, 0, 2, 'w'], [2, 0, 0, 'r'], [4, 0, 3, 'w'], [4, -2, 1, 'w']], [[6, 0, 2, 'w'], [2, 3, 4, 'g'], [8, 3, 1, 'w']]],
  motel: [[[4, 0, 1, 'w'], [4, 0, 3, 'w'], [4, 0, 2, 'g'], [2, 3, 4, 'w'], [2, 5, 4, 'w']], [[8, -2, 1.5, 'w'], [4, 0, 3, 'w'], [4, 0, 6, 'g']]],
  archive: [[[2, 0, 2, 'g'], [2, 0, 0, 'r'], [2, 0, 2, 'g'], [2, 0, 0, 'r'], [8, 0, 3, 'w']], [[3, 3, 4, 'w'], [3, 3, 4, 'w'], [2, 0, 2, 'g'], [8, -2, 2, 'w']]],
  dune: [[[8, 0, 1.5, 'w'], [8, 0, 3, 'w']], [[8, 3, 1.5, 'w'], [4, 5, 3, 'w'], [4, 3, 3, 'g']], [[8, 0, 1.5, 'w'], [8, -2, 3, 'w']], [[8, 0, 3, 'w'], [8, 0, 0, 'r']]],
  oasis: [[[16, 0, 1, 'w']], [[12, 5, .5, 'w'], [4, 3, 3, 'w']], [[16, 0, 1.5, 'w']], [[8, -2, 1, 'w'], [8, 0, 0, 's']]],
  temple: [[[4, 0, 1, 'g'], [4, 0, 3, 'g'], [2, 0, 4, 'g'], [2, 0, 0, 'r'], [4, 12, 6, 'g']], [[4, 0, 2, 'g'], [4, 3, 3, 'w'], [8, -2, 1.5, 'g']]],
  drop: [[[4, 0, 2, 'g'], [4, 0, 3, 'w'], [4, 3, 4, 'g'], [4, 0, 1, 'w']], [[2, 5, 4, 'g'], [2, 5, 0, 'r'], [4, 3, 3, 'w'], [8, 0, 2, 'g']], [[4, 0, 2, 'g'], [4, 0, 3, 'w'], [4, 7, 6, 'g'], [4, 5, 3, 'w']], [[8, -2, 1.5, 'g'], [8, 0, 3, 'w']]],
};
// Guitar riffs on the triplet grid (12 slots per bar). Semitones above E3, null = rest, 'h' suffix = hammer-on from the note below.
const _ = null;
const RIFF = [
  [12, _, 15, '17h', _, 15, 12, _, 10, 12, _, _], [12, _, 15, '17h', _, 19, 17, 15, _, 12, _, 10],
  [7, _, 10, 12, _, 10, 7, _, 5, '7h', _, _], [3, _, 5, '7h', _, 5, 3, 0, _, 0, _, _],
];
const LEAD = [
  [19, _, _, _, _, _, 17, '19h', _, 15, _, 12], [_, _, _, 12, 15, 17, '19h', _, _, _, _, _],
  [22, _, _, 19, _, 17, 15, _, '17h', _, _, _], [15, 12, _, 10, '12h', _, _, _, _, _, _, _],
];
const VOICE = [[0, 24, 7, 10], [24, 20, 12, 10], [48, 36, 7, 5], [96, 20, 10, 12], [116, 20, 15, 12], [140, 44, 7, 7]]; // [tick in 4 bars, length, note, glide-to]

export class Music {
  constructor(ctx, out) {
    this.ctx = ctx; this.layers = {}; this.room = 'hub'; this.events = []; this.bar = 0; this.tick = 0; this.section = 'break'; this.finale = false;
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    this.master = g(.62);
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 2048; this.analyser.smoothingTimeConstant = .55;
    const clip = ctx.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27)); } clip.curve = cv; this.master.connect(lim); lim.connect(clip); clip.connect(this.analyser); this.volume = g(.8, out || ctx.destination); this.analyser.connect(this.volume);
    this.muffle = ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 300; this.muffle.Q.value = .8; this.gate = ctx.createBiquadFilter(); this.gate.type = 'lowpass'; this.gate.frequency.value = 20000; this.gateG = g(1, this.master); this.gate.connect(this.gateG); this.muffle.connect(this.gate);
    { const d = ctx.createDelay(.1), o = ctx.createOscillator(); d.delayTime.value = .024; o.frequency.value = .42; this.woozyDepth = g(0, d.delayTime); o.connect(this.woozyDepth); o.start(); this.woozyMix = g(0, this.master); this.gateG.connect(d); d.connect(this.woozyMix); } // a drunken, seasick chorus
    this.synth = g(1, this.muffle); this.duck = g(1, this.synth);
    this.dry = g(1, this.synth);
    const rev = ctx.createConvolver(); rev.buffer = this.impulse(2.8); this.rev = g(1, rev); this.revOut = g(.55, this.duck); rev.connect(this.revOut);
    const sfxRev = ctx.createConvolver(); sfxRev.buffer = rev.buffer; const sr = g(.5, this.master); sfxRev.connect(sr); this.sfxOut = g(.9, this.master); this.sfxOut.connect(sfxRev);
    const dl = ctx.createDelay(1), fb = g(.38); dl.delayTime.value = TICK * 8; dl.connect(fb); fb.connect(dl); dl.connect(this.duck); this.echo = g(.4, dl); this.gFn = g;
    this.makeSamples(); this.makeBass();
    this.next = ctx.currentTime + .08; this.t0 = this.next; this.count = 0; this.hold = true; // silent until we know whether there are stems
  }
  impulse(len) {
    const r = this.ctx.sampleRate, n = r * len | 0, b = this.ctx.createBuffer(2, n, r);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((rnd() * 2 - 1) - lp) * (.75 - .6 * t); d[i] = lp * Math.pow(1 - t, 3.2); } }
    return b;
  }
  buf(len, fn) { const r = this.ctx.sampleRate, n = r * len | 0, b = this.ctx.createBuffer(1, n, r), d = b.getChannelData(0); fn(d, r, n); for (let i = 0; i < 200; i++) d[n - 1 - i] *= i / 200; return b; }
  makeSamples() {
    const T = Math.PI * 2, sat = Math.tanh, noise = () => rnd() * 2 - 1, S = this.S = {};
    S.kick = this.buf(.5, (d, r, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r; p += T * (46 + 190 * Math.exp(-t * 42)) / r; d[i] = sat(Math.sin(p) * 2.6 * Math.exp(-t * 6.5)) * .95 + noise() * .35 * Math.exp(-t * 420); } });
    S.snare = this.buf(.55, (d, r, n) => { let p = 0, h = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / r, x = noise(); l += (x - l) * .55; h += (l - h) * .09; p += T * (188 + 120 * Math.exp(-t * 60)) / r; d[i] = sat((Math.sin(p) * 1.5 * Math.exp(-t * 15) + (l - h) * (1.5 * Math.exp(-t * 13) + .35 * Math.exp(-t * 5))) * 1.5) * .85; } });
    S.clap = this.buf(.25, (d, r, n) => { let h = 0; for (let i = 0; i < n; i++) { const t = i / r, x = noise(); h += (x - h) * .25; let e = 0; for (const o of [0, .011, .021]) if (t >= o) e = Math.exp(-(t - o) * (o === .021 ? 26 : 160)); d[i] = (x - h) * e * .6; } });
    const hat = (len, k) => this.buf(len, (d, r, n) => { let h = 0; for (let i = 0; i < n; i++) { const x = noise(); h += (x - h) * .7; d[i] = (x - h) * Math.exp(-i / r * k) * 1.1; } });
    S.hat = hat(.07, 75); S.open = hat(.3, 14); S.shaker = this.buf(.1, (d, r, n) => { let h = 0; for (let i = 0; i < n; i++) { const t = i / r, x = noise(); h += (x - h) * .5; d[i] = (x - h) * Math.sin(Math.PI * Math.min(1, t / .1)) * .5; } });
    // Calabash: a deep gourd thump, a mid tone, and a finger slap.
    const gourd = (f, k, sl) => this.buf(.45, (d, r, n) => { let p = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / r; p += T * (f + f * .5 * Math.exp(-t * 50)) / r; l += (noise() - l) * .35; d[i] = sat((Math.sin(p) + .3 * Math.sin(p * 2.42)) * Math.exp(-t * k) * 1.5 + l * sl * Math.exp(-t * 90)) * .8; } });
    S.calLow = gourd(82, 9, .5); S.calMid = gourd(205, 17, .7); S.calSlap = gourd(410, 38, 2);
    S.riser = this.buf(BAR * 2, (d, r, n) => { let l = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / n, f = .02 + .5 * t * t; const x = noise(); l += f * (x - l - b * .5); b += f * l; d[i] = (l * .9) * t * t; } });
    S.boom = this.buf(2.2, (d, r, n) => { let p = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / r; p += T * (30 + 60 * Math.exp(-t * 3)) / r; l += (noise() - l) * .2 * Math.exp(-t * 1.5); d[i] = sat(Math.sin(p) * 1.6 * Math.exp(-t * 1.6) + l * 1.4 * Math.exp(-t * 3)); } });
    // Plucked string (Karplus-Strong) through a small-amp style overdrive.
    S.gtr = {}; for (let k = 0; k <= 36; k += 3) S.gtr[k] = this.buf(1.7, (d, r, n) => {
      const f = 164.81 * st(k), N = r / f, L = Math.floor(N), fr = N - L, z = new Float32Array(L + 1); let q = 0; for (let i = 0; i <= L; i++) { q += (noise() - q) * .55; z[i] = q; }
      let ix = 0, last = 0, dc = 0; for (let i = 0; i < n; i++) { const a = z[ix], b = z[(ix + 1) % (L + 1)], y = a * (1 - fr) + b * fr; const v = (y * .52 + last * .48) * .9975; last = y; z[ix] = v; ix = (ix + 1) % (L + 1); const o = sat(y * 5.5 + .15) - .149; dc += (o - dc) * .002; d[i] = (o - dc) * .5 * Math.min(1, i / 40); }
    });
  }
  play(b, t, v = 1, { rate = 1, to = this.dry, send = 0, echo = 0, pan = 0, slide, stop } = {}) {
    const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; t = Math.max(t, this.ctx.currentTime);
    if (slide) { s.playbackRate.setValueAtTime(rate * st(slide), t); s.playbackRate.setValueAtTime(rate * st(slide), t + .045); s.playbackRate.linearRampToValueAtTime(rate, t + .07); }
    const g = this.gFn(v); s.connect(g); let o = g; if (pan) { o = this.ctx.createStereoPanner(); o.pan.value = pan; g.connect(o); }
    o.connect(to); if (send) o.connect(this.gFn(send, this.rev)); if (echo) o.connect(this.gFn(echo, this.echo));
    s.start(t); if (stop) { g.gain.setValueAtTime(v, t + stop); g.gain.linearRampToValueAtTime(0, t + stop + .04); s.stop(t + stop + .05); }
    return s;
  }
  makeBass() {
    const c = this.ctx, g = this.gFn, curve = k => { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.tanh((i / n * 2 - 1) * k); return a; };
    const osc = (type, f, to) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
    const b = this.bass = {};
    b.subG = g(0, this.duck); b.sub = osc('sine', E1, b.subG);
    // Wobble voice: detuned saws and a square, driven, filtered, driven again.
    const pre = g(.33), sh = c.createWaveShaper(); sh.curve = curve(2.2); pre.connect(sh);
    b.lp = c.createBiquadFilter(); b.lp.type = 'lowpass'; b.lp.Q.value = 7; b.lp.frequency.value = 100; sh.connect(b.lp);
    const sh2 = c.createWaveShaper(); sh2.curve = curve(2.6); sh2.oversample = '2x'; b.lp.connect(sh2);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 75; b.wG = g(0, this.duck); sh2.connect(hp); hp.connect(b.wG);
    b.saws = [osc('sawtooth', E1 * 2, pre), osc('sawtooth', E1 * 2, pre), osc('square', E1, pre)]; b.saws[0].detune.value = 9; b.saws[1].detune.value = -11;
    // Growl voice: FM through two moving vowel formants.
    const car = g(.7), modG = b.fm = g(200); b.mod = osc('sine', E1 * 2, modG); b.car = osc('sawtooth', E1 * 2, car); modG.connect(b.car.frequency);
    const gs = c.createWaveShaper(); gs.curve = curve(3); car.connect(gs); b.gG = g(0, this.duck);
    b.f = [[4, 1.5], [7, 1.3], [9, .6]].map(([Q, v]) => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = Q; const o = g(v, b.gG); gs.connect(f); f.connect(o); return f; });
  }
  bassTick(t, on, tick, seg) {
    const b = this.bass, set = (p, v, tc = .006) => p.setTargetAtTime(v, t, tc);
    if (!on || !seg || seg.type === 'r') { set(b.wG.gain, 0); set(b.gG.gain, 0); set(b.subG.gain, 0); return; }
    if (tick === seg.start) {
      const f = E1 * st(seg.n), low = seg.n >= 12 ? f / 2 : f;
      set(b.sub.frequency, low, .012); b.saws.forEach((o, i) => set(o.frequency, i === 2 ? f : f * 2, .012)); set(b.car.frequency, f * 2, .01); set(b.mod.frequency, f * (seg.rate > 3 ? 3 : 2), .01);
    }
    set(b.subG.gain, .34);
    const growl = seg.type === 'g' && this.layers.growl;
    set(b.wG.gain, seg.type === 's' ? 0 : growl ? .10 : .34); set(b.gG.gain, growl ? .62 : 0);
    const depth = this.finale ? 3600 : this.layers.growl ? 2900 : 2100;
    for (let i = 0; i < 3; i++) {
      const beat = (tick - seg.start + i / 3) / 12, l = .5 - .5 * Math.cos(beat * seg.rate * Math.PI * 2 + .4), tt = t + i * TICK / 3;
      b.lp.frequency.setTargetAtTime(95 + depth * l * l, tt, .005);
      b.f[0].frequency.setTargetAtTime(260 + 560 * l, tt, .006); b.f[1].frequency.setTargetAtTime(750 + 1500 * l * l, tt, .006); b.f[2].frequency.setTargetAtTime(2500 + 700 * l, tt, .006);
      b.fm.gain.setTargetAtTime(60 + 420 * l, tt, .006);
    }
  }
  gtr(n, t, v, o = {}) { if (o.to === this.sfxOut) n += this.tr || 0; const k = Math.max(0, Math.min(36, Math.round(n / 3) * 3)); return this.play(this.S.gtr[k], t, v, { rate: st(n - k), ...o }); }
  pluck(spec, t, v, o) { if (spec === null) return; const h = typeof spec === 'string'; this.gtr(h ? parseInt(spec) : spec, t, v, { ...o, slide: h ? -2 : 0 }); }
  formant(t, len, n, to, v, vowel = 0) { // sung "ah / oh"
    const c = this.ctx, g = this.gFn(0), end = t + len; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setValueAtTime(v, Math.max(t + .1, end - .15)); g.gain.linearRampToValueAtTime(0, end + .12);
    const f0 = 164.81 * st(n), f1 = 164.81 * st(to), lfo = c.createOscillator(), lg = this.gFn(0); lfo.frequency.value = 5.4; lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f0 * .014, t + len * .7);
    const bus = this.gFn(.5), os = [-7, 6].map(d => { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(f0 * st(-1), t); o.frequency.exponentialRampToValueAtTime(f0, t + .07); o.frequency.setValueAtTime(f0, t + len * .6); o.frequency.exponentialRampToValueAtTime(f1, t + len * .72); lg.connect(o.frequency); o.connect(bus); return o; });
    (vowel ? [[430, 1.2], [800, .7], [2500, .12]] : [[760, 1.2], [1180, .8], [2700, .22]]).forEach(([f, a]) => { const q = c.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 6; const o = this.gFn(a, g); bus.connect(q); q.connect(o); });
    g.connect(this.duck); g.connect(this.gFn(.8, this.rev)); g.connect(this.gFn(.5, this.echo)); for (const o of [...os, lfo]) { o.start(t); o.stop(end + .2); }
  }
  theremin(t, len, n, to) {
    const c = this.ctx, o = c.createOscillator(), l = c.createOscillator(), lg = this.gFn(7), g = this.gFn(0); l.frequency.value = 6; l.connect(lg); lg.connect(o.frequency);
    o.frequency.setValueAtTime(329.63 * st(n), t); o.frequency.exponentialRampToValueAtTime(329.63 * st(to), t + len * .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.055, t + len * .3); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(this.duck); g.connect(this.gFn(1.4, this.rev)); for (const x of [o, l]) { x.start(t); x.stop(t + len + .05); }
  }
  // Loads a song, or swaps to another one while the game runs. The beat count carries on, so beat puzzles never stall.
  async loadStems(base, cue) {
    const id = this.songId = (this.songId || 0) + 1;
    const r = await fetch(base + 'manifest.json'); if (!r.ok) throw new Error('no stems'); const man = await r.json(), s = new StemPlayer(this.ctx, this.gate, man, base);
    this.tr = ((['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(man.key) - 4 + 18) % 12) - 6; // tune the game's own sounds to the song
    s.mix(this.layers, this.room); const old = this.stems, want = this.pending || cue; await s.start(want ? man.cues[want] ?? 0 : 0, () => old ? Math.ceil(old.beat / 8 + .1) * 8 : 0); if (id !== this.songId) { s.stop(); return false; } this.pending = null; this.stems = s; old?.stop(); this.events = []; this.trackFor(this.room); this.setMuffle(); return true;
  }
  // Skip straight to a two-bar build and then the drop. Called whenever a new stem is found.
  buildUp(cue = 'finale') { this.stems ? this.stems.jump(this.stems.man.cues[cue]) : (this.jump = 14, this.pending = cue); }
  pullEvents(now) { const q = this.stems ? this.stems.events : this.events, r = []; while (q[0] && q[0].t <= now) r.push(q.shift()); return r; }
  sectionOf(b) { return b < 8 ? 'break' : b < 14 ? 'build' : b < 16 ? 'roll' : 'drop'; }
  tickAt(t) {
    const { S, layers: L } = this, ev = type => this.events.push({ t, type });
    if (this.tick === 0) {
      if (this.jump !== undefined) { this.bar = this.jump; this.jump = undefined; }
      this.section = this.sectionOf(this.bar); this.events.push({ t, type: 'section', v: this.section, bar: this.bar });
      if (this.section !== 'drop') { if (this.bar === 14) this.play(S.riser, t, .5, { send: .3 }); }
      else if (this.bar === 16) { this.play(S.boom, t, .8, { send: .2 }); ev('drop'); }
      if (this.section === 'break' && this.bar % 2 === 0) { const p = [[7, 12], [10, 7], [12, 15], [5, 7]][this.bar / 2]; this.theremin(t, BAR * 1.7, p[0], p[1]); }
    }
    const k = this.tick, s16 = k % 3 === 0 ? k / 3 : -1, tri = k % 4 === 0 ? k / 4 : -1, sec = this.section, drop = sec === 'drop', bar = this.bar, F = this.finale;
    const kick = v => { this.play(S.kick, t, v); ev('kick'); this.duck.gain.setTargetAtTime(.32, t, .004); this.duck.gain.setTargetAtTime(1, t + .07, .07); };
    // Drums
    if (sec === 'break') { if (s16 === 0 && bar % 2 === 0) kick(.55); }
    else if (sec === 'build') { if (s16 === 0 || s16 === 8) kick(.7); if (s16 === 8) { this.play(S.clap, t, .4, { send: .5 }); ev('snare'); } }
    else if (sec === 'roll') { const every = bar === 14 ? (k < 24 ? 12 : 6) : (k < 24 ? 3 : k < 36 ? 2 : 99); if (k % every === 0) { this.play(S.snare, t, .22 + .3 * ((bar - 14) * 48 + k) / 96, { rate: 1 + ((bar - 14) * 48 + k) / 260, send: .1 }); if (k % 12 === 0) ev('snare'); } }
    else {
      const pat = [[0, 7], [0, 10], [0, 6, 11], [0, 3, 10]][bar % 4];
      if (pat.includes(s16)) kick(s16 === 0 ? .95 : .8);
      if (s16 === 8) { this.play(S.snare, t, .85, { send: .22 }); this.play(S.clap, t, .35, { send: .2 }); ev('snare'); }
      if (bar % 8 === 7 && s16 >= 13) this.play(S.snare, t, .3, { rate: 1.2 });
      if (s16 >= 0 && s16 % 2 === 0) this.play(S.hat, t, s16 % 4 === 2 ? .22 : .12, { pan: .25 });
      if (F && s16 % 4 === 2) this.play(S.open, t, .16, { pan: -.2 });
    }
    // Calabash and hand claps: a rolling 12/8 over the half-time beat
    if (L.perc && tri >= 0 && sec !== 'roll') {
      const v = sec === 'break' ? .55 : .5, p = 'L.sM.sLsM.sM'[tri];
      if (p === 'L') this.play(S.calLow, t, v, { pan: -.15, send: .08 }); if (p === 'M') this.play(S.calMid, t, v * .8, { pan: .2, send: .12 }); if (p === 's') this.play(S.calSlap, t, v * .42, { pan: .35, send: .12 });
      this.play(S.shaker, t, tri % 3 === 0 ? .3 : .16, { pan: -.4 }); if (tri === 3 || tri === 9 || (bar % 2 && tri === 11)) this.play(S.clap, t, .2, { send: .35, pan: -.3 });
    }
    // Desert guitar: rolling riff with a low drone thumb
    if (L.guitar && tri >= 0) {
      const fill = drop && bar % 4 === 3, r = sec === 'break' ? LEAD[bar % 4] : RIFF[bar % 4];
      if (sec !== 'roll') { this.pluck(r[tri], t, drop ? (fill ? .3 : .19) : .34, { send: .22, echo: drop ? .25 : .5, pan: .18, to: this.duck }); if (tri % 3 === 0) this.gtr(0, t, drop ? .08 : .16, { stop: .3, pan: -.25, to: this.duck }); }
      else if (bar === 14) this.pluck([12, 15, 17][tri % 3], t, .2, { echo: .3, to: this.duck });
      if (F && drop && tri % 3 === 0) this.pluck(RIFF[(bar + 1) % 4][tri] === null ? null : 24 + (tri % 2 ? 0 : 3), t, .1, { echo: .5, pan: -.4, to: this.duck });
    } else if (!L.guitar && sec === 'break' && bar % 4 === 1 && (tri === 0 || tri === 3 || tri === 4)) this.gtr([12, 0, 0, 15, 17][tri], t, .22, { send: .6, echo: .6, to: this.duck });
    // Voices
    if (L.voice) {
      const pos = (bar % 4) * 48 + k;
      if (sec === 'break' || sec === 'build' || F) for (const [at, len, n, to] of VOICE) if (at === pos) this.formant(t, len * TICK, n, to, sec === 'break' ? .16 : .1);
      if (drop && k === 24 && bar % 2) { this.formant(t, .32, 0, 0, .13, 1); this.formant(t, .32, 7, 7, .1, 1); }
    }
    // Bass
    const pats = BASS[this.room] || BASS.hub, p = pats[bar % pats.length]; let seg = null, at = 0;
    for (const [len, n, rate, type] of p) { if (k >= at && k < at + len * 3) seg = { start: at, n, rate, type }; at += len * 3; }
    if (L.guitar && drop && bar % 8 === 7 && k >= 24) seg = null; // leave space for the guitar answer
    if (sec === 'build') seg = k < 36 ? { start: 0, n: [0, 0, 3, -2][bar % 4], rate: 0, type: 's' } : null;
    this.bassTick(t, drop || sec === 'build', k, seg);
    if (++this.tick === 48) { this.tick = 0; this.bar = this.bar === 31 ? 0 : this.bar + 1; }
    this.count++;
  }
  update(ahead = .14) { // call often; schedules everything due in the next moment
    if (this.stems) { this.stems.update(Math.max(.3, ahead)); return; }
    if (this.hold) return;
    const now = this.ctx.currentTime; if (this.next < now - .3) { this.t0 += now + .05 - this.next; this.next = now + .05; }
    while (this.next < now + ahead) { this.tickAt(this.next); this.next += TICK; }
  }
  get beat() { return this.stems ? this.stems.beat : Math.max(0, (this.ctx.currentTime - this.t0) / (TICK * 12)); }
  setRoom(r) { this.room = r; this.setMuffle(); this.trackFor(r); }
  setMuffle() { this.stems?.mix(this.layers, this.room); const f = this.track ? 20000 : this.layers.sub ? 20000 : this.room === 'motel' ? 850 : 330; this.muffle.frequency.setTargetAtTime(f, this.ctx.currentTime, this.layers.sub ? .25 : .8); }
  // Real tracks: loops a file and crossfades. The synth keeps counting silently so beat puzzles still work.
  async loadTrack(data, key) { this.tracks ||= {}; this.tracks[key] = await this.ctx.decodeAudioData(data); this.trackFor(this.room); }
  trackFor() {
    const b = this.tracks?.custom; const t = this.ctx.currentTime; this.stems?.bus.gain.setTargetAtTime(b ? 0 : this.stems.level, t, .3); this.synth.gain.setTargetAtTime(b || this.stems ? 0 : 1, t, .3); if (b === this.track?.buffer) return;
    if (this.track) { const o = this.track; o.g.gain.setTargetAtTime(0, t, .5); o.s.stop(t + 3); this.track = null; }
    if (b) { const g = this.gFn(0, this.muffle), s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); g.gain.setTargetAtTime(.85, t, .5); s.start(t); this.track = { buffer: b, s, g }; }
    this.setMuffle();
  }
  // ---- one-shot sounds, tuned to the music ----
  quant(ticks = 3) { if (this.stems) { const b = this.beat, q = ticks / 12; return this.ctx.currentTime + (Math.ceil(b / q + .05) * q - b) * 60 / this.stems.man.bpm; } const now = this.ctx.currentTime, n = Math.ceil((now - this.t0) / (TICK * ticks) + .05); return this.t0 + n * TICK * ticks; }
  note(i) { const n = [12, 15, 17, 19, 22, 24][i % 6]; this.gtr(n, this.quant(), .5, { to: this.sfxOut }); this.gtr(n + 7 > 36 ? 31 : n + 7, this.quant() + TICK * 3, .25, { to: this.sfxOut }); }
  stone(i, v = .55) { this.gtr([0, 7, 12, 15][i] + 12, this.ctx.currentTime, v, { to: this.sfxOut }); this.play(this.S.calLow, this.ctx.currentTime, .4, { to: this.sfxOut }); }
  sweep(f0, f1, len, type = 'sawtooth', v = .12) { const c = this.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = this.gFn(v, this.sfxOut); o.type = type; f.type = 'lowpass'; f.frequency.value = 1600; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + len); o.connect(f); f.connect(g); o.start(t); o.stop(t + len); }
  // Door sequence: the music is sucked under a filter while the lock charges, then everything slams back on a beat.
  doorTime() { const bpm = this.stems?.man.bpm || BPM, b = this.beat; return (Math.ceil(b + 3.2) - b) * 60 / bpm; }
  doorCharge(len) {
    const t = this.ctx.currentTime, f = this.gate.frequency, v = this.gateG.gain, T = t + len;
    for (const p of [f, v]) { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); } f.exponentialRampToValueAtTime(260, t + len * .8); v.linearRampToValueAtTime(.55, t + len * .8); v.linearRampToValueAtTime(.02, T - .09); f.setValueAtTime(20000, T); v.setValueAtTime(1, T);
    this.play(this.S.riser, t, 1.1, { rate: this.S.riser.duration / len, to: this.sfxOut }); this.sweep(41, 220, len, 'sawtooth', .16);
    for (let i = 0; i < 12; i++) this.play(this.S.calSlap, t + len * .82 * (i / 12), .3 + i * .03, { rate: .8 + i * .09, to: this.sfxOut });
    for (const q of [.84, .9]) this.play(this.S.clap, t + len * q, .7, { rate: .5, to: this.sfxOut });
    this.play(this.S.boom, T, 1, { to: this.sfxOut }); this.play(this.S.kick, T, 1, { rate: .8, to: this.sfxOut }); this.play(this.S.snare, T, .7, { rate: .7, to: this.sfxOut }); this.play(this.S.open, T + .02, .8, { rate: .35, to: this.sfxOut });
  }
  door() { this.sweep(55, 220, .7); this.sweep(82, 330, .7); this.play(this.S.boom, this.ctx.currentTime, .3, { rate: 1.8, to: this.sfxOut }); }
  deny() { this.sweep(98, 92, .22, 'square', .1); }
  bell() { const c = this.ctx, t = c.currentTime; for (const [m, v, d] of [[1, .16, 1.6], [2.76, .09, .9], [5.4, .05, .5], [.5, .06, 1.8]]) { const o = c.createOscillator(), g = this.gFn(v, this.sfxOut); o.frequency.value = 587.33 * m; o.connect(g); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.start(t); o.stop(t + d); } }
  firework(delay, v = 1) { const t = this.ctx.currentTime, to = this.sfxOut, pan = rnd() * 1.4 - .7; this.play(this.S.boom, t + delay, .34 * v, { rate: 1.5 + rnd() * .7, to, pan }); this.play(this.S.snare, t + delay, .2 * v, { rate: .45, to, pan }); for (let i = 0; i < 9; i++) this.play(this.S.hat, t + delay + .35 + rnd() * .9, (.1 + rnd() * .2) * v, { rate: .7 + rnd() * .8, to, pan }); }
  tipsy(k) { const t = this.ctx.currentTime; this.woozyDepth.gain.setTargetAtTime(.016 * k, t, .6); this.woozyMix.gain.setTargetAtTime(.75 * k, t, .6); this.gateG.gain.setTargetAtTime(1 - .25 * k, t, .6); }
  shake() { for (let i = 0; i < 8; i++) this.play(this.S.shaker, this.ctx.currentTime + i * .1, i % 2 ? .5 : .9, { rate: 1.3, to: this.sfxOut }); }
  clink() { const c = this.ctx, t = c.currentTime; for (const [f, v, d] of [[2349, .09, .5], [3520, .05, .35], [5274, .03, .2]]) { const o = c.createOscillator(), g = this.gFn(v, this.sfxOut); o.frequency.value = f; o.connect(g); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.start(t); o.stop(t + d); } }
  gulp() { [0, .2, .4].forEach(d => setTimeout(() => this.sweep(150, 320, .11, 'sine', .3), d * 1000)); }
  hic() { this.sweep(330, 880, .09, 'triangle', .22); }
  crunch() { for (let i = 0; i < 4; i++) this.play(this.S.shaker, this.ctx.currentTime + i * .07 + rnd() * .02, .9, { rate: .5 + rnd() * .4, to: this.sfxOut }); }
  zap() { this.sweep(1400, 60, .35, 'sawtooth', .2); }
  win() { [12, 15, 19, 24, 27, 31].forEach((n, i) => this.gtr(n, this.quant() + i * TICK * 2, .45, { to: this.sfxOut })); }
  animal(kind) {
    const c = this.ctx, call = (t, f0, f1, f2, len, F, v, buzz = 0) => {
      const o = c.createOscillator(), g = this.gFn(0, this.sfxOut), q = c.createBiquadFilter(); o.type = 'sawtooth'; q.type = 'bandpass'; q.Q.value = 2.5; q.frequency.setValueAtTime(F * .6, t); q.frequency.linearRampToValueAtTime(F, t + len * .3); q.frequency.linearRampToValueAtTime(F * .7, t + len);
      o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + len * .3); o.frequency.linearRampToValueAtTime(f2, t + len);
      if (buzz) { const l = c.createOscillator(), lg = this.gFn(f0 * .12); l.frequency.value = buzz; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .15); g.gain.setValueAtTime(v, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); o.connect(q); q.connect(g); o.start(t); o.stop(t + len + .02);
    }, t = this.quant();
    if (kind === 'cow') call(t, 110, 165, 98, 1.3, 620, .8); if (kind === 'goat') call(t, 392, 440, 330, .75, 1400, .6, 15); if (kind === 'sheep') call(t, 294, 311, 247, .8, 1000, .7, 11);
    if (kind === 'pig') [0, .17].forEach(d => call(t + d, 130, 196, 110, .14, 900, .8, 42)); if (kind === 'chicken') [0, .21, .43].forEach((d, i) => call(t + d, 520, i === 2 ? 1050 : 700, 480, i === 2 ? .3 : .09, 1900, .5));
    if (kind === 'camel') call(t, 82, 123, 73, 1.6, 480, .9, 24); if (kind === 'burp') call(t, 98, 73, 46, 1.9, 420, 1.3, 31);
  }
}
