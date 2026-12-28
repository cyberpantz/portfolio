// The band: recorded one-shots (sounds/, see KIT) in Afro-Peruvian patterns generated live, with a warm 1970s tape finish.
// Patterns are one bar of 12/8: twelve steps, four beats of three. A groove with its own `beat` counts that many steps per beat. Bongós come first in each groove because Don Bongó
// plays them from the start; the others join in the order listed, and each belongs to one creature in the band.
// The jazz and Afrobeat levels are different: they play recorded tracks, and score.js says when each stroke in them falls.
// Strokes: capitals are strong, lower case light, "-" a soft touch, "." silence.

import { JAZZ, AFROBEAT } from './score.js';

const GROOVES = [
  { // Festejo: bright and square on the beat, with the cajón answering itself
    bongo: 'h-lh-lh-lhLL', cajon: 'B.sS.BB.sS.s', cajita: 'x..x.oo..x.o', bell: 'X.xX.xX.xX.x', quijada: 'R........x.x', conga: 't.o-.st.o-oo', clave: 'x.x..x.x..x.', palmas: 'x..x..x..x.x',
  },
  { // Landó: slow and swaying. Cajón and bell follow the traditional two-part figure
    bongo: 'h.-l.-h.-l-L', cajon: 'B.F.BB.FB.FB', bell: 'xxx.xxx.xxx.', cajita: 'x....ox..o..', conga: 't..o.-t.s.oo', quijada: 'R.....x.....', clave: 'x..x...x..x.', palmas: '..x..x..x..x',
  },
  { // Zamacueca: three against two
    bongo: 'h-hl-lh-l-L-', cajita: 'x.xo.xx.o.x.', cajon: 'B.sS.sB.S.S.', quijada: 'R..x..R.x.x.', conga: 't.oo.-t.o.s.', bell: 'X..X..X.X.X.', clave: 'x..x..x.x.x.', palmas: '...x.....x..',
  },
  { // Toro mata: a landó that has picked up its feet
    bongo: 'h.lh-lh.L-hL', bell: 'X.x.xx.x.x.x', cajon: 'B.F.BB.SB.SB', conga: 't.s.oot.s.oo', cajita: 'x.x.o.x.xo..', quijada: 'R....x...x..', clave: 'x.x..xx..x..', palmas: '..x..x..x.x.',
  },
  { // Afrobeat, Lagos in the 1970s: a real recording, one stem per player (see RECORDED). Only Don Bongó plays live, in sixteenths.
    beat: 4, bongo: 'h-l-h-lhh-l-hhl-', kit: '', bass: '', guitar: '', conga: '', organ: '', sax: '',
  },
  { // Frenchmen Street: a real recording, one stem per player (see RECORDED). Only Don Bongó plays live, sitting in on the strong eighths.
    beat: 4, bongo: 'h.l.h.l.h.l.L.l.', kit: '', bass: '', horns: '', board: '', clarinet: '',
  },
];
/**
 * The kit. Each voice lists [file prefix, number of takes, gain, playback rate, pan]. Takes alternate so no two hits in a
 * row are identical. To change a sound, drop in new files with the same names, or edit a line here.
 */
