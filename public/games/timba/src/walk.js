// The way off the stage. In the Afro-futurism level the huts are real places: tap one while the tower is waiting for you
// and you can walk round the village, go inside, and see who sits out the back. The game holds still until you return.
import * as THREE from 'three';
import { makeElder } from './elder.js';
import { makeGallery } from './gallery.js';
import { makeGoat, makePen } from './goats.js';
import { ARTWORKS, paintWork } from './artworks.js';
import { FOODS } from './config.js';
import { bake } from './toys.js';
import { at, hash } from './desert.js';
import { TALK } from './pitches.js';
import { wire } from './current.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, ease = (t) => t * t * (3 - 2 * t), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (id) => document.getElementById(id);
const EYE = 2.6, FLOOR = -0.3, BODY = 0.75, PACE = 6.4, HOME = 7; // HOME: whose back wall the old man leans on
const HUT = (i) => [0, 4].includes(i % 7), DOOR = V3(0, 0, 2.5), STEP = V3(0, 0, 7.4);
// Four huts: pictures in one, goats in another. Nobody comes to the door of the other two.
const ROOMS = { 7: { make: makeGallery, hint: 'Tap a picture to go and look at it.' }, 4: { make: makePen, hint: 'Throw them something. The bubbles say who wants what.' } };
const EXCUSES = ['Knock, knock. Somebody in there is asleep.', 'Knock, knock. The snoring gets louder.', 'Knock, knock. “Try the goats,” says a voice.', 'Knock, knock. “We gave last week,” says a voice.'];
// What you cannot walk through, per kind of prop: [x, z, radius] in the prop's own space.
const SOLID = { 0: [[0, -3.4, 4.95]], 1: [[0, 0, 4.2]], 2: [[-3.3, -4, 2.7], [0, -4, 2.7], [3.3, -4, 2.7], ...[2, 2.9, 3.8, 4.7, 5.6].flatMap((x) => [[x, 3, 0.5], [-x, 3, 0.5]])], 3: [[2.6, -4.4, 0.9], [-2.4, 1.4, 1.5]], 5: [[-3.6, -2.4, 1.9], [-0.9, -3.2, 2.2], [2.3, -2.6, 1.9], [4.7, -1.4, 1.4], [-5.6, -1.2, 1.3]], 6: [[-2.6, -2.6, 0.9], [3.8, -4, 0.8], [1.2, 1.4, 1.4], [2.8, 2, 0.9]] }; SOLID[4] = [...SOLID[0], [-4.4, 2.2, 1.6]];

