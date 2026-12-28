// Turn flow, scoring, Don Bongó, and hungry animals. Written as generator scripts:
// `yield 0.5` waits half a second of game time, `yield () => done` waits until something is true.
import * as THREE from 'three';
import { LEVELS, ANIMALS, FOODS, GRAVITY } from './config.js';
import { DT } from './tower.js';
import { makeAnimal, makeFood, makeBongo } from './toys.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), { clamp, lerp } = THREE.MathUtils;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (t) => t * t * (3 - 2 * t);
const CHEERS = ['¡Eso!', 'Smooth!', '¡Dale!', 'Nice one!', '¡Rico!'];
const WAKES = ['¡Ay!', 'Huh?!', 'I was resting my eyes!', '¡Oye!', 'Is it my solo?', 'Five more minutes!'];
const GRIPS = [['Slides free', 'loose'], ['Snug', 'snug'], ['Holding weight', 'heavy']];

// Where each player parks behind the tower, in radians either side of straight back. The tower hides the middle.
const SPOTS = [['cajon', 0.3], ['quijada', -0.3], ['cajita', 0.56], ['conga', -0.56], ['bell', 0.82], ['clave', -0.82]], STAGE = 14.6;
// Afrobeat brings its own instruments.
const LINEUPS = { 4: ['kit', 'bass', 'organ', 'conga', 'guitar', 'sax'], 5: ['kit', 'upright', 'trumpet', 'trombone', 'board', 'clarinet'] };

/** Who is in the band on this level, from the middle of the stage outwards. */
export const lineup = (lv) => SPOTS.map(([key], k) => LINEUPS[lv.groove]?.[k] || key);