const KIT = {
  tumba: ['tumba', 4, 0.95, 1, -0.28], open: ['conga', 4, 0.9, 1, -0.12], slap: ['conga-slap', 2, 0.8, 1.12, -0.12], tick: ['conga-touch', 2, 0.8, 1, -0.2],
  cajonBass: ['cajon-bass', 4, 0.95, 1, -0.05], cajonSlap: ['cajon-slap', 4, 0.8, 1, -0.05], cajonTip: ['cajon-tip', 2, 0.7, 1, -0.05], palmas: ['palmas', 4, 0.6, 1, 0.1],
  kick: ['bombo', 2, 0.95, 1.3, 0], snare: ['snare', 2, 0.8, 1, 0.05], hatOpen: ['hat-open', 1, 0.6, 1, -0.22],
  macho: ['bongo-hi', 4, 0.8, 1, 0.26], hembra: ['bongo-lo', 4, 0.85, 1, 0.34], bombo: ['bombo', 2, 0.9, 1, 0],
  timbalHi: ['timbal', 4, 0.8, 2.1, 0.18], timbalLo: ['timbal', 4, 0.85, 1.6, 0.08],
  clave: ['clave', 3, 0.8, 1, -0.3], bellLo: ['bell-lo', 2, 0.55, 1, 0.3], bellHi: ['bell-hi', 2, 0.45, 1, 0.3],
  guiroLong: ['guiro-long', 2, 0.75, 1, -0.4], guiroShort: ['guiro-short', 3, 0.75, 1, -0.4], shakeDown: ['shaker-down', 2, 0.8, 1, 0.42], shakeUp: ['shaker-up', 2, 0.7, 1, 0.42], quijada: ['quijada', 2, 0.8, 1, 0],
};
/** Pitched instruments: [recorded MIDI note, file]. The nearest recording is retuned to the note asked for. */
const TUNED = {
  bass: { gain: 0.95, pan: -0.04, notes: [[28, 'bass-e1'], [31, 'bass-g1'], [33, 'bass-a1'], [36, 'bass-c2'], [38, 'bass-d2']] },
};
const BASS = { E: 28, G: 31, A: 33, C: 36, D: 38, e: 40 };
const LABEL = { bongo: 'Bongós', cajon: 'Cajón', quijada: 'Quijada', cajita: 'Cajita', bell: 'Cowbell', conga: 'Congas', clave: 'Claves', palmas: 'Handclaps', kit: 'Drum kit', bass: 'Electric bass', guitar: 'Electric guitar', organ: 'Organ', sax: 'Horns', board: 'Washboard', horns: 'Horns', clarinet: 'Clarinet' };
/** Recorded grooves: the score to follow, and the recording behind each part. Two horn players share one recording. */
const RECORDED = {
  4: { score: AFROBEAT, gain: 0.46, tapes: { kit: 'afro-drums', bass: 'afro-bass', guitar: 'afro-guitar', conga: 'afro-percussion', organ: 'afro-organ', sax: 'afro-horns' } },
  5: { score: JAZZ, gain: 0.5, tapes: { kit: 'jazz-drums', bass: 'jazz-bass', horns: 'jazz-horns', board: 'jazz-washboard', clarinet: 'jazz-clarinet' } },
};
const PART = { trumpet: 'horns', trombone: 'horns' };
// The score, sorted by hand so a player can look up the last and next stroke of each.
for (const { score } of Object.values(RECORDED)) score.hands = Object.fromEntries(Object.entries(score.strokes).map(([k, all]) => [k, [0, 1].map((h) => all.filter((s) => s[1] === h))]));
const BEATS = GROOVES.map((g) => { const b = g.beat || 3; delete g.beat; return b; }), at = (row, n) => row[((n % row.length) + row.length) % row.length];
/** Which hand plays each stroke, 0 or 1, so the players on screen move exactly as the parts are heard. Unlisted strokes alternate. */
const HAND = { bongo: { h: 0, l: 1, L: 1 }, cajon: { B: 0, S: 1 }, conga: { t: 0, o: 1, q: 1 }, quijada: { R: 1, x: 1 }, cajita: { x: 1, o: 0 }, bell: { X: 1, x: 1 }, clave: { x: 1 }, palmas: { x: 0 } };
const STROKES = GROOVES.map((g) => Object.fromEntries(Object.entries(g).map(([k, row]) => { let last = 1; return [k, [...row].map((c) => { if (c === '.') return null; last = HAND[k][c] ?? 1 - last; return { hand: last, soft: c === '-' || (k === 'cajon' && c === 's') }; })]; })));

const VOWELS = { oo: [320, 800], uh: [560, 1150], ah: [780, 1300], eh: [560, 1850], ee: [310, 2350] };
/** A happy laugh: n quick syllables that tumble down from pitch p. */
const giggle = (at, n, p, a, b, gap = 0.105) => Array.from({ length: n }, (_, i) => [at + i * gap, gap * 0.8, p * (1 - i * 0.045), p * (0.94 - i * 0.045), a, b, 0.8 - i * 0.05]);
/** What each visitor sounds like when it has been fed. size stretches the vowels: small animals have small mouths. */
const VOICES = {
  lion: { pitch: 1.05, size: 0.85, wobble: 22, call: [[0, 0.62, 0.75, 1.5, 'oo', 'ah', 0.9], ...giggle(0.68, 4, 1.1, 'ah', 'uh', 0.14)] }, // a purr that opens into a roar
  pelican: { pitch: 2, size: 1.1, call: [[0, 0.13, 1.0, 1.25, 'eh', 'ah', 0.8], [0.17, 0.13, 1.1, 1.35, 'eh', 'ah', 0.8], [0.34, 0.42, 1.2, 1.9, 'ah', 'ee', 0.8]] },
  cat: { gain: 1.7, pitch: 2.7, size: 1.25, wobble: 9, call: [[0, 0.5, 0.9, 1.5, 'ee', 'ah', 0.75], [0.56, 0.36, 1.35, 1.0, 'ah', 'oo', 0.65]] },
  snail: { gain: 1.9, pitch: 3.3, size: 1.35, call: [[0, 0.42, 0.7, 1.5, 'oo', 'ee', 0.65], ...giggle(0.5, 5, 1.35, 'eh', 'ee', 0.09)] },
  elephant: { gain: 1.2, pitch: 1.5, size: 0.95, wobble: 11, call: [[0, 0.16, 1.0, 1.3, 'uh', 'eh', 0.9], [0.2, 0.72, 1.45, 2.0, 'eh', 'ee', 0.95]] },
  peacock: { pitch: 2.2, size: 1.1, call: [[0, 0.3, 1.0, 1.6, 'ee', 'ah', 0.75], [0.34, 0.45, 1.2, 1.8, 'ee', 'ah', 0.75]] },
  flamingo: { pitch: 2.4, size: 1.15, call: giggle(0, 6, 1.4, 'ah', 'eh', 0.12) },
  bongo: { gain: 1.3, pitch: 0.62, size: 0.72, wobble: 19, nice: [[0, 0.22, 1.0, 1.5, 'uh', 'ah', 0.8], [0.27, 0.5, 1.5, 1.05, 'ah', 'eh', 0.8]], call: [[0, 0.5, 1.0, 1.25, 'uh', 'eh', 1], [0.58, 0.16, 1.3, 1.1, 'uh', 'ah', 0.8], [0.78, 0.6, 1.15, 0.7, 'ah', 'uh', 1]] }, // muttering under his hat
  billy: { gain: 1.2, pitch: 1.0, size: 0.9, wobble: 9, beg: [...giggle(0, 9, 1.15, 'eh', 'ah', 0.085)], burp: [[0, 0.55, 0.62, 0.42, 'uh', 'oo', 1]], call: [[0, 0.1, 0.9, 0.8, 'uh', 'uh', 0.7], [0.16, 0.1, 0.9, 0.78, 'uh', 'uh', 0.7], ...giggle(0.34, 8, 1.2, 'ah', 'eh', 0.085)] },
  nanny: { gain: 1.3, pitch: 1.7, size: 1.05, wobble: 9, beg: [...giggle(0, 8, 1.1, 'eh', 'eh', 0.08)], burp: [[0, 0.3, 0.7, 0.5, 'oo', 'uh', 0.8]], call: [...giggle(0, 5, 1.0, 'eh', 'ah', 0.08), ...giggle(0.46, 6, 1.3, 'eh', 'ee', 0.08)] },
  kid: { gain: 1.5, pitch: 2.9, size: 1.3, wobble: 10, beg: [...giggle(0, 6, 1.15, 'eh', 'ee', 0.075)], burp: [[0, 0.16, 0.9, 0.6, 'oo', 'uh', 0.8]], call: [...giggle(0, 4, 1.2, 'eh', 'ee', 0.07), ...giggle(0.34, 4, 1.4, 'eh', 'ee', 0.07)] },
  elder: { pitch: 0.72, size: 0.8, sell: Array.from({ length: 11 }, (_, i) => [i * 0.155 + (i > 5 ? 0.22 : 0), 0.13 + (i % 5 === 4 ? 0.13 : 0), [1, 1.12, 0.95, 1.2, 1.05, 0.88, 1.1, 1.25, 1, 1.15, 0.8][i], [1.08, 1, 1.1, 1.05, 0.85, 0.8, 1.2, 1.1, 1.12, 0.95, 1.3][i], ['uh', 'ah', 'eh', 'oo'][(i * 3) % 4], ['ah', 'eh', 'oo', 'uh'][(i * 5) % 4], 0.5]), call: [[0, 0.3, 1.0, 1.15, 'uh', 'ah', 0.6], ...giggle(0.42, 4, 1.05, 'eh', 'uh', 0.17)] }, // an old man, amused
};