export class Stroll {
  constructor({ scene, cam, game, band, ui, sun, layout }) {
    Object.assign(this, { scene, cam, game, band, ui, sun, layout, active: false, inside: false, keys: {}, lens: cam.fov }); this.pos = V3(); this.yaw = 0; this.pitch = 0; this.speed = 0; this.step = 0; this.side = 1; this.ray = new THREE.Raycaster();
    this.shell = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.9, 8.6, 20).translate(0, 4.3, -3.4)); // a stand-in for a whole hut, only ever used for pointing at
    const glow = document.createElement('canvas'), g = glow.getContext('2d'); glow.width = glow.height = 128; const f = g.createRadialGradient(64, 64, 6, 64, 64, 64); f.addColorStop(0, 'rgba(255,214,110,1)'); f.addColorStop(0.45, 'rgba(255,168,48,.62)'); f.addColorStop(1, 'rgba(255,140,30,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    this.trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.7, 9.4, 16).translate(0, 4.7, 0)); this.crown = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12).scale(6.4, 3.6, 5.4).translate(0, 11.4, 0)); this.trees = [];
    this.light = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glow), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.light.visible = false; this.beckon = 0;
    $('back').onclick = () => this.leave(); this.offers = 0; $('buy').onclick = () => this.deal(true); $('pass').onclick = () => this.deal(false); $('wander').onclick = (e) => { this.wander(); if (e.detail) $('wander').blur(); }; this.idle = 0; this.calls = 0; this.knocks = 0;
    $('trough').append(...FOODS.map((f, i) => { const b = document.createElement('button'), im = document.createElement('img'); b.className = 'food'; b.title = `${f} (${i + 1})`; b.ariaLabel = `Throw a ${f}`; b.dataset.food = f; im.alt = ''; b.append(im); b.onclick = () => this.throwFood(f); return b; }));
  }
  /** Called when the village is built. */
  settle(world) {
    this.world = world; this.props = world.userData.props; this.huts = this.props.filter((m, i) => { m.userData.no = i; return HUT(i); }); this.trees = this.props.filter((m, i) => i % 7 === 1).map((m) => wire(m, calm)); world.updateMatrixWorld(true); world.add(this.light);
    const home = this.props[HOME]; this.elder = makeElder(); this.elder.position.copy(home.localToWorld(V3(1.3, 0, -9.7))); this.elder.rotation.y = home.rotation.y + Math.PI / 2 - 0.3; this.elder.scale.setScalar(1.12); world.add(this.elder); this.elder.updateMatrixWorld(true); for (let i = 0; i < 300; i++) this.elder.userData.tick(0.04); // he has been at it a while
    this.solid = this.props.flatMap((m, i) => SOLID[i % 7].map(([x, z, r]) => { const p = m.localToWorld(V3(x, 0, z)); return [p.x, p.z, r]; })); const e = this.elder.position; this.solid.push([e.x, e.z, 1.35], [0, 0, 7.4]);
    for (const [x, z, r] of [[1.35, 1.45, 0.9], [0.55, -1.5, 0.5]]) { const p = this.elder.localToWorld(V3(x, 0, z)); this.solid.push([p.x, p.z, r]); }
    for (let i = 0; i < 18; i++) { const a = i * 2.4 + 0.3, r = 38 + hash(i) * 20; this.solid.push([Math.cos(a) * r, Math.sin(a) * r, 0.7]); } // thorn trees further out
    for (const m of this.huts) if (!ROOMS[m.userData.no]) { const d = bake(new THREE.Group().add(...[-0.78, -0.26, 0.26, 0.78].map((x, i) => at('slab', i % 2 ? '#7a4a2c' : '#8a5836', [x, 1.9, 1.42], [0.5, 3.75 - (i % 3) * 0.06, 0.1])), ...[0.7, 3].map((y) => at('slab', '#4a2b1a', [0, y, 1.49], [2.05, 0.22, 0.08])), at('slab', '#4a2b1a', [0, 1.85, 1.49], [2.6, 0.18, 0.08], [0, 0, 0.98]), at('ring', '#d9a032', [0.72, 1.9, 1.52], [0.3, 0.3, 0.5]))); m.add(d); } // a plank door, shut
    this.zone = { elder: new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8)) }; this.zone.elder.position.copy(e).setY(1.3); this.zone.elder.updateMatrixWorld(true);
  }
  get here() { return this.world?.parent?.parent === this.scene; } // the village is the set on stage
  hutOn(ray) { let best = null, near = Infinity; if (!this.here) return null; for (const m of this.huts) { if (!m.visible) continue; this.shell.matrixWorld.copy(m.matrixWorld); const h = ray.intersectObject(this.shell, false)[0]; if (h && h.distance < near) { near = h.distance; best = m; } } return best; }
  /** The baobab under the pointer, judged by its trunk and the spread of its crown. */
  treeOn(ray) { let best = null, near = Infinity; if (!this.here) return null; for (const m of this.trees) { if (!m.visible) continue; for (const s of [this.trunk, this.crown]) { s.matrixWorld.copy(m.matrixWorld); const h = ray.intersectObject(s, false)[0]; if (h && h.distance < near) { near = h.distance; best = m; } } } this.gap = near; return best; }
  /** A tap on a baobab sends a current up it. */
  spark(tree) { if (tree.userData.zap()) this.band.surge(); }
  /** Pointing at a hut from the stage: a light comes on behind the curtain. */
  tease(hut) { if (hut === this.teased) return; this.teased = hut; if (hut) { this.place(hut); this.band.tap(2); } }
  /** The lines on a baobab brighten a little under the pointer. */
  hum(tree = null) { for (const m of this.trees) m.userData.warm = m === tree; }
  place(hut) { this.world.updateMatrixWorld(true); this.light.position.copy(this.world.worldToLocal(hut.localToWorld(V3(0, 2.1, 1.75)))); this.light.rotation.y = hut.rotation.y; }

  get free() { const g = this.game; return this.here && !this.active && g.state === 'pick' && !g.bot && !g.away && document.body.dataset.view === 'play'; }
  /** The huts on show from here, the one nearest the middle of the view first. */
  ahead(all) { const c = this.cam, d = V3(0, 0, -1).applyQuaternion(c.quaternion).setY(0).normalize(); return this.huts.filter((m) => ROOMS[m.userData.no]).map((m) => { const p = m.localToWorld(V3(0, 1.95, 1.15)), s = p.clone().project(c); return { m, seen: m.visible && s.z < 1 && Math.abs(s.x) < 0.92 && Math.abs(s.y) < 0.92, dot: p.sub(c.position).setY(0).normalize().dot(d) }; }).filter((o) => all || o.seen).sort((a, b) => b.dot - a.dot).map((o) => o.m); }
  /** The hut button: straight down to whichever hut you are facing. */
  wander() { if (this.free) this.begin(this.ahead(true)[0]); }
  /** Until you have found your own way in, a doorway lights up now and then while you think about your move. */
  invite(dt) {
    const b = $('wander'), known = Boolean(this.ui.saved.village); if (b.hidden === (known && this.here)) b.hidden = !b.hidden; if (b.disabled === this.free) b.disabled = !b.disabled;
    if (known || !this.free || this.teased) { this.idle = 3; return false; } const was = this.idle; this.idle = (this.idle + dt) % 9; if (this.idle < was) { const seen = this.ahead(); if (seen.length) this.place(seen[this.calls++ % seen.length]); else this.idle = 4; } return this.idle < 3;
  }

  // ---- coming and going ----
  begin(hut) {
    if (this.active) return; const g = this.game; this.ui.keep('village'); g.away = true; g.halo.visible = false; this.ui.tag(null); this.tease(null); this.world.rotation.set(0, 0, 0); this.world.updateMatrixWorld(true); this.active = true; this.inside = false; this.goal = null; this.keys = {}; this.hintT = 0; this.sunAz = null;
    this.dress(); const spot = hut.localToWorld(STEP.clone()), to = hut.localToWorld(V3(0, 0, -3)); this.pos.set(spot.x, 0, spot.z); this.face(to); this.pitch = 0.02; this.fly = { t: 0, for: 2.1, from: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov };
    document.body.dataset.view = 'walk'; this.ui.coach(''); $('stroll').hidden = false; this.say('Drag to look around. Tap where you want to walk.'); this.band.roll();
  }
  /** What stands outside to tell you which hut is which: a picture by one door, and at the other a kid keeping watch. Made the first time you visit. */
  dress() {
    if (this.scout?.parent) return; const hut = (no) => this.huts.find((m) => m.userData.no === no), map = new THREE.CanvasTexture(paintWork(ARTWORKS[0])), sign = new THREE.Group(), pic = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.74), new THREE.MeshBasicMaterial({ map, color: '#e8d2ba' })); map.colorSpace = THREE.SRGBColorSpace; pic.position.z = 0.09;
    sign.add(at('slab', '#2a1512', [0, 0, 0], [1.7, 2.1, 0.12]), at('slab', '#d9a032', [0, 0, 0.04], [1.5, 1.9, 0.07]), pic); sign.position.set(2.25, 1.12, 1.75); sign.rotation.set(-0.13, 0.12, 0); hut(7).add(sign);
    this.scout = makeGoat('kid'); this.scout.userData.base.set(0.15, 0.02, 1.5); this.scout.rotation.y = -Math.PI / 2; hut(4).add(this.scout); this.solid.push(...[V3(0, 0, 0)].map(() => { const p = hut(7).localToWorld(V3(2.25, 0, 1.9)); return [p.x, p.z, 0.5]; }));
  }
  /** Back to the table. From indoors there is a blink first. */
  leave() { if (!this.active || this.going || this.fade) return; if (this.inside) return this.blink(() => { this.step0(); this.leaveNow(); }); this.leaveNow(); }
  leaveNow() { this.going = { t: 0, for: 1.7, from: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov }; this.plaque(null); this.quiet(); this.say(''); $('stroll').hidden = true; }
  step0() { this.inside = false; this.band.muffle(false); this.trough(false); this.outAt(this.hut || this.huts[0]); this.show(0); }
  end() { this.active = false; this.going = this.fly = this.goal = this.fade = null; this.inside = false; $('veil').style.opacity = 0; $('stroll').hidden = true; this.trough(false); this.plaque(null); this.quiet(); this.say(''); this.band.muffle(false); this.game.away = false; this.cam.fov = this.lens; this.cam.near = 0.5; this.cam.rotation.order = 'XYZ'; this.cam.updateProjectionMatrix(); if (document.body.dataset.view === 'walk') document.body.dataset.view = 'play'; }
  blink(mid) { this.fade = { t: 0, mid }; this.goal = null; }
  enter(hut) {
    if (this.fade) return; const room = ROOMS[hut.userData.no]; this.band.hoof(0.5); if (!room) { this.hintT = 0; return this.say(EXCUSES[this.knocks++ % EXCUSES.length]); } this.hut = hut;
    this.blink(() => {
      const h = (this.hall = room.make()); this.inside = true; this.band.muffle(true); this.pos.set(0, 0, h.size - 2.4); this.yaw = 0; this.pitch = 0.05; this.show(0); if (!room.been) { room.been = true; this.say(room.hint); this.hintT = 0; }
      if (h.goats) { h.on = (what, o, asked) => this.goats(what, o, asked); h.open(innerWidth < innerHeight); this.trough(true); this.goal = { go: V3(0, 0, innerWidth > innerHeight ? 3.3 : 5.4), look: V3(0, 1.95, -2), best: Infinity, stuck: 0 }; }
    });
  }
  // ---- goats ----
  /** The food along the bottom of the screen, and a bubble over every goat that has a wish. */
  trough(on) {
    $('trough').classList.toggle('up', on); $('stroll').classList.toggle('fed', on); $('trough').querySelectorAll('button').forEach((b) => { b.disabled = !on; b.firstChild.src ||= this.ui.icons[b.dataset.food]; }); if (!on) $('wishes').replaceChildren(); else $('wishes').replaceChildren(...this.hall.goats.map((o) => { const e = document.createElement('div'), im = document.createElement('img'); e.className = 'wish'; im.alt = ''; e.append(im); o.tag = e; return e; }));
  }
  throwFood(f) {
    const h = this.hall; if (!this.inside || !h?.goats || this.fade) return; const r = $('trough').querySelector(`[data-food=${f}]`).getBoundingClientRect(), from = V3(((r.left + r.width / 2) / innerWidth) * 2 - 1, 1 - ((r.top + r.height / 2) / innerHeight) * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize().multiplyScalar(2).add(this.cam.position);
    if (h.feed(f, from)) this.band.tap(3); else { this.hintT = 0; this.say(h.hungry ? 'One at a time. They have only got the one mouth each.' : 'They could not eat another thing. Come back in a minute.'); }
  }
  goats(what, o, asked) {
    const g = this.game; if (what === 'ate') { this.band.gulp(); this.band.voice(o.who); if (!asked && !this.told) { this.told = true; this.hintT = 0; this.say('Nobody asked for that. The big one does not mind.'); } }
    if (what === 'call') this.band.voice(o.who, 'beg'); if (what === 'full') this.band.voice(o.who, 'burp');
    if (what === 'all') { this.hintT = 0; if (this.paid === g.score) return this.say('Everybody is full again.'); this.paid = g.score; g.score[g.who] += 60; this.ui.score(g, g.who); this.band.clap(); this.say('Everybody is full. The goats give you 60 points. Do not ask where they got them.'); }
  }
  wishes() {
    const h = this.hall; if (!h?.goats) return; for (const o of h.goats) { const e = o.tag, f = o.who === 'billy' ? FOODS[Math.floor(performance.now() / 420) % FOODS.length] : o.wish, on = !this.fade && !o.full && f && o.wait <= 0 && !o.gape, p = o.g.userData.brow().add(V3(0, o.who === 'billy' ? 0.95 : 0.42, 0)).project(this.cam); if (f && e.dataset.f !== f) { e.dataset.f = f; e.firstChild.src = this.ui.icons[f]; } e.classList.toggle('show', Boolean(on) && p.z < 1); e.style.left = `${clamp((p.x * 0.5 + 0.5) * innerWidth, 36, innerWidth - 36).toFixed(1)}px`; e.style.top = `${Math.max(118, (0.5 - p.y * 0.5) * innerHeight).toFixed(1)}px`; }
  }
  exit() { if (this.fade) return; this.blink(() => { this.step0(); }); }
  outAt(hut) { const p = hut.localToWorld(DOOR.clone().add(V3(0, 0, 0.9))); this.pos.set(p.x, 0, p.z); this.face(hut.localToWorld(V3(0, 0, 20))); this.pitch = 0.03; }
  face(p) { this.yaw = Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)); }

  // ---- words ----
  say(text) { const h = $('hint'); if (text) h.textContent = text; h.classList.toggle('show', Boolean(text)); }
  plaque(w) { if (w === this.reading) return; this.reading = w; const p = $('plaque'); if (w) { p.firstElementChild.textContent = w.title; p.lastElementChild.textContent = w.note; } p.classList.toggle('show', Boolean(w)); }

  // ---- hands ----
  aim(e) { this.ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), this.cam); return this.ray; }
  /** What a tap here would do: { go: where to walk, look: what to face, then: what happens on arrival }. */
  pick(e) {
    const ray = this.aim(e), flat = (y) => ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), -y), V3());
    if (this.inside) {
      const h = this.hall, hit = ray.intersectObjects([...h.works.map((w) => w.picture), h.door], false)[0]; if (hit?.object === h.door) return { hot: true, go: V3(0, 0, h.size - 1.6), then: () => this.exit() }; const pet = h.goats?.find((o) => ray.intersectObject(o.touch, false).length); if (pet) return { hot: true, now: () => { h.poke(pet); this.band.voice(pet.who, 'beg'); } }; if (hit) { const w = h.works[hit.object.userData.work]; return { hot: true, go: V3(w.x, 0, w.z), look: hit.object.getWorldPosition(V3()) }; }
      const p = flat(0); return p && Math.hypot(p.x, p.z) < h.size && !(p.z < h.front) ? { go: p } : null;
    }
    if (ray.intersectObject(this.zone.elder, false).length && this.pos.distanceTo(this.elder.position) < 14) { const p = this.elder.localToWorld(V3(3.3, 0, 0.5)); return { hot: true, go: p, look: this.elder.localToWorld(V3(0.1, 2.05, 0)), then: () => this.greet() }; }
    const tree = this.treeOn(ray), hut = this.hutOn(ray); if (tree && !(hut && hut.position.distanceTo(this.pos) < tree.position.distanceTo(this.pos))) return { hot: true, tree, now: () => this.spark(tree) };
    const p = flat(FLOOR), far = p ? p.distanceTo(this.cam.position) : Infinity; if (hut) { const d = hut.localToWorld(DOOR.clone()), front = hut.worldToLocal(this.pos.clone()).z > -1; if (front && far > d.distanceTo(this.cam.position) - 2) return { hot: true, go: d, look: hut.localToWorld(V3(0, 1.9, -3)), then: () => this.enter(hut) }; }
    return p && far < 60 ? { go: p } : null;
  }
  down(e) { this.press = { x: e.clientX, y: e.clientY, at: [e.clientX, e.clientY], id: e.pointerId, moved: false }; }
  move(e, canvas) {
    const d = this.press; if (!d) { if (e.pointerType === 'mouse' && !this.fly && !this.going) { const t = this.pick(e); this.hum(t?.tree); canvas.style.cursor = t?.hot ? 'pointer' : 'grab'; } return; } if (d.id !== e.pointerId) return;
    const k = (this.cam.fov * Math.PI) / 180 / innerHeight; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true; if (d.moved) { this.yaw += (e.clientX - d.at[0]) * k * 1.25; this.pitch = clamp(this.pitch + (e.clientY - d.at[1]) * k * 1.1, -0.9, 1.1); if (this.goal) this.goal.look = null; canvas.style.cursor = 'grabbing'; } d.at = [e.clientX, e.clientY];
  }
  up(e) { const d = this.press; this.press = null; if (!d || d.moved || e.type !== 'pointerup' || this.fly || this.going || this.fade) return; const t = this.pick(e); if (!t) return; if (t.now) return t.now(); this.goal = { ...t, best: Infinity, stuck: 0 }; this.band.tap(1); }
  key(e, on) {
    const k = { ArrowUp: 'f', w: 'f', ArrowDown: 'b', s: 'b', a: 'l', d: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', q: 'tl', e: 'tr' }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (on && e.key === 'Escape') { this.leave(); return true; }
    if (on && this.inside && this.hall.goats && /^[1-5]$/.test(e.key)) { if (!e.repeat) this.throwFood(FOODS[e.key - 1]); return true; }
    if (on && (e.key === ' ' || e.key === 'Enter')) { if (!this.inside && this.pos.distanceTo(this.elder.position) < 6) this.greet(); return true; } if (!k) return false; this.keys[k] = on; if (on) this.goal = null; return true;
  }
  /** Everybody who comes round the back gets offered something. */
  greet() {
    if (this.selling) return; const o = (this.selling = TALK[this.offers++ % TALK.length]), g = this.game, free = !o.price, broke = g.score[g.who] < o.price; this.elder.userData.talking = true; this.band.voice('elder', 'sell'); this.line(o.say, 0); this.say('');
    $('buy').textContent = free ? 'What does that mean?' : broke ? 'I cannot afford it' : `Buy it for ${o.price} points`; $('pass').textContent = free ? 'I understand' : 'No, thank you'; $('deal').hidden = false;
  }
  deal(yes) {
    const o = this.selling, g = this.game, who = g.who; if (!o) return; this.selling = null; this.elder.userData.talking = false; $('deal').hidden = true; let word = o.price ? (yes ? o.yes : o.no) : yes ? o.more : o.bye;
    if (yes && o.price) { if (g.score[who] < o.price) word = `On the house, then. ${word}`; else g.score[who] -= o.price; if (o.gives === 'fix') g.fixes[who]++; else if (o.gives && o.gives in g.basket) { g.basket[o.gives] = Math.min(9, g.basket[o.gives] + 1); this.ui.basket(g); } this.ui.score(g, who); this.band.gulp(); }
    this.line(word, 6.5); if (this.elder.userData.greet()) setTimeout(() => this.active && this.band.voice('elder'), 2700);
  }
  /** His words, in a bubble beside his head. secs 0 keeps it up until you answer. */
  line(text, secs) { $('words').textContent = text; $('spiel').classList.add('show'); this.hush = secs || Infinity; }
  quiet() { $('spiel').classList.remove('show'); $('deal').hidden = true; this.selling = null; this.hush = 0; if (this.elder) this.elder.userData.talking = false; }
  bubble(dt) {
    if (!(this.hush > 0)) return; this.hush -= dt; if (this.hush <= 0 || this.inside || this.fade || this.going || this.pos.distanceTo(this.elder.position) > 9) return this.quiet();
    const e = $('spiel'), p = this.elder.localToWorld(V3(0.5, 2.3, 0)).project(this.cam), x = (p.x * 0.5 + 0.5) * innerWidth, y = (0.5 - p.y * 0.5) * innerHeight, w = e.offsetWidth, h = e.offsetHeight, side = x - w - 0.16 * innerHeight > 12; e.classList.toggle('below', !side); e.style.visibility = p.z < 1 ? '' : 'hidden';
    e.style.transform = side ? `translate(${Math.round(x - w - 0.16 * innerHeight)}px, ${Math.round(clamp(y - h * 0.5, 72, innerHeight - h - 16))}px)` : `translate(${Math.round((innerWidth - w) / 2)}px, ${Math.round(innerHeight - h - 24)}px)`;
  }

  // ---- each frame ----
  /** Runs all the time in the village, on stage or off. The rig has already placed the camera for the game. */
  tick(dt) {
    if (!this.here) { if (this.active) this.end(); $('wander').hidden = true; return; } for (const m of this.trees) m.userData.tick(dt); const call = this.invite(dt); this.elder.userData.him.visible = this.active; if (this.scout) this.scout.visible = this.active && !this.inside; if (!this.inside) this.elder.userData.tick(dt);
    this.beckon += ((this.active ? 0 : this.teased ? 1 : call ? 0.85 : 0) - this.beckon) * (1 - Math.exp(-dt * (call ? 2.5 : 5))); this.light.visible = this.beckon > 0.02; this.light.scale.setScalar(this.active ? 1 : 1.75); this.light.material.opacity = Math.min(1, this.beckon * 1.15) * (0.86 + 0.12 * Math.sin(performance.now() / 160));
    if (!this.active) return; const c = this.cam;
    if (this.fade) { const f = this.fade; f.t += dt; if (f.t > 0.34 && f.mid) { f.mid(); f.mid = null; } $('veil').style.opacity = clamp(f.t < 0.34 ? f.t / 0.3 : (0.95 - f.t) / 0.5, 0, 1); if (f.t > 0.95) this.fade = null; }
    if (this.going) { const g = this.going, k = ease(Math.min(1, (g.t += dt) / g.for)); c.position.lerpVectors(g.from, c.position.clone(), k); c.position.y += Math.sin(k * Math.PI) * 2.5; c.quaternion.slerpQuaternions(g.q, c.quaternion.clone(), k); c.fov = lerp(g.fov, this.lens, k); c.updateProjectionMatrix(); if (k >= 1) this.end(); return; }
    if (!this.fly) this.stride(dt); const wide = innerWidth > innerHeight ? 60 : 74; this.show(dt); if (this.hall && this.inside) { this.hall.tick(dt, this.cam.position); this.wishes(); } else if (this.scout?.visible) { this.scout.userData.state.look.copy(this.cam.position); this.scout.userData.tick(dt); }
    if (this.fly) { const f = this.fly, k = ease(Math.min(1, (f.t += dt) / f.for)), to = c.position.clone(), q = c.quaternion.clone(); c.position.lerpVectors(f.from, to, k); c.position.y += Math.sin(k * Math.PI) * 3.4; c.quaternion.slerpQuaternions(f.q, q, k); c.fov = lerp(f.fov, wide, k); c.updateProjectionMatrix(); if (k >= 1) this.fly = null; } else if (c.fov !== wide) { c.fov = wide; c.updateProjectionMatrix(); }
    if ((this.hintT += dt) > 7) this.say('');
    // Read whatever is in front of you.
    const read = this.inside ? this.hall.works.find((w) => Math.hypot(this.pos.x - w.x, this.pos.z - w.z) < 2.6 && Math.cos(this.yaw - (w.a + Math.PI)) > 0.8) : null; this.bubble(dt); this.plaque(this.fade ? null : read || null);
  }
  get walls() { return this.inside ? this.hall.walls || [[0, 0, 1.75]] : [...this.solid, ...this.game.troupe.children.map((m) => [m.position.x, m.position.z, 1.7])]; }
  /** The way there, round whatever is between: straight if it can be, otherwise over a grid of one-pace squares with the corners cut. */
  route(to) {
    const walls = this.walls, from = this.pos, most = this.inside ? this.hall.size - 1.35 : 45, room = (x, z) => Math.min(most - Math.hypot(x, z), ...walls.map(([a, b, r]) => Math.hypot(x - a, z - b) - r - BODY)), open = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.4); for (let i = 1; i < n; i++) if (room(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n)) < -0.05 && i / n * d > 0.6) return false; return true; };
    if (open(from, to)) return [to]; const N = 93, H = 46, id = (x, z) => (Math.round(z) + H) * N + Math.round(x) + H, at = (k) => ({ x: (k % N) - H, z: Math.floor(k / N) - H }), cost = new Map(), back = new Map(), nearest = (p) => { let best = 0, d0 = Infinity; for (let z = -4; z < 5; z++) for (let x = -4; x < 5; x++) { const q = { x: Math.round(p.x) + x, z: Math.round(p.z) + z }, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < d0 && room(q.x, q.z) >= 0) { d0 = d; best = id(q.x, q.z); } } return best; };
    const start = nearest(from), end = nearest(to), E = at(end), edge = [[0, start]]; cost.set(start, 0);
    while (edge.length) { let m = 0; for (let i = 1; i < edge.length; i++) if (edge[i][0] < edge[m][0]) m = i; const [, k] = edge.splice(m, 1)[0]; if (k === end) break; const c = at(k); for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { const x = c.x + dx, z = c.z + dz; if ((!dx && !dz) || room(x, z) < 0) continue; const n = id(x, z), w = cost.get(k) + Math.hypot(dx, dz); if (w < (cost.get(n) ?? Infinity)) { cost.set(n, w); back.set(n, k); edge.push([w + Math.hypot(E.x - x, E.z - z), n]); } } }
    if (!back.has(end)) return [to]; const all = [room(to.x, to.z) < 0 ? E : to]; for (let k = end; k !== start; k = back.get(k)) all.unshift(at(k)); const path = []; let here = from; while (all.length) { let i = all.length - 1; while (i && !open(here, all[i])) i--; path.push((here = all[i])); all.splice(0, i + 1); } return path;
  }
  stride(dt) {
    const K = this.keys, p = this.pos, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), v = V3(); this.yaw += ((K.tl ? 1 : 0) - (K.tr ? 1 : 0)) * dt * 1.9; const f = (K.f ? 1 : 0) - (K.b ? 1 : 0), s = (K.r ? 1 : 0) - (K.l ? 1 : 0); if (f || s) v.set(-sin * f + cos * s, 0, -cos * f - sin * s).normalize();
    const g = this.goal; let near = 1; if (g) { g.path ??= this.route(g.go); while (g.path.length > 1 && Math.hypot(g.path[0].x - p.x, g.path[0].z - p.z) < 0.5) { g.path.shift(); g.best = Infinity; } const leg = g.path[0], last = g.path.length < 2; v.set(leg.x - p.x, 0, leg.z - p.z); const d = v.length(); near = last ? clamp(d / 1.6, 0.3, 1) : 1; g.stuck = d < g.best - 0.02 ? 0 : g.stuck + dt; g.best = Math.min(g.best, d); if ((last && d < 0.18) || g.stuck > 9 || (g.stuck > 0.7 && this.speed < 0.3) || (g.stuck > 2 && d < 2.5 && !g.then)) { const done = last && d < 1.6 && g.then; if (!g.look || g.turned > 0.995 || g.stuck > 0.7) this.goal = null; v.set(0, 0, 0); if (done && !this.goal) done(); } else v.normalize();
      const look = (last && g.look) || ((d > 3 || !last) && !this.press ? leg : null); if (look && this.goal) { const to = Math.atan2(-(look.x - p.x), -(look.z - p.z)), e = Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw)), k = 1 - Math.exp(-dt * (last && g.look ? 4.5 : 1.8)); if (g.look || Math.abs(e) > 0.35) this.yaw += e * k; if (last && g.look) { const up = Math.atan2(look.y - EYE - (this.inside ? 0 : FLOOR), Math.max(1, Math.hypot(look.x - p.x, look.z - p.z))); this.pitch += (up - this.pitch) * k; } g.turned = Math.cos(e); } }
    const moving = v.lengthSq() > 0; this.speed += ((moving ? PACE * near * (this.inside ? 0.72 : 1) : 0) - this.speed) * (1 - Math.exp(-dt * 9)); if (moving) this.dir = v; if (!this.dir || this.speed < 0.02) return; const dir = this.dir.clone(), was = p.clone();
    // Anything solid ahead turns the step sideways, so you slide round it and not stop dead.
    const solid = this.walls;
    for (const [x, z, r] of solid) { const nx = p.x - x, nz = p.z - z, d = Math.hypot(nx, nz) || 1, into = -(dir.x * nx + dir.z * nz) / d; if (d < r + BODY + 0.25 && into > 0) { const tx = -nz / d, tz = nx / d, along = dir.x * tx + dir.z * tz, way = Math.abs(along) > 0.08 ? Math.sign(along) : this.side; if (this.goal || Math.abs(along) > 0.25) dir.set(tx * way, 0, tz * way).multiplyScalar(this.goal ? 1 : Math.abs(along)); else dir.set(0, 0, 0); this.side = way; } }
    p.addScaledVector(dir, this.speed * dt); for (const [x, z, r] of solid) { const nx = p.x - x, nz = p.z - z, d = Math.hypot(nx, nz) || 1, min = r + BODY; if (d < min) { p.x = x + (nx / d) * min; p.z = z + (nz / d) * min; } }
    if (this.inside && this.hall.front) p.z = Math.max(p.z, this.hall.front); const R = Math.hypot(p.x, p.z), most = this.inside ? this.hall.size - 1.35 : 45; if (R > most) { p.x *= most / R; p.z *= most / R; }
    this.step += p.distanceTo(was); if (this.step > 1.9) { this.step = 0; this.band.footstep(this.inside); }
    if (!this.goal && moving && f > 0 && !this.fade) { if (this.inside) { if (p.z > this.hall.size - 1.9 && Math.abs(p.x) < 1.6 && dir.z > 0.3) this.exit(); } else for (const m of this.huts) { const q = m.worldToLocal(p.clone()); if (q.z > 0 && q.z < 2.9 && Math.abs(q.x) < 1.2 && dir.dot(V3(-Math.sin(m.rotation.y), 0, -Math.cos(m.rotation.y))) > 0.5) this.enter(m); } } // walked in on foot
  }
  /** Put the camera behind these eyes. */
  show(dt) { const c = this.cam; this.sway = lerp(this.sway || 0, Math.min(1, this.speed / 5), 1 - Math.exp(-dt * 8)); const t = (this.walked = (this.walked || 0) + this.speed * dt) * 1.65; c.near = 0.25; c.rotation.order = 'YXZ'; c.position.set(this.pos.x, (this.inside ? 0 : FLOOR) + EYE + Math.abs(Math.sin(t)) * 0.07 * this.sway, this.pos.z); c.rotation.set(this.pitch, this.yaw, Math.sin(t) * 0.004 * this.sway); c.updateMatrixWorld(); }
}
