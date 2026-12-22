// Plays the chunked stems made by tools/prepare-music.mjs. All layers run in sync; found items switch layers on.
export class StemPlayer {
  constructor(ctx, out, man, base) {
    Object.assign(this, { ctx, man, base, segs: [], bufs: new Map(), events: [], beat0: 0, nextT: 0, pos: 0 });
    this.bus = ctx.createGain(); this.level = man.gain ?? 1.15; this.bus.gain.value = this.level; this.bus.connect(out); this.g = {}; this.f = {};
    for (const l of man.layers) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 330; g.gain.value = 0; f.connect(g); g.connect(this.bus); this.f[l] = f; this.g[l] = g; }
    const m = man; this.barEv = { kicks: this.byBar(m.kicks), snares: this.byBar(m.snares) }; this.nBars = m.energy.length;
  }
  byBar(ts) { const b = this.man.bars, r = b.map(() => []); let i = 0; for (const t of ts) { while (i < b.length - 2 && t >= b[i + 1]) i++; if (t >= b[0]) r[i].push(t); } return r; }
  chunkOf(bar) { return this.man.chunks.findIndex(c => bar >= c.bar && bar < c.bar + c.bars); }
  load(i) { // returns a promise of { layer: AudioBuffer }
    if (this.bufs.has(i)) return this.bufs.get(i);
    const c = this.man.chunks[i], pr = Promise.all(c.layers.map(async l => { const r = await fetch(`${this.base}${l}-${i}.mp3`); if (!r.ok) throw new Error(`${l}-${i}: ${r.status}`); return [l, await this.ctx.decodeAudioData(await r.arrayBuffer())]; })).then(e => { pr.val = Object.fromEntries(e); return pr.val; });
    pr.catch(e => { console.warn('Music chunk failed, will retry', e); this.bufs.delete(i); }); this.bufs.set(i, pr); return pr;
  }
  prune() { const keep = new Set([...this.segs.flatMap(s => [s.i, (s.i + 1) % this.man.chunks.length]), this.want, this.chunkOf(this.pos)]); for (const k of this.bufs.keys()) if (!keep.has(k)) this.bufs.delete(k); }
  // Hint which cue comes next, so its audio is already decoded when the player grabs the item.
  prepare(bar) { this.want = this.chunkOf(bar); return this.load(this.want); }
  async start(bar = 0, beat = () => 0) { await this.load(this.chunkOf(bar)); this.pos = bar; this.nextT = this.ctx.currentTime + .1; this.beat0 = beat(); this.ready = true; this.update(); }
  schedule(t) {
    const i = this.chunkOf(this.pos), c = this.man.chunks[i], b = this.bufs.get(i)?.val; if (!b) { this.load(i); return false; }
    const off = this.man.bars[this.pos] - c.t, len = c.len - off, X = .012, nodes = [];
    for (const l of c.layers) {
      const buf = b[l], s = this.ctx.createBufferSource(), g = this.ctx.createGain(), full = Math.min(c.len + .15, this.man.duration - c.t);
      const skew = buf.duration - full > .035 ? 1105 / 44100 : 0; // some decoders keep the MP3 encoder delay
      s.buffer = buf; s.connect(g); g.connect(this.f[l]); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + X); g.gain.setValueAtTime(1, t + len); g.gain.linearRampToValueAtTime(0, t + len + X); s.start(t, off + skew); s.stop(t + len + X + .02); nodes.push([s, g]);
    }
    const n = c.bar + c.bars - this.pos, seg = { t, i, bar: this.pos, bars: n, end: t + len, beat: this.beat0, nodes }; this.segs.push(seg); const T0 = this.man.bars[this.pos];
    for (let k = this.pos; k < this.pos + n; k++) { const at = t + this.man.bars[k] - T0; this.events.push({ t: at, type: 'bar', v: this.man.energy[k] }); if (this.man.drops.includes(k)) this.events.push({ t: at, type: 'drop' }); for (const q of this.barEv.kicks[k]) this.events.push({ t: t + q - T0, type: 'kick' }); for (const q of this.barEv.snares[k]) this.events.push({ t: t + q - T0, type: 'snare' }); }
    this.events.sort((a, b) => a.t - b.t); this.beat0 += n * 4; this.pos = (c.bar + c.bars) % this.nBars; this.nextT = t + len; this.load(this.chunkOf(this.pos)); return true;
  }
  update(ahead = .3) {
    if (!this.ready) return; const now = this.ctx.currentTime;
    if (this.nextT < now - .05) this.nextT = now + .06; // fell behind while a chunk was loading
    if (this.nextT < now + ahead) this.schedule(Math.max(this.nextT, now + .02)); while (this.segs.length > 1 && this.segs[0].end < now - .5) { this.segs.shift(); this.prune(); }
  }
  stop() { // fade out and let go of everything
    this.ready = false; this.jid = (this.jid || 0) + 1; this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, .12); setTimeout(() => { for (const s of this.segs) for (const [n] of s.nodes) try { n.stop(); } catch { /* ended */ } this.bus.disconnect(); this.bufs.clear(); this.segs = []; }, 900);
  }
  cur(t) { return this.segs.findLast(s => s.t <= t) || this.segs[0]; }
  // Bar position inside a segment, using the real tracked bars so slips in the recording never drift the visuals.
  locate(t) { const s = this.cur(t); if (!s) return null; const B = this.man.bars, x = B[s.bar] + t - s.t; let k = s.bar; while (k < s.bar + s.bars - 1 && x >= B[k + 1]) k++; return { s, k, f: Math.min(1.2, (x - B[k]) / (B[k + 1] - B[k])) }; }
  get beat() { const p = this.locate(this.ctx.currentTime); return p ? Math.max(0, p.s.beat + (p.k - p.s.bar + p.f) * 4) : 0; }
  async jump(bar) { // cut to another part of the song on the next bar line
    const id = this.jid = (this.jid || 0) + 1; try { await this.prepare(bar); } catch { return; } if (id !== this.jid || !this.ready) return;
    const now = this.ctx.currentTime + .06, p = this.locate(now); if (!p) return; const T = p.s.t + this.man.bars[p.k + 1] - this.man.bars[p.s.bar];
    for (const s of this.segs) for (const [n, g] of s.nodes) if (s.t < T) { g.gain.cancelScheduledValues(T); g.gain.setValueAtTime(1, T); g.gain.linearRampToValueAtTime(0, T + .012); try { n.stop(T + .03); } catch { /* ended */ } } else { try { n.stop(0); } catch { /* not started */ } g.disconnect(); }
    this.segs = this.segs.filter(s => s.t < T); p.s.end = T; this.events = this.events.filter(e => e.t < T - .01); this.beat0 = p.s.beat + (p.k + 1 - p.s.bar) * 4; this.pos = bar; this.nextT = T; this.schedule(T);
  }
  // Which layers are open. `near` lets the bass leak through the walls as you get closer to it.
  mix(L, room) {
    const t = this.ctx.currentTime, set = (l, g, f, tc = .25) => { if (!this.g[l]) return; this.g[l].gain.setTargetAtTime(g, t, tc); this.f[l].frequency.setTargetAtTime(f, t, tc); }, leak = room === 'motel' ? 800 : 280;
    set('base', L.growl ? 1.1 : .95, 20000); set('bass', L.sub ? 1 : .8, L.sub ? (L.growl ? 20000 : 1100) : leak); set('drums', L.sub ? 1 : .8, L.sub ? (L.perc ? 20000 : 5200) : leak);
    set('perc', L.perc ? 2.6 : 0, 20000); set('guitar', L.guitar ? 1.15 : 0, 20000); set('air', L.voice ? 1.3 : 0, 20000); set('growl', L.growl ? 1.3 : 0, 20000);
  }
}