export class Band {
  constructor() {
    this.ctx = null; this.groove = 0; this.beatSteps = 3; this.layers = 1; this.playing = false;
    this.step = 0; this.stepDur = 0.19; this.t0 = 0; this.tension = 0;
    this.score = null; this.tapes = null; this.reels = null; this.musicOn = true; this.fxOn = true; this.preload(); this.voices = 0; this.onBeat = null;
  }

  /** Must be called from a tap or key press: browsers block sound until then. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      this.master = c.createGain(); this.master.gain.value = 0.68;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16;
      this.master.connect(comp).connect(c.destination);
      this.music = c.createGain(); this.record = c.createGain(); this.fx = c.createGain(); this.wall = c.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 20000; this.wall.Q.value = 0.4; this.record.connect(this.wall).connect(this.master); // recordings are already mixed, so they skip the tape machine
      this.fx.connect(this.master);
      // The band goes through an imaginary 1970s tape machine: soft saturation, rounded top, and one faint slap echo.
      const tape = c.createWaveShaper(), top = c.createBiquadFilter(), low = c.createBiquadFilter(), echo = c.createDelay(0.5), back = c.createGain(), dull = c.createBiquadFilter();
      tape.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.7) / Math.tanh(1.7)); tape.oversample = '2x';
      top.type = 'highshelf'; top.frequency.value = 6500; top.gain.value = -5; low.type = 'lowshelf'; low.frequency.value = 140; low.gain.value = 2.5;
      echo.delayTime.value = 0.118; back.gain.value = 0.13; dull.type = 'lowpass'; dull.frequency.value = 2400;
      this.music.connect(tape).connect(low).connect(top).connect(this.master); top.connect(echo).connect(dull).connect(back).connect(this.master);
      // A small wooden room: a few early bounces, then a short tail that darkens as it fades.
      const len = Math.floor(c.sampleRate * 0.55), ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch); let y = 0;
        for (let i = 0; i < len; i++) { const k = i / len; y += (Math.random() * 2 - 1 - y) * (0.45 * (1 - k) + 0.05); d[i] = y * 0.6 * (1 - k) ** 5; }
        for (const ms of [7, 11.5, 17, 24]) d[Math.floor(((ms + ch * 1.7) / 1000) * c.sampleRate)] += 0.5 - ms * 0.015;
      }
      const room = c.createConvolver(); room.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.22;
      this.music.connect(room); this.fx.connect(room); room.connect(wet).connect(this.master);
      this.applyMix(); this.loadKit();
      setInterval(() => this.pump(), 25);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }
  get now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }
  applyMix() { if (this.ctx) { this.music.gain.value = this.musicOn ? 0.85 : 0; this.record.gain.value = this.musicOn ? 1 : 0; this.fx.gain.value = this.fxOn ? 0.95 : 0; } }

  start(groove, bpm) {
    this.stop(); this.groove = groove; this.beatSteps = BEATS[groove]; this.stepDur = 60 / bpm / this.beatSteps; this.layers = 3; this.tension = 0; this.playing = true;
    this.step = 0; this.t0 = this.now + 0.1; const rec = RECORDED[groove]; if (this.score !== (rec?.score || null)) this.tapes = null; this.score = rec?.score || null; if (!rec) return; // a decoded track is big, so it is let go
    if (!this.tapes && this.ctx) { this.t0 += 2.5; this.loadTapes(rec); } // give the track a moment to load, so everyone comes in together
  }
  stop() { this.playing = false; if (this.reels) { const t = this.ctx.currentTime; for (const { s, v } of Object.values(this.reels)) { v.gain.setTargetAtTime(0, t, 0.04); s.stop(t + 0.3); } this.reels = null; } }

  // ---- recorded tracks ----
  async loadTapes(rec) {
    try {
      const all = await Promise.all(Object.entries(rec.tapes).map(async ([k, f]) => [k, await this.ctx.decodeAudioData((await this.tape(f)).slice(0))]));
      if (this.score !== rec.score) return; this.tapes = Object.fromEntries(all); if (this.now < this.t0 - 0.1) this.t0 = this.now + 0.1; // ready early: go
    } catch (e) { console.warn('The recorded track did not load', e); }
  }
  tape(f) { return ((this.shelf ??= {})[f] ??= fetch(`sounds/${f}.mp3`).then((r) => { if (r.ok) return r.arrayBuffer(); delete this.shelf[f]; throw r.status; })); }
  /** Start every stem on the same sample, at the right place in the loop. Players who have not joined yet run silently. */
  rollTapes() {
    const c = this.ctx, { score, gain } = RECORDED[this.groove], t = Math.max(this.t0, c.currentTime + 0.05), from = score.lead + ((t - this.t0) % score.length); this.reels = {};
    for (const [k, buf] of Object.entries(this.tapes)) { const s = c.createBufferSource(), v = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = score.lead; s.loopEnd = score.lead + score.length; v.gain.value = this.joined(k) ? gain : 0; s.connect(v).connect(this.record); s.start(t, from); this.reels[k] = { s, v }; }
  }