export class Game {
  constructor({ scene, tower, rig, band, ui, makeLevel, cast }) {
    Object.assign(this, { scene, tower, rig, band, ui, makeLevel, cast });
    this.state = 'menu'; this.scripts = []; this.time = 0; this.slow = 1; this.acc = 0; this.mode = 'solo'; this.basket = {}; this.bot = false;
    const glow = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o });
    this.halo = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glow({ color: '#fff', side: THREE.BackSide, transparent: false })); this.halo.visible = false; scene.add(this.halo);
    this.ghosts = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glow({ color: '#fff', opacity: 0.35 })); m.visible = false; m.renderOrder = 3; scene.add(m); return m; });
    this.makeConfetti();
  }
  run(gen) { this.scripts.push({ gen, wait: 0 }); }

  // ---- level ----
  startLevel(i) {
    this.index = i; const lv = (this.level = LEVELS[i]); this.scripts = []; this.over = false; this.slow = 1; this.clearVisitor(); this.halo.visible = false; this.hideGhosts();
    this.makeLevel(lv); this.dropBongo();
    this.bongo = makeBongo(lv.trim); this.seatBongo(1); this.bongo.scale.setScalar(0.92); this.scene.add(this.bongo);
    if (this.troupe) this.scene.remove(this.troupe); this.troupe = new THREE.Group(); this.troupe.add(...this.cast(lv)); this.scene.add(this.troupe); this.bandAz = this.rig.goal.az; this.cheer = false; this.gloat = false; this.smug = 0;
    this.turn = 0; this.placed = 0; this.score = [0, 0]; this.groove = [1, 1]; this.visits = 0; this.sinceVisit = 0; this.mistakes = 0; this.tall = false; this.held = null; this.rumbleT = 0; this.fixes = [1, 1]; this.fix = false;
    this.basket = Object.fromEntries(FOODS.slice(0, lv.foods).map((f) => [f, 1]));
    this.band.start(lv.groove, lv.bpm); this.state = 'intro'; this.ui.level(this); this.run(this.flow());
  }
  dropBongo() { if (this.bongo) this.scene.remove(this.bongo); if (this.flung) this.scene.remove(this.flung); this.bongo = this.flung = null; this.sulk = this.sport = false; }
  get who() { return this.turn % 2; }
  get aiTurn() { return this.who === 1 && this.mode === 'solo'; }
  /** Text for whoever is playing. */
  name(w = this.who) { return this.mode === 'solo' ? ['You', 'Don Bongó'][w] : `Player ${w + 1}`; }

  *flow() {
    const t = this.tower; for (const b of t.blocks) b.intro = 24 + b.layer * 3 + b.slot * 0.6;
    this.shotTower(0.34);
    this.ui.toast(this.level.name, 2.2); let last = -1;
    yield () => { // blocks rain in, layer by layer, up a wooden scale
      let done = true; for (const b of t.blocks) if (b.intro > 0) { b.intro = Math.max(0, b.intro - this.dt * 46); if (b.intro > 0) done = false; else if (b.layer > last) { last = b.layer; this.band.tap(last); } } return done;
    };
    this.rig.shake = 0.25; this.band.roll();
    yield 0.5;
    while (!this.over) {
      this.state = this.aiTurn ? 'ai' : 'pick'; this.hintT = 0; this.sinceVisit++; this.moved = false; this.ui.turn(this);
      if (this.aiTurn || this.bot) yield* this.computerTurn(); else yield* this.humanTurn();
      yield* this.settle();
      if (!this.tall && this.placed >= this.level.goal) yield* this.milestone();
      this.turn++;
    }
  }

  // ---- a person's turn ----
  *humanTurn() {
    this.shotTower(); this.held = null;
    this.ui.coach(this.turn < 2 ? 'Drag a glowing block straight out. Easy does it: yanking shakes the tower.' : `Pull a block, ${this.mode === 'solo' ? 'then stack it on top' : this.name()}.`);
    const due = this.visitDue() ? this.time + rnd(0.8, 2.6) : Infinity; let came = false, lying = 0; this.touched = null;
    while (!this.held) {
      if (!came && this.time > due && !this.tower.drag) { came = true; yield* this.visit(); this.state = 'pick'; this.shotTower(); this.ui.coach('Phew. Now pull a block.'); }
      if (this.fix) { this.fix = false; yield* this.straighten(); this.state = 'pick'; this.shotTower(); this.ui.coach('Good as new. Now pull a block.'); }
      const stray = this.stray; lying = stray ? lying + this.dt : 0; if (stray && (lying > 1.6 || (lying > 0.45 && this.tower.speed() < 0.25))) { this.scoop(stray); break; } // nobody should have to fish it off the floor
      this.hintT += this.dt; yield 0;
    }
    const b = this.held; yield* this.carryUp(b);
    this.state = 'place'; this.ui.coach(this.level.swing ? 'Pick a spot. It swings, so drop it when the marker is green.' : 'Pick a spot and tap. Land it on the beat for a groove bonus.');
    this.dropNow = false; yield () => { this.hover(b); return this.dropNow; };
    this.letGo(b);
  }
  /** Called every step while a block is being dragged, by a person or by Don Bongó. */
  watchPull() {
    const d = this.tower.drag; if (d) this.moved = true; if (!d || this.held) return;
    const moved = Math.abs(d.at - (d.heard ?? 0)); if (moved > 0.13) { d.heard = d.at; this.band.scrape(Math.min(6, Math.abs(d.v))); if (d.rush > 0.5) this.rig.shake = Math.max(this.rig.shake, 0.1); }
    const out = d.from + d.at; if (Math.abs(out) > (this.tower.pitch * 3 + d.b.len) / 2 - 0.42 || this.tower.dropped(d.b)) this.pulled(d.b, d.axis.clone().multiplyScalar(Math.sign(out) || 1));
  }
  /** A block that is out of the tower and lying about, if there is one: the one last touched before any other. */
  get stray() { const f = this.state === 'pick' && !this.tower.drag ? this.tower.fallen().filter((b) => !b.dying) : []; return f.length < 4 ? f.find((b) => b === this.touched) || f[0] : null; }
  /** It counts as pulled, so up it goes, the same as any other. */
  scoop(b) { const p = this.tower.pos(b), out = p.clone().setY(0); if (out.lengthSq() < 0.5) out.copy(this.rig.cam.position).setY(0); this.pulled(b, out.normalize()); this.ui.pop(p.setY(p.y + 0.6), 'Up it goes!'); this.band.tap(4); }
  pulled(b, out) {
    this.moved = true;
    const t = this.tower, depth = t.top - b.layer; this.held = b; this.out = out; this.ui.tag(null); this.halo.visible = false;
    const risky = b.risk === 2 || depth > this.level.layers * 0.6;
    this.gain = 50 + depth * 10 + (risky ? 40 : 0); t.lift(b); this.ui.coach('');
    // Picture blocks and risky pulls fill the food basket.
    const f = b.food || (risky ? FOODS[Math.floor(Math.random() * this.level.foods)] : null);
    if (f && !this.aiTurn) { this.basket[f] = Math.min(9, this.basket[f] + 1); this.ui.basket(this, f); this.ui.pop(b.mesh.position, risky && !b.food ? 'Risky pull! +1 food' : '+1 food'); this.band.gulp(); }
  }
  *carryUp(b) {
    const t = this.tower; this.state = 'carry'; this.open = t.slots(); this.slot = this.open[Math.floor(this.open.length / 2)]; this.band.tension = t.shakiness();
    const p0 = t.pos(b), q0 = new THREE.Quaternion().copy(b.body.rotation()), top = this.slot.pos.clone().setY(this.slot.pos.y + 1.25), q1 = this.nearTurn(q0, this.slot.yaw);
    const c1 = p0.clone().addScaledVector(this.out, 2.4), c2 = top.clone().addScaledVector(this.out, 3.2).setY(top.y + 0.8), curve = new THREE.CubicBezierCurve3(p0, c1, c2, top);
    this.shotTop();
    for (let k = 0; k < 1; k += this.dt / 0.75) { const e = ease(k); t.carry(b, curve.getPoint(e), q0.clone().slerp(q1, ease(clamp(k * 1.6 - 0.5, 0, 1)))); yield 0; }
    this.q1 = q1; this.showGhosts();
  }
  /** A block looks the same turned half round, so take the shorter turn. */
  nearTurn(q0, yaw) { const a = new THREE.Quaternion().setFromAxisAngle(UP, yaw), b = new THREE.Quaternion().setFromAxisAngle(UP, yaw + Math.PI); return Math.abs(q0.dot(a)) > Math.abs(q0.dot(b)) ? a : b; }
  /** Held over its place, always lined up end to end. Later levels swing it, one way per beat. For most of the swing it still lands dead true; only a drop near the ends goes in crooked. */
  hover(b) {
    const s = this.slot, way = Math.sin(this.band.beat().pair * Math.PI * 2), sw = this.level.swing * way, wild = Math.sign(way) * Math.max(0, Math.abs(way) - 0.72) / 0.28; this.offset = wild * this.level.swing * 0.5; this.skew = wild * this.level.swing * 0.16;
    const to = s.pos.clone().addScaledVector(s.axis, sw); to.y += 0.8;
    this.tower.carry(b, this.tower.pos(b).lerp(to, 1 - Math.exp(-this.dt * 16)), this.q1);
  }
  letGo(b) {
    const s = this.slot, t = this.tower, p = s.pos.clone().addScaledVector(s.axis, this.offset); p.y += 0.16; t.carry(b, p, new THREE.Quaternion().setFromAxisAngle(UP, this.skew).multiply(this.q1)); t.drop(b, s); this.hideGhosts(); this.state = 'settle'; this.dropped = b;
    const w = this.who, on = this.band.beat().off < 0.125; this.band.land(on); this.ui.coach('');
    if (on) { this.ui.pop(p, CHEERS[Math.floor(Math.random() * CHEERS.length)], true); this.confetti(p, 16); }
    this.gain *= this.groove[w]; this.groove[w] = on ? Math.min(5, this.groove[w] + 1) : Math.max(1, this.groove[w] - 1);
  }
  /** Everyone gets one of these per game. */
  /** Straightening up only makes sense once somebody has moved a block. */
  get canFix() { return this.placed > 0 && this.state === 'pick' && !this.away && !this.bot && !this.fix && !this.tower.drag && this.fixes[this.who] > 0; }
  /** The tower shuffles itself square, one layer after another from the table up. */
  *straighten() {
    const t = this.tower; this.state = 'fix'; this.fixes[this.who]--; this.glow(null); this.ui.tag(null); this.shotTower(); this.ui.coach(''); this.ui.toast('Straighten up!', 1.1); yield 0.3;
    const plan = t.line(), gap = 0.055, took = 0.4, q = new THREE.Quaternion(), p = new V(); let s = 0, rung = -1;
    yield () => {
      s += this.dt; for (const m of plan) { const x = clamp((s - m.b.layer * gap) / took, 0, 1) - 1, k = 1 + 2.4 * x ** 3 + 1.4 * x ** 2; t.carry(m.b, p.lerpVectors(m.p0, m.p1, k), q.slerpQuaternions(m.q0, m.q1, k)); }
      const done = Math.min(t.top, Math.floor((s - took * 0.55) / gap)); if (done > rung) { rung = done; this.band.tap(rung); } return s > t.top * gap + took;
    };
    t.square(plan); t.steady(true); this.band.land(true); yield 0.35; t.rest(plan); this.band.tension = t.shakiness();
  }
  *settle() {
    const t = this.tower, w = this.who; this.shotTower(undefined, true); let calm = 0, waited = 0;
    yield () => { waited += this.dt; calm = t.speed() < 0.1 ? calm + this.dt : 0; return waited > 0.5 && (calm > 0.25 || waited > 3.5); };
    t.handsOff(this.dropped); const lost = t.fallen();
    if (lost.length) { // one or two strays are forgiven, but they cost you the groove
      this.groove[w] = 1; for (const b of lost) { b.standing = false; this.run(this.vanish(b)); }
      this.ui.toast('¡Ay!', 1); this.band.rattle();
    }
    if (!lost.includes(this.dropped)) {
      this.placed++; this.score[w] += Math.round(this.gain); this.ui.score(this, w); this.ui.pop(t.pos(this.dropped), `+${Math.round(this.gain)}`);
      const join = this.band.addLayer(); if (join && this.placed < this.level.goal) this.ui.joined(join);
    }
    t.remember(); this.band.tension = t.shakiness(); this.held = this.dropped = null; yield 0.35;
  }
  *vanish(b) { b.dying = true; yield 0.5; const s = b.mesh.scale.clone(); for (let k = 1; k > 0.05; k -= this.dt * 4) { b.mesh.scale.copy(s).multiplyScalar(k); yield 0; } if (this.tower.blocks.includes(b)) this.tower.remove(b); }

  // ---- Don Bongó ----
  /** Rate each legal block; a lower nerve means noisier judgement. */
  choose(nerve) {
    const t = this.tower; let best = null, s0 = Infinity;
    for (const b of t.eligible()) { const s = (t.safe(b) ? 0 : 7) + t.load(b) * 1.4 + (t.row(b.layer).filter(Boolean).length < 3 ? 0.4 : 0) + Math.random() * (1 - nerve) * 9; if (s < s0) { s0 = s; best = b; } } return best;
  }
  /** The higher it gets, the more his hands shake. */
  get nerve() { return Math.max(0.2, this.level.nerve - Math.max(0, this.placed - this.level.goal) * 0.04); }
  *computerTurn() {
    const t = this.tower, nerve = this.bot && this.who === 0 ? 1 : this.nerve; this.held = null; this.ui.coach(''); this.shotTower();
    yield rnd(0.6, 1); const b = this.choose(nerve); if (!b) return;
    const ax = t.axis(b), cam = new V(Math.sin(this.rig.goal.az), 0, Math.cos(this.rig.goal.az)); if (ax.dot(cam) < 0) ax.negate();
    b.risk = t.grip(b); this.glow(b, '#fff3c4'); this.band.tap(b.layer); this.rig.frame({ az: Math.atan2(ax.x, ax.z) + 0.75, el: 0.24, y: lerp(b.y0, t.height / 2, 0.45), h: Math.max(5, t.height * 0.85), w: 7.5 });
    yield 0.65; const d = t.grab(b, ax), pace = lerp(3.2, 2, nerve);
    yield () => { d.want += this.dt * pace * (0.6 + 0.5 * Math.sin(this.time * 7)); this.glow(b, '#fff3c4'); return this.held; };
    yield* this.carryUp(b); this.state = 'aiPlace';
    // Prefer the middle, then whichever side balances the row.
    const mid = this.open.find((s) => s.slot === 1); this.slot = mid && Math.random() < nerve ? mid : this.open[Math.floor(Math.random() * this.open.length)]; this.showGhosts();
    const wait = rnd(0.5, 1), t0 = this.time, inTime = Math.random() < nerve * 0.7, tidy = Math.random() < 0.45 + nerve * 0.45;
    yield () => { this.hover(b); return this.time - t0 > wait && (!inTime || this.band.beat().off < 0.06) && (!tidy || !this.offset) || this.time - t0 > 3; };
    this.letGo(b);
  }

  // ---- hungry animals ----
  visitDue() {
    const [chance, most] = this.level.visits, stock = Object.values(this.basket).reduce((a, b) => a + b, 0);
    if (this.visits >= most * Math.ceil(Math.max(1, this.placed / this.level.goal)) || this.turn < 2 || !stock || this.sinceVisit < 3) return false;
    return Math.random() < chance || (this.visits === 0 && this.placed >= this.level.goal / 2);
  }
  *visit() {
    const lv = this.level, kind = lv.animal, info = ANIMALS[kind]; this.visits++; this.sinceVisit = 0; this.state = 'visit'; this.ui.tag(null); this.halo.visible = false;
    const az = this.rig.now.az + Math.PI / 2 + 0.22, dir = new V(Math.sin(az), 0, Math.cos(az)), a = (this.animal = makeAnimal(kind)), scale = 0.92; a.scale.setScalar(scale);
    a.rotation.y = Math.atan2(dir.z, -dir.x); this.scene.add(a); this.animalDir = dir; const stop = 7.6;
    // Ask only for food the player really has.
    const pantry = Object.entries(this.basket).flatMap(([f, n]) => Array(n).fill(f)).sort(() => Math.random() - 0.5); this.order = pantry.slice(0, lv.order); this.fed = 0;
    this.band.hoof(0.9); this.ui.toast(`${info.name} is hungry!`, 1.6); this.ui.coach('');
    this.rig.frame({ az: this.rig.now.az, el: 0.22, x: dir.x * 3.6, z: dir.z * 3.6, y: Math.max(3, this.tower.height * 0.45), h: Math.max(7.5, this.tower.height + 1.5), w: 13.5, ease: 3.4 });
    let r = 24, step = 0; const roll = (v) => { r -= v * this.dt; a.userData.wheels.forEach((w) => (w.rotation.z -= (v * this.dt) / 0.3)); step += v * this.dt; if (step > 1.7) { step = 0; this.band.hoof(0.5); } this.seat(a, dir, r); };
    yield () => { roll(Math.min(13, 1.2 + (r - stop) * 2.4)); return r <= stop + 0.05; };
    this.patience = lv.patience; this.ui.order(this); this.ui.basket(this, null, true); let beatT = 0; this.thrown = 0; this.fedAll = false;
    yield () => { this.patience -= this.dt; beatT -= this.dt; if (beatT < 0) { beatT = clamp(this.patience / lv.patience, 0.16, 0.8); this.band.hoof(0.75); a.userData.stomp = 1; } this.ui.patience(this.patience / lv.patience); return this.fedAll || (this.patience <= 0 && !this.thrown && this.fed < this.order.length); };
    this.ui.order(null); this.ui.basket(this, null, false);
    if (this.fedAll) {
      this.score[this.who] += 100; this.ui.score(this, this.who); this.ui.pop(this.mouth(), '+100', true); this.band.voice(this.level.animal); this.confetti(this.mouth(), 24);
      yield* this.spin(a); const face = a.rotation.y; for (let k = 0; k < 1; k += this.dt * 2.4) { a.rotation.y = face + Math.PI * ease(k); yield 0; }
      this.run(this.leave(a, dir, r)); this.animal = null; return;
    }
    // Too late.
    this.ui.toast('Watch out!', 1); this.band.rattle(); this.state = 'charge';
    for (let k = 0; k < 0.55; k += this.dt) { roll(-4.5); yield 0; }
    const t = this.tower; t.startPush(new V(dir.x * r, 0, dir.z * r), a.rotation.y); this.byAnimal = true;
    yield () => { roll(info.knock); t.pusher?.v.set(-dir.x * info.knock, 0, -dir.z * info.knock); return r < -34; };
    if (!this.over) this.topple();
  }
  seat(a, dir, r) { a.position.set(dir.x * r, Math.abs(r) < 7.4 ? 0 : -0.3, dir.z * r); }
  *spin(a) { for (let k = 0; k < 1; k += this.dt * 1.5) { a.position.y = -0.3 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.9; yield 0; } }
  *leave(a, dir, r) { for (let v = 1; r < 34; v += this.dt * 14) { r += v * this.dt; a.userData.wheels.forEach((w) => (w.rotation.z -= (v * this.dt) / 0.3)); this.seat(a, dir, r); yield 0; } this.scene.remove(a); }
  clearVisitor() { if (this.animal) this.scene.remove(this.animal); this.animal = null; this.byAnimal = false; this.ui.order(null); }
  mouth() { this.animal.updateWorldMatrix(true, true); return this.animal.userData.maw.getWorldPosition(new V()); }
  feed(f) {
    if (this.state !== 'visit' || !this.order || !(this.basket[f] > 0) || this.fed >= this.order.length || this.thrown || !this.ui.ordering) return;
    this.basket[f]--; this.ui.basket(this, null, true); this.thrown++; this.band.tap(3); this.run(this.toss(f));
  }
  *toss(f) {
    // The food leaves its button in the basket and arcs into an open mouth. Unwanted food meets a closed one.
    const a = this.animal, m = makeFood(f), cam = this.rig.cam, wanted = f === this.order[this.fed], [x, y] = this.ui.buttonAt(f), from = new V(x, y, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(7).add(cam.position);
    this.scene.add(m); a.userData.gape = 1; const size = 0.72;
    for (let k = 0; k < 1; k = Math.min(1, k + this.dt / 0.75)) {
      if (!wanted && k > 0.72) a.userData.gape = 0;
      m.position.lerpVectors(from, this.mouth(), k); m.position.y += Math.sin(k * Math.PI) * 2.2; m.rotation.set(k * 4, k * 6, 0); m.scale.setScalar(size * lerp(0.55, 1, Math.min(1, k * 3)) * (wanted ? clamp((1 - k) / 0.1, 0.25, 1) : 1)); yield 0;
    }
    if (wanted) { this.scene.remove(m); a.userData.gape = 0; a.userData.chew = 0.9; } else this.run(this.bounceOff(m, a));
    this.thrown--; a.userData.stomp = wanted ? 0.8 : 1.6; if (a !== this.animal) return;
    if (f === this.order[this.fed]) { this.fed++; this.band.gulp(); if (this.fed === this.order.length) this.run(this.swallow()); else { this.ui.order(this); this.patience += 1; } }
    else { this.mistakes++; this.patience -= 2; this.band.rattle(); this.band.voice(this.level.animal, 'no'); const left = this.order.slice(this.fed); if (left.some((x) => left.filter((y) => y === x).length > this.basket[x])) { // wasted what it wanted: it settles for what is left
        const rest = Object.entries(this.basket).flatMap(([k, n]) => Array(n).fill(k)); if (!rest.length) this.patience = Math.min(this.patience, 0.4); else this.order = [...this.order.slice(0, this.fed), ...rest.slice(0, left.length)]; } this.ui.order(this); }
  }

  /** Each player follows its own part. The carts roll round together to stay behind the tower as the camera moves. */
  /** Somebody tapped a player. Wake a dozing one for a trick; give a busy one a compliment. */
  tickle(m) {
    const how = m.userData.poke(); if (!how) return; const p = m.position.clone().setY(6.6), say = how === 'trick' ? WAKES : CHEERS;
    this.ui.pop(p, say[(this.said = ((this.said ?? -1) + 1)) % say.length]); how === 'trick' ? this.band.gag(m.userData.plays) : this.band.tap(3 + (this.said % 4));
  }
  playBand(dt, { phase, pair, bar }) {
    let turn = 0; const dances = this.level.groove >= 4, all = { 4: 'sax', 5: 'clarinet' }[this.level.groove] || 'palmas', full = this.band.joined(all); // the last part belongs to everybody
    // Afrobeat and second line dance together: knees land on every beat, and the weight goes left, right, left, right. Higher once the whole band is in.
    const dance = dances && this.band.rolling ? { step: Math.abs(Math.sin(phase * Math.PI)) * (full ? 1.7 : 1) * (this.level.groove === 5 && bar >= 0.5 && bar < 0.75 ? 1.7 : 1), // second line leaps into the big beat four
      nod: Math.max(0, 1 - phase * 2.6), sway: Math.cos(pair * Math.PI * 2) } : null;
    const hop = full && !dances ? Math.max(...this.band.moves(all).hit) : 0;
    if (['intro', 'pick', 'ai', 'done'].includes(this.state)) { turn = Math.atan2(Math.sin(this.rig.goal.az - this.bandAz), Math.cos(this.rig.goal.az - this.bandAz)) * (this.state === 'intro' ? 1 : 1 - Math.exp(-dt * 1.6)); this.bandAz += turn; }
    this.troupe.children.forEach((m, i) => {
      const off = SPOTS[i][1], key = m.userData.key, a = this.bandAz + Math.PI + off; m.position.set(Math.sin(a) * STAGE, -0.3, Math.cos(a) * STAGE); m.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a)); m.scale.setScalar(1.18);
      m.userData.axles.forEach((w) => (w.rotation.x += (turn * STAGE) / 0.31 / 1.18)); m.userData.act({ ...this.band.moves(key), awake: this.band.joined(key), shock: this.state === 'fall' || this.state === 'charge', cheer: this.cheer, time: this.time, sway: Math.sin(phase * Math.PI * 2), dance, dt, hop });
    });
  }
  *swallow() { this.ui.order(this); yield 0.85; this.fedAll = true; }
  *bounceOff(m, a) {
    a.userData.no = 0.7; const v = new V().subVectors(this.rig.cam.position, m.position).setY(0).setLength(3.2).setY(4.5);
    for (let t = 0; t < 1.1; t += this.dt) { v.y -= 16 * this.dt; m.position.addScaledVector(v, this.dt); if (m.position.y < 0.1) { m.position.y = 0.1; v.y *= -0.45; } m.rotation.x += this.dt * 6; m.scale.setScalar(0.72 * Math.min(1, (1.1 - t) * 4)); yield 0; } this.scene.remove(m);
  }

  // ---- the end ----
  topple() {
    if (this.over) return; this.over = true; this.culprit = this.byAnimal || this.moved || !this.turn ? this.who : 1 - this.who; // a tower that goes before anyone touches it was left that way by the last player
    const cause = this.byAnimal ? 'animal' : this.mode === 'solo' && this.culprit ? 'computer' : 'player';
    this.scripts = this.byAnimal ? this.scripts : []; this.tower.release(); this.hideGhosts(); this.halo.visible = false; this.ui.tag(null); this.ui.coach(''); this.ui.order(null);
    if (this.held?.carried) this.tower.drop(this.held, { layer: 99, slot: 0, pos: this.tower.pos(this.held) }); this.run(this.collapse(cause));
  }
  *collapse(cause) {
    this.state = 'fall'; this.tower.guard(this.bongo.position); this.band.stop(); this.band.roll(false); this.slow = 0.32; this.rig.shake = 0.7; this.ui.toast('¡Timba!', 2);
    this.rig.frame({ az: this.rig.now.az, el: 0.4, y: 2.2, h: 10, w: 15, ease: 1.9 }); yield 0.75; this.slow = 1; this.gloat = this.mode === 'solo' && cause !== 'computer'; if (this.mode === 'solo' && !this.gloat) this.run(this.concede()); yield 2.1; this.finish(cause);
  }
  /** Only a falling tower ends a game, and whoever brought it down has lost. Stars are kept either way: one for height, one for the animals, one for outlasting Don Bongó. */
  finish(cause) {
    const solo = this.mode === 'solo', won = solo && cause === 'computer', tall = this.placed >= this.level.goal;
    this.state = 'done'; this.over = true; this.cheer = won || !solo; this.band.stop();
    if (this.cheer) { this.band.fanfare(); this.confetti(new V(0, this.tower.height + 1, 0), 110); }
    // A loss belongs to Don Bongó: swing round to him, with the wreckage behind. So does a win: see how he is taking it.
    if (solo) this.shotBongo(won ? 1 : 0);
    this.ui.result(this, { won, cause, earned: [tall, !this.mistakes && cause !== 'animal' && (won || tall), won] });
  }
  /** Tall enough for the star, and still going. */
  *milestone() {
    this.tall = true; this.confetti(new V(0, this.tower.height + 1.2, 0), 60); this.band.roll(); this.ui.milestone(this); yield 1.9;
  }

  shotBongo(room = 0) { const b = this.bongo.position; this.rig.frame({ az: Math.atan2(b.x, b.z) + 1.02, el: 0.13 + room * 0.05, x: b.x, y: 1.5 + room * 0.45, z: b.z, h: 4.3 + room * 1.5, w: 5 + room, ease: 1.5 }); }
  /** Don Bongó has lost. Half the time he is a good sport about it. The other half he is not, and then every second time something of his own hits the ground. */
  *concede() {
    const f = this.bongo.userData.fury;
    if (!this.moods?.length) this.moods = ['fine', 'fine', 'cross', 'throw'].sort(() => Math.random() - 0.5); const mood = this.moods.pop(); // dealt like cards, so no mood hogs the evening
    if (mood === 'fine') {
      yield 1.7; this.sport = true; f.nice = true; f.t = 0; let said = false, down = false;
      yield () => { f.t += this.dt; if (!said && f.t > 0.9) { said = true; this.band.voice('bongo', 'nice'); } if (f.clap < 0.25 && !down) { down = true; this.band.clap(); } else if (f.clap > 0.5) down = false; if (f.t > 11) { f.t = 2.9; } return false; };
    }
    this.sulk = true; yield 2.2; this.band.voice('bongo');
    if (mood === 'throw') { yield 1.5; f.act = (this.threw = this.threw === 'hat' ? 'drum' : 'hat'); f.t = 0; yield () => { f.t += this.dt; return f.gone; }; this.run(this.hurl(f.gone, f.act)); yield () => { f.t += this.dt; return f.t > 2.6; }; f.act = null; }
    for (;;) { yield rnd(5, 9); this.band.voice('bongo'); }
  }
  *hurl(m, what) {
    this.scene.attach(m); this.flung = m; const face = this.bongo.rotation.y, v = new V(Math.cos(face) * 1.7 + Math.sin(face) * 2.1, -9, -Math.sin(face) * 1.7 + Math.cos(face) * 2.1), spin = new V(rnd(-3, 3), rnd(2, 5), -9), half = what === 'hat' ? 0.05 : 0.36, end = new THREE.Quaternion(), q = new THREE.Quaternion(), e = new THREE.Euler(); let hits = 0;
    while (hits < 5) {
      v.y -= 22 * this.dt; m.position.addScaledVector(v, this.dt); m.quaternion.premultiply(q.setFromEuler(e.set(spin.x * this.dt, spin.y * this.dt, spin.z * this.dt)));
      const floor = (Math.hypot(m.position.x, m.position.z) < 6.8 ? 0 : -0.3) + half; if (m.position.y < floor) { m.position.y = floor; if (!hits) { this.rig.shake = 0.22; v.y = -11; } this.band.bounce(what, Math.min(1, -v.y / 9)); v.y *= -0.5; v.x *= 0.62; v.z *= 0.62; spin.multiplyScalar(0.6); hits++; }
      if (hits > 2) m.quaternion.slerp(end.setFromEuler(e.set(what === 'hat' ? 0.03 : Math.PI / 2, face, 0)), 1 - Math.exp(-this.dt * 14)); yield 0;
    }
    if (what === 'drum') for (let r = 1.6; r > 0.03; r *= Math.exp(-this.dt * 1.8)) { m.position.addScaledVector(v.set(Math.cos(face), 0, -Math.sin(face)), r * this.dt); m.rotateY(-(r * this.dt) / 0.36); yield 0; } // the drum rolls off a little way
  }

  /** Don Bongó shuffles round so he is always in view, behind the tower to the left. */
  seatBongo(k) { const a = this.rig.goal.az, x = -5.6, z = -5.2, to = new V(Math.cos(a) * x + Math.sin(a) * z, -0.3, -Math.sin(a) * x + Math.cos(a) * z), b = this.bongo; b.position.lerp(to, k); b.rotation.y = Math.atan2(b.position.z, -b.position.x) + 0.45; }

  // ---- shots ----
  shotTower(el = 0.27, soft) { const h = this.tower.height + 0.6; this.rig.frame({ az: this.rig.diagonal() + 0.12, el, y: h * 0.48, h: Math.max(6.4, h * 1.04), w: 6.6, depth: 2, ease: soft ? 1.7 : 2.6 }); }
  /** Over the shoulder and down onto the top, looking along the row so left and right are obvious. */
  shotTop() { const s = this.slot, n = Math.atan2(s.axis.x, s.axis.z), o = [0, 1].map((k) => n + k * Math.PI), a = o.sort((x, y) => Math.cos(this.rig.now.az - y) - Math.cos(this.rig.now.az - x))[0]; this.rig.frame({ az: a + 0.32, el: 0.72, y: s.pos.y - 0.3, h: 6.4, w: 7, ease: 3 }); }

  // ---- markers ----
  glow(b, color, grow = 0.13) { const m = this.halo; if (!b) { m.visible = false; return; } m.visible = true; m.position.copy(b.mesh.position); m.quaternion.copy(b.mesh.quaternion); m.scale.set(b.len + grow, this.tower.H + grow, this.tower.W + grow); m.material.color.set(color); }
  showGhosts() { this.ghosts.forEach((m, i) => { const s = this.open[i]; m.visible = Boolean(s); if (s) { m.position.copy(s.pos); m.rotation.y = s.yaw; m.userData.slot = s; } }); }
  hideGhosts() { this.ghosts.forEach((m) => (m.visible = false)); }
  gripOf(b) { b.risk = this.tower.grip(b); return GRIPS[b.risk]; }

  makeConfetti() { const n = 140; this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.05, 0.26), new THREE.MeshBasicMaterial(), n); this.bits.frustumCulled = false; this.flakes = Array.from({ length: n }, () => ({ life: 0, p: new V(0, -50, 0), v: new V(), r: rnd(0, 6) })); const c = new THREE.Color(); this.flakes.forEach((f, i) => this.bits.setColorAt(i, c.set(['#f8c71c', '#e6412c', '#1f97e2', '#5fc99b', '#ff7fb0', '#fff'][i % 6]))); this.scene.add(this.bits); }
  confetti(p, n) { for (const f of this.flakes) { if (n <= 0) break; if (f.life > 0) continue; n--; f.life = rnd(0.9, 2.2); f.p.copy(p); f.v.set(rnd(-4, 4), rnd(3, 9), rnd(-4, 4)); } }

  // ---- clock ----
  tick(real) {
    const dt = (this.dt = Math.min(0.05, real) * this.slow); this.time += dt;
    const t = this.tower, lv = this.level;
    if (lv && t.world) {
      let g = null; this.lilt = (this.lilt ?? 1) + ((this.away ? 0 : 1) - (this.lilt ?? 1)) * (1 - Math.exp(-dt * 4)); const k = lv.tilt && !['menu', 'intro'].includes(this.state) ? ((lv.tilt * Math.PI) / 180) * this.lilt : 0;
      this.lean = { x: k * Math.sin(this.time * 0.8), z: k * Math.sin(this.time * 0.57 + 1) }; if (lv.tilt) g = { x: GRAVITY * Math.sin(this.lean.x), y: -GRAVITY, z: GRAVITY * Math.sin(this.lean.z) };
      this.acc = Math.min(this.acc + dt, 0.05); if (this.away) this.acc = 0; if (this.state !== 'intro') while (this.acc >= DT) { this.acc -= DT; t.step(g); this.watchPull(); }
      t.sync(this.state === 'intro' ? 1 : this.acc / DT);
      if (!this.over && !['menu', 'intro', 'done'].includes(this.state)) { const f = t.fallen().filter((b) => !b.dying); if (f.length >= 4) this.topple(); }
    }
    if (!this.away) for (const s of [...this.scripts]) { // everything waits while you are off exploring
      if (typeof s.wait === 'function') { if (!s.wait()) continue; s.wait = 0; }
      if ((s.wait -= dt) > 0) continue;
      const r = s.gen.next(); if (r.done) this.scripts = this.scripts.filter((x) => x !== s); else s.wait = r.value;
    }
    this.animate(dt);
  }
  animate(dt) {
    const beat = this.band.beat(), p = beat.phase, bop = Math.max(0, 1 - p * 3.2), b = this.bongo, a = this.animal;
    if (b) { if (['pick', 'ai'].includes(this.state)) this.seatBongo(1 - Math.exp(-dt * 2)); this.smug += ((this.gloat ? 1 : 0) - this.smug) * (1 - Math.exp(-dt * 3.2)); const s = this.smug, f = b.userData.fury; f.k += ((this.sulk ? 1 : 0) - f.k) * (1 - Math.exp(-dt * 7)); f.cross += ((this.sulk && f.k > 0.97 ? 1 : 0) - f.cross) * (1 - Math.exp(-dt * 2.2));
      // Gloating: he turns to face you, leans back and chuckles in little bursts.
      const laugh = s * Math.max(0, Math.sin(this.time * 1.5)) * Math.abs(Math.sin(this.time * 10));
      if (this.gloat || this.sulk || this.sport) { const g = this.rig.goal, to = Math.atan2(-(g.z + Math.cos(g.az) * g.dist - b.position.z), g.x + Math.sin(g.az) * g.dist - b.position.x), d = to - 0.16 - b.rotation.y; b.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 3)); }
      b.scale.y = 0.92 - bop * 0.05 * (1 - s) + laugh * 0.03; b.rotation.z = Math.sin(p * Math.PI * 2) * 0.03 * (1 - s) + s * 0.1 + laugh * 0.02; if (f.k > 0.02 && !f.act) { b.scale.y -= f.k * 0.03 * (1 + Math.sin(this.time * 3)); b.rotation.y += f.cross * Math.sin(this.time * 6) * 0.35 * dt * 6 * Math.max(0, Math.sin(this.time * 0.9)); } b.rotation.z -= f.bow; b.userData.play(this.band.moves('bongo').lift, s, this.time); }
    if (this.troupe) this.playBand(dt, beat);
    if (a) { const u = a.userData; u.stomp = Math.max(0, (u.stomp || 0) - dt * 4); u.body.position.y = Math.sin(Math.min(1, u.stomp) * Math.PI) * 0.22; 
      // Mouth: wide for food in the air, a quick chew afterwards, and little hopeful gapes while it waits.
      u.chew = Math.max(0, (u.chew || 0) - dt); u.no = Math.max(0, (u.no || 0) - dt); const beg = this.ui.ordering && !this.thrown ? 0.32 * Math.max(0, Math.sin(this.time * 4.2)) : 0;
      const want = u.chew ? Math.abs(Math.sin(u.chew * 14)) * 0.38 : Math.max(u.gape || 0, beg); u.open = (u.open || 0) + (want - (u.open || 0)) * (1 - Math.exp(-dt * (want > (u.open || 0) ? 14 : 26))); u.setMouth(u.open);
      u.head.rotation.z = Math.sin(this.time * 9) * (0.05 + u.stomp * 0.16) * (1 - u.open) + u.open * 0.2; u.head.rotation.x = Math.sin(this.time * 6.3) * 0.09 * (1 - u.open); u.head.rotation.y = Math.sin(u.no * 27) * 0.35 * Math.min(1, u.no * 3); }
    if (this.state === 'place' || this.state === 'aiPlace') this.ghosts.forEach((m) => { if (!m.visible) return; const s = m.userData.slot, on = s === this.slot; m.position.copy(s.pos).addScaledVector(s.axis, on ? this.offset || 0 : 0); m.rotation.y = s.yaw + (on ? this.skew || 0 : 0); m.material.color.set(on && !this.offset ? '#8dff9f' : '#ffffff'); // where it would land now, green when it is true
      m.scale.set(this.tower.L, this.tower.H, this.tower.W).multiplyScalar(on ? 1 + bop * 0.07 : 0.94); m.material.opacity = on ? 0.62 + bop * 0.3 : 0.14; });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new V();
    this.flakes.forEach((f, i) => { if (f.life > 0) { f.life -= dt; f.v.y -= 9 * dt; f.v.multiplyScalar(1 - dt); f.p.addScaledVector(f.v, dt); f.r += dt * 7; } one.setScalar(f.life > 0 ? Math.min(1, f.life * 2) : 0); this.bits.setMatrixAt(i, m4.compose(f.p, q.setFromEuler(e.set(f.r, f.r * 1.3, i)), one)); }); this.bits.instanceMatrix.needsUpdate = true;
  }
}