  // ---- the clock ----
  // Programmed grooves tick evenly. A recording breathes, so its steps are laid between the beats the score marks.
  beatAt(b) { const { beats, length } = this.score, n = beats.length, lap = Math.floor(b / n); return this.t0 + lap * length + beats[b - lap * n]; }
  timeOf(n) {
    if (!this.score) return this.t0 + n * this.stepDur;
    const b = Math.floor(n / this.beatSteps), a = this.beatAt(b); return a + (this.beatAt(b + 1) - a) * (n / this.beatSteps - b);
  }
  stepAt(t) {
    if (!this.score) return (t - this.t0) / this.stepDur;
    const { beats, length } = this.score, lap = Math.floor((t - this.t0) / length), s = t - this.t0 - lap * length; let lo = 0, hi = beats.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; beats[m] <= s ? (lo = m) : (hi = m); }
    const b = lap * beats.length + lo, a = this.beatAt(b); return (b + (t - a) / (this.beatAt(b + 1) - a)) * this.beatSteps;
  }
  /** What the ear hears now, which trails the clock a little. */
  get heard() { return this.now - (this.ctx?.outputLatency || 0); }
  /** Has the music actually begun? */
  get rolling() { return this.playing && this.heard > this.t0 - 0.05; }

  /** Bring in the next instrument. Returns its name, or null when the band is complete. */
  addLayer() {
    const keys = Object.keys(GROOVES[this.groove]); if (this.layers >= keys.length) return null;
    const k = keys[this.layers++]; this.reels?.[k]?.v.gain.setTargetAtTime(RECORDED[this.groove].gain, this.ctx.currentTime, 0.05); return LABEL[k];
  }
  /** Seconds to the nearest beat, and 0..1 progress through the beat, through two beats (left foot, right foot) and through the bar. */
  beat() {
    const n = this.stepAt(this.heard) / this.beatSteps, b = Math.floor(n), part = (k) => (((n / k) % 1) + 1) % 1, phase = part(1), dur = this.score ? this.beatAt(b + 1) - this.beatAt(b) : this.stepDur * this.beatSteps;
    return { phase, pair: part(2), bar: part(4), off: Math.min(phase, 1 - phase) * dur, dur };
  }

  /** Is this player in the mix yet? */
  joined(key) { return !this.playing || Object.keys(GROOVES[this.groove]).indexOf(PART[key] || key) < this.layers; }
  /**
   * What one player is doing right now, read from the part being heard: how high each hand is (0 on the instrument,
   * 1 raised) and how freshly it struck (1 at the hit, fading to 0). Foot is the bass drum pedal, blow a horn sounding, slide a trombone's reach.
   */
  moves(key) {
    const out = { lift: [0, 0], hit: [0, 0], foot: 0, blow: 0, slide: 0 }; if (!this.rolling || !this.joined(key)) return out;
    const now = this.heard, taped = this.score?.hands[key];
    /** Seconds since the last stroke in a line of the score, seconds until the next, and those strokes. */
    const read = (line) => {
      const { length } = this.score, n = line.length, s = (now - this.t0) % length; let i = -1; while (i + 1 < n && line[i + 1][0] <= s) i++;
      const a = line[(i + n) % n], b = line[(i + 1) % n]; return [i < 0 ? s + length - a[0] : s - a[0], i + 1 < n ? b[0] - s : b[0] + length - s, a, b];
    };
    for (const d of [0, 1]) {
      let since, wait, was, next;
      if (taped) { if (!taped[d].length) continue; const [x, y, a, b] = read(taped[d]); since = x; wait = y; was = a[2] < 0.45; next = b[2] < 0.45; if (d && a.length > 3) { out.blow = since < a[3] ? 0.45 + 0.55 * a[2] : Math.max(0, 1 - (since - a[3]) / 0.12) * 0.6; const k = Math.min(1, since / 0.07), before = taped[1][(taped[1].indexOf(a) + taped[1].length - 1) % taped[1].length]; out.slide = (before[4] || 0) * (1 - k) + (a[4] || 0) * k; } }
      else { const row = STROKES[this.groove][key], i = Math.floor(this.stepAt(now)); if (!row.some((s) => s?.hand === d)) continue; let a = i, b = i + 1; while (at(row, a)?.hand !== d) a--; while (at(row, b)?.hand !== d) b++; since = now - this.timeOf(a); wait = this.timeOf(b) - now; was = at(row, a).soft; next = at(row, b).soft; }
      const gap = since + wait, reach = Math.min(1, gap / 0.34) * (next ? 0.5 : 1), rest = gap > 1.3 ? Math.max(0, 1 - since / 0.5, 1 - (wait - 0.1) / 0.3) : 1; // hands come down through a long rest
      out.lift[d] = reach * rest * Math.min(1, since / 0.16) * Math.min(1, wait / 0.1); // up after a stroke, snap down into the next
      out.hit[d] = Math.max(0, 1 - since / 0.17) * (was ? 0.4 : 1);
    }
    if (key === 'kit' && taped) out.foot = Math.max(0, 1 - read(this.score.strokes.kick)[0] / 0.2);
    return out;
  }

  pump() {
    if (!this.playing) return;
    const t = this.ctx.currentTime; if (this.tapes && !this.reels && t > this.t0 - 0.15) this.rollTapes();
    if (this.timeOf(this.step) < t - 0.3) this.step = Math.ceil(this.stepAt(t)); // tab was asleep: rejoin on the grid
    while (this.timeOf(this.step) < t + 0.12) { this.playStep(this.step, this.timeOf(this.step)); this.step++; }
  }
  playStep(n, t) {
    const B = this.beatSteps, i = n % (B * 4), pat = GROOVES[this.groove], keys = Object.keys(pat).slice(0, this.layers), m = this.music, acc = i % B === 0 ? 1 : 0.84;
    const hum = t + 0.001 + Math.random() * 0.007; // the claves stay on the grid; hands breathe around them
    if (pat.kit === undefined && i % 6 === 0) this.drum(t, 'bombo', 0.22, m); // soft pulse so the beat is always readable
    for (const k of keys) {
      if (!pat[k]) continue; const ch = at(pat[k], n); if (ch === '.') continue; const s = at(STROKES[this.groove][k], n);
      if (k === 'bongo') this.drum(t, s.hand ? 'hembra' : 'macho', s.soft ? 0.15 : 0.42 * acc, m);
      if (k === 'cajon') { if (ch === 'F') this.drum(t - 0.028, 'cajonSlap', 0.14, m); this.drum(hum, { B: 'cajonBass', S: 'cajonSlap', F: 'cajonSlap', s: 'cajonTip' }[ch], (ch === 's' ? 0.26 : 0.62) * acc, m); }
      if (k === 'conga') this.drum(hum, { t: 'tumba', s: 'slap', o: 'open', '-': 'tick' }[ch], ch === '-' ? 0.13 : 0.44 * acc, m);
      if (k === 'quijada') this.play('quijada', t, ch === 'R' ? 0.42 : 0.2, m, ch === 'R' ? 0 : 0.16);
      if (k === 'cajita') this.box(hum, ch === 'x' ? 1180 : 760, 0.17 * acc, m);
      if (k === 'bell') this.bell(t, ch === 'X' ? 560 : 830, (ch === 'X' ? 0.14 : 0.085) * acc, m);
      if (k === 'clave') this.clave(t, 0.4, m);
      if (k === 'palmas') this.drum(hum, 'palmas', 0.34 * acc, m); // the whole band claps, and hops
    }
    // Shaky tower: timbale rolls creep in over the groove.
    if (this.tension > 0.35 && (i % B || this.tension > 0.7)) this.drum(t, i % B === 1 ? 'timbalHi' : 'timbalLo', 0.1 + this.tension * 0.2, m);
  }

  // ---- instruments ----
  /** Fetch the recordings early; they are decoded once sound is allowed. */
  preload() {
    const files = new Set(Object.values(KIT).flatMap(([f, n]) => Array.from({ length: n }, (_, i) => `${f}-${i + 1}`))); for (const v of Object.values(TUNED)) v.notes.forEach(([, f]) => files.add(f)); files.add('tenor-long-52'); // the animals' voice
    this.raw = [...files].map((f) => [f, fetch(`sounds/${f}.wav`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))]); this.raw.forEach(([, p]) => p.catch(() => {}));
  }
  async loadKit() {
    this.takes = {}; this.turn = {};
    await Promise.all(this.raw.map(async ([f, data]) => { try { this.takes[f] = await this.ctx.decodeAudioData((await data).slice(0)); } catch (e) { console.warn(`Sound ${f} did not load`, e); } }));
    if (!navigator.connection?.saveData) for (const { tapes } of Object.values(RECORDED)) Object.values(tapes).forEach((f) => this.tape(f).catch(() => {})); // fetched quietly, once everything else is in
  }
  /** Play one voice at time t. Level and pitch drift a little on every hit, as a player's hands do. */
  play(kind, t, g, out, cut = 0) {
    const [file, n, gain, rate, pan] = KIT[kind], k = (this.turn[file] = ((this.turn[file] ?? Math.floor(Math.random() * n)) + 1) % n), buf = this.takes?.[`${file}-${k + 1}`]; if (!buf) return;
    const c = this.ctx, s = c.createBufferSource(), v = c.createGain(), p = c.createStereoPanner(); s.buffer = buf; s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.018);
    const loud = g * gain * (0.9 + Math.random() * 0.2); v.gain.setValueAtTime(loud, t); if (cut) { v.gain.setValueAtTime(loud, t + cut); v.gain.exponentialRampToValueAtTime(0.001, t + cut + 0.05); }
    p.pan.value = pan; s.connect(v).connect(p).connect(out); s.start(t); if (cut) s.stop(t + cut + 0.06); return s;
  }
  /** A pitched note, held for dur seconds and then damped, as a palm or a tongue would. */
  note(name, midi, t, g, dur, out) {
    const v = TUNED[name], [root, file] = v.notes.reduce((a, b) => (Math.abs(b[0] - midi) < Math.abs(a[0] - midi) ? b : a)), buf = this.takes?.[file]; if (!buf) return;
    const c = this.ctx, s = c.createBufferSource(), e = c.createGain(), p = c.createStereoPanner(), loud = g * v.gain * (0.93 + Math.random() * 0.14); s.buffer = buf; s.playbackRate.value = 2 ** ((midi - root) / 12);
    e.gain.setValueAtTime(loud, t); e.gain.setValueAtTime(loud, t + dur); e.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.07); p.pan.value = v.pan; s.connect(e).connect(p).connect(out); s.start(t); s.stop(t + dur + 0.08);
  }
  /** Recorded claves under a clear, tuned ting. */
  clave(t, g, out) { this.play('clave', t, g * 0.6, out); this.tone(t, 2480, 2440, 0.09, g * 0.7, out); this.tone(t, 3900, 3800, 0.03, g * 0.2, out); }
  /** Cajita, the little lidded collection box: the same wood tone as the block taps, open or shut. */
  box(t, f, g, out) { this.tone(t, f * 1.04, f, 0.07, g, out); this.tone(t, f * 2.7, f * 2.6, 0.025, g * 0.4, out); }
  shaker(t, g, out, up) { this.play(up ? 'shakeUp' : 'shakeDown', t, g, out); }
  bell(t, f, g, out) { this.play(f < 700 ? 'bellLo' : 'bellHi', t, g * 3, out); }
  guiro(t, dur, g, out) { dur > 0.1 ? this.play('guiroLong', t, g * 4, out, dur) : this.play('guiroShort', t, g * 4, out, 0.16); }
  drum(t, kind, g, out) { this.play(kind, t, g * 1.25, out); }

  // The wood block taps are synthesised: a tuned bar plus one bright overtone.
  tone(t, f0, f1, dur, g, out) {
    const o = this.ctx.createOscillator(), e = this.ctx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(dur, 0.09));
    e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0006, t + dur); o.connect(e).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }

  /** The band as heard from indoors. */
  muffle(on) { if (this.ctx) this.wall.frequency.setTargetAtTime(on ? 480 : 20000, this.ctx.currentTime, on ? 0.12 : 0.25); }
  footstep(indoors) { this.sfx((t, o) => (indoors ? this.drum(t, 'tick', 0.16, o) : this.shaker(t, 0.22, o))); }

  // ---- game sounds ----
  sfx(fn) { if (this.ctx && this.fxOn) fn(this.ctx.currentTime + 0.003, this.fx); }
  tap(layer = 0) { this.sfx((t, o) => { const f = 520 * 2 ** (([0, 2, 4, 7, 9][layer % 5] + 12 * Math.floor(layer / 5)) / 12); this.tone(t, f * 1.05, f, 0.09, 0.4, o); this.tone(t, f * 2.7, f * 2.6, 0.03, 0.15, o); }); }
  nope() { this.sfx((t, o) => { this.drum(t, 'tick', 0.7, o); this.drum(t + 0.1, 'tick', 0.6, o); }); }
  /** Wood sliding on wood, voiced as a güiro: one ridge per bit of travel. */
  scrape(speed) { this.sfx((t, o) => this.play('guiroShort', t, Math.min(0.9, 0.35 + speed * 0.1), o, 0.05)); }
  hit(power, seed) {
    if (this.voices > 7) return; this.voices++; setTimeout(() => this.voices--, 70);
    this.sfx((t, o) => this.drum(t + Math.random() * 0.02, ['open', 'macho', 'hembra', 'slap', 'tumba', 'timbalHi'][seed % 6], Math.min(0.75, power * 0.085), o));
  }
  land(good) { this.sfx((t, o) => { this.drum(t, 'open', 0.8, o); this.drum(t, 'slap', 0.5, o); if (good) { this.bell(t, 640, 0.25, o); this.bell(t + this.stepDur, 860, 0.22, o); } }); }
  roll(up = true) { this.sfx((t, o) => { for (let i = 0; i < 9; i++) this.drum(t + i * 0.045, up ? 'timbalHi' : 'timbalLo', 0.14 + i * 0.05, o); this.bell(t + 0.42, 700, 0.3, o); }); }
  hoof(g) { this.sfx((t, o) => this.drum(t, 'bombo', g, o)); }
  gulp() { this.sfx((t, o) => { this.shaker(t, 0.9, o); this.shaker(t + 0.1, 0.8, o, true); this.bell(t + 0.18, 900, 0.22, o); }); }
  rattle() { this.sfx((t, o) => this.play('quijada', t, 0.9, o)); } // quijada, the donkey-jaw rattle
  /** A held recorded note whose pitch follows a list of rates, for cartoon horns. Uses the recording's own players when one is loaded. */
  bend(part, t, dur, rates, g, out, wah) {
    const c = this.ctx, line = this.tapes?.[part && (PART[part] || part)] && this.score.strokes[part], best = line && line.reduce((a, b) => (Math.min(b[3], 0.5) * b[2] > Math.min(a[3], 0.5) * a[2] ? b : a)), buf = best ? this.tapes[PART[part] || part] : this.takes?.['tenor-long-52']; if (!buf) return;
    const s = c.createBufferSource(), v = c.createGain(), mouth = c.createBiquadFilter(), top = best ? best[3] : 9, from = best ? best[0] + this.score.lead : 0.02; s.buffer = buf; s.playbackRate.setValueCurveAtTime(Float32Array.from(rates), t, dur);
    if (best && dur * Math.max(...rates) > top) { s.loop = true; s.loopStart = from + top * 0.35; s.loopEnd = from + top * 0.85; } // stretch a short note
    mouth.type = 'lowpass'; mouth.frequency.setValueAtTime(wah ? 700 : 5200, t); if (wah) { mouth.Q.value = 3; mouth.frequency.linearRampToValueAtTime(2600, t + dur * 0.4); mouth.frequency.linearRampToValueAtTime(600, t + dur); }
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + 0.025); v.gain.setValueAtTime(g, t + dur * 0.75); v.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(mouth).connect(v).connect(out); s.start(t, from); s.stop(t + dur + 0.02);
  }
  /**
   * An animal's voice: the recorded saxophone, squeezed through two moving vowels, the way a muted horn seems to talk. A call is a list of syllables:
   * [start, length, pitch from, pitch to, vowel from, vowel to, loudness]. Pitch 1 is the horn as recorded, a low E.
   */
  voice(who, mood = 'glee') {
    const buf = this.takes?.['tenor-long-52'], v = VOICES[who]; if (!buf || !v) return; const calls = mood === 'glee' ? v.call : v[mood] || [[0, 0.2, 1.1, 0.95, 'oo', 'uh', 0.8], [0.27, 0.34, 0.95, 0.66, 'uh', 'oo', 0.8]];
    this.sfx((t0, o) => calls.forEach(([at, dur, p, q, a, b, loud]) => {
      const c = this.ctx, t = t0 + at, s = c.createBufferSource(), e = c.createGain(), hz = c.createGain(), wob = c.createOscillator(), body = c.createBiquadFilter(), low = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = 0.3; s.loopEnd = 0.95;
      s.playbackRate.setValueAtTime(p * v.pitch, t); s.playbackRate.exponentialRampToValueAtTime(q * v.pitch, t + dur); wob.frequency.value = v.wobble || 7; hz.gain.value = v.pitch * (dur > 0.3 ? 0.045 : 0.01); wob.connect(hz).connect(s.playbackRate); wob.start(t); wob.stop(t + dur + 0.05); // vibrato on the long ones
      e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(loud * 1.5 * (v.gain || 1), t + Math.min(0.03, dur * 0.3)); e.gain.setValueAtTime(loud * 1.5 * (v.gain || 1), t + dur * 0.6); e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      body.type = 'lowpass'; body.frequency.value = 500 * v.size; low.gain.value = 0.35; s.connect(body).connect(low).connect(e);
      [0, 1].forEach((i) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = i ? 7 : 5; g.gain.value = i ? 1.5 : 1.7; f.frequency.setValueAtTime(VOWELS[a][i] * v.size, t); f.frequency.exponentialRampToValueAtTime(VOWELS[b][i] * v.size, t + dur * 0.8); s.connect(f).connect(g).connect(e); });
      e.connect(o); s.start(t, 0.3); s.stop(t + dur + 0.02);
    }));
  }
  /** A current climbing a tree: the wood block, running up the scale and thinning out at the top. */
  surge() { this.sfx((t, o) => { for (let i = 0; i < 9; i++) { const f = 390 * 2 ** (([0, 3, 5, 7, 10][i % 5] + 12 * Math.floor(i / 5)) / 12), s = t + i * 0.062; this.tone(s, f * 1.05, f, 0.08, 0.34 - i * 0.022, o); this.tone(s, f * 2.7, f * 2.6, 0.03, 0.12, o); } }); }
  clap() { this.sfx((t, o) => this.drum(t, 'palmas', 0.7, o)); }
  /** Something thrown down in a temper, once per bounce: his hat rustles, his drum rings. */
  bounce(what, power) { this.sfx((t, o) => { if (what === 'drum') { this.drum(t, power > 0.5 ? 'hembra' : 'macho', 0.3 + power * 0.6, o); this.drum(t, 'tick', power * 0.6, o); } else { this.shaker(t, 0.3 + power * 0.6, o); this.drum(t, 'tick', 0.2 + power * 0.5, o); } }); }
  /** The noise a startled player makes, on its own instrument. Timed to the tricks in toys.js. */
  gag(key) {
    this.sfx((t, o) => {
      this.drum(t, 'timbalHi', 0.4, o); this.drum(t + 0.07, 'timbalHi', 0.55, o); this.drum(t + 0.42, 'bombo', 0.4, o); // up, and down on the cart
      const down = (a, b, wobble = 0) => Array.from({ length: 24 }, (_, i) => (a + (b - a) * (i / 23)) * (1 + Math.sin(i * 1.6) * wobble));
      const acts = {
        kit: () => { this.drum(t + 0.66, 'snare', 0.7, o); this.drum(t + 0.84, 'timbalLo', 0.7, o); this.drum(t + 1.06, 'kick', 0.8, o); this.drum(t + 1.06, 'hatOpen', 0.7, o); },
        cajon: () => { this.drum(t + 0.66, 'cajonSlap', 0.7, o); this.drum(t + 0.84, 'cajonSlap', 0.7, o); this.drum(t + 1.06, 'cajonBass', 0.9, o); this.play('quijada', t + 1.08, 0.4, o); },
        bass: () => [31, 33, 36, 38, 40, 43].forEach((m, i) => this.note('bass', m, t + 0.5 + i * 0.16, 0.55, i === 5 ? 0.6 : 0.13, o)),
        quijada: () => { [0.5, 0.95].forEach((s) => this.play('quijada', t + s, 0.6, o, 0.4)); this.play('quijada', t + 1.45, 0.9, o); },
        cajita: () => { this.play('guiroLong', t + 0.7, 0.8, o, 0.2); this.box(t + 0.89, 1180, 0.4, o); this.box(t + 1.2, 520, 0.4, o); this.box(t + 1.32, 390, 0.4, o); },
        trumpet: () => this.bend('trumpet', t + 0.55, 1.2, down(1, 1.02, 0.02), 0.75, o),
        bell: () => { this.bend(null, t + 0.55, 1.2, [0.52, 0.66, 0.72, 0.72, 0.7, 0.66, 0.58, 0.48], 0.8, o, true); this.bell(t + 1.85, 560, 0.25, o); },
        trombone: () => [1, 0.944, 0.891, 0.841].forEach((r, i) => this.bend('trombone', t + 0.55 + i * 0.33, i === 3 ? 0.85 : 0.3, i === 3 ? down(r, r * 0.86, 0.03) : [r, r], 0.75, o, true)),
        conga: () => { for (let i = 0; i < 11; i++) this.drum(t + 0.54 + i * 0.12, ['tumba', 'open', 'slap'][i % 3], 0.3 + i * 0.03, o); },
        clarinet: () => { this.bend('clarinet', t + 0.5, 1.1, down(0.75, 1.9), 0.7, o); this.bell(t + 1.7, 900, 0.35, o); },
        clave: () => { for (let i = 0; i < 12; i++) this.play('clave', t + 0.5 + 1.15 * (i / 12) ** 1.6, 0.35, o); this.bell(t + 1.7, 900, 0.4, o); },
      };
      acts.upright = acts.bass; acts.guitar = acts.bell; acts.organ = acts.cajita; acts.sax = () => { this.bend(null, t + 0.5, 1.1, down(0.8, 1.7), 0.7, o); this.bell(t + 1.7, 900, 0.35, o); };
      acts.board = () => { acts.cajita(); [1.62, 1.74, 1.86, 2].forEach((s) => this.play('guiroShort', t + s, 0.6, o, 0.1)); };
      acts[key]?.();
    });
  }
  fanfare() { this.sfx((t, o) => { [0, 3, 6, 10, 12].forEach((s) => { this.clave(t + s * 0.1, 0.6, o); this.drum(t + s * 0.1, 'open', 0.6, o); this.bell(t + s * 0.1, 720, 0.2, o); }); for (let i = 0; i < 10; i++) this.drum(t + 1.3 + i * 0.04, 'timbalHi', 0.15 + i * 0.05, o); this.bell(t + 1.72, 560, 0.4, o); this.drum(t + 1.72, 'bombo', 0.9, o); }); }
}
