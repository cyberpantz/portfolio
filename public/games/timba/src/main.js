// Boot, render loop and input.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { LEVELS, FOODS } from './config.js';
import { makeBlockMaterials, floorMaterial, ageToys, concreteGround } from './textures.js';
import { makeScenery, makePlayer, makeFood } from './toys.js';
import { streetGround } from './street.js';
import { desertGround } from './desert.js';
import { lawn } from './meadow.js';
import { redEarth } from './village.js';
import { Tower } from './tower.js';
import { Rig } from './camera.js';
import { Band } from './audio.js';
import { Game, lineup } from './game.js';
import { UI } from './ui.js';
import { Stroll } from './walk.js';

const canvas = document.getElementById('stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.5, 160), rig = new Rig(cam);
const hemi = new THREE.HemisphereLight('#fff6e4', '#b98a6a', 1.75), sun = new THREE.DirectionalLight('#fff1d6', 2.7), rim = new THREE.DirectionalLight('#bfe4ff', 0.7);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 13, bottom: -9, near: 1, far: 60 }); sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; rim.position.set(-10, 6, -12);
const sunRig = new THREE.Group(); sunRig.add(sun, sun.target); scene.add(hemi, sunRig, rim);

/** Photograph a model on a clear background, for buttons and block faces. */
function photo(model, size, az = 0.5, el = 0.25) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, 0.1, 100), box = new THREE.Box3().setFromObject(model), mid = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  const key = new THREE.DirectionalLight('#fff', 2.6); key.position.set(3, 6, 7); s.add(model, key, new THREE.HemisphereLight('#fff', '#d9b08a', 2.2)); const d = r / Math.sin(0.21) * 0.86;
  c.position.set(mid.x + Math.sin(az) * Math.cos(el) * d, mid.y + Math.sin(el) * d, mid.z + Math.cos(az) * Math.cos(el) * d); c.lookAt(mid); renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setClearColor(0, 0); renderer.render(s, c);
  const out = document.createElement('canvas'); out.width = out.height = size; out.getContext('2d').drawImage(canvas, 0, 0); return out;
}

// ---- eras are built the first time they are wanted, then kept ----
const kits = {}; let current = null;
const kitFor = (level) => (kits[level.style] ??= { level, done: 0, all: 40, ready: false, players: [], steps: null });
/** Everything a level needs, in steps small enough to fit between frames: scenery, ground, blocks, band, then the graphics card's share. */
function* build(k) {
  const { level } = k, { style } = level, set = new THREE.Group(), world = yield* makeScenery(level), ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48).rotateX(-Math.PI / 2), style === 'vintage' ? concreteGround(level.ground) : new THREE.MeshStandardMaterial({ color: level.ground, roughness: 0.9 })); ground.position.y = -0.3; ground.receiveShadow = true; world.add(ground); yield;
  const lay = { jazz: [streetGround, -0.4], organic: [() => lawn(calm), -0.5], midcentury: [desertGround, -0.5], cosmic: [() => redEarth(calm), -0.5] }[style]; if (lay) { const top = lay[0](); top.position.y = -0.3; ground.position.y = lay[1]; world.add(top); yield; }
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.9, 0.3, 72), [new THREE.MeshStandardMaterial({ color: style === 'cosmic' ? '#5e3018' : style === 'jazz' ? '#5a2f1d' : style === 'midcentury' ? '#6b3f25' : level.sky[0], roughness: 0.6 }), floorMaterial(level), ground.material]); floor.position.y = -0.15; floor.receiveShadow = true; set.add(world, floor); yield;
  Object.assign(k, { set, world, blocks: makeBlockMaterials(level, renderer, icons) }); yield;
  if (style === 'cosmic') { stroll.settle(world); yield; }
  k.ready = true; yield* hire(k);
  // Hand over the pictures one by one, and have the shaders compiled, so the first look at the level is not the slow one.
  const maps = new Set(), look = (m) => Object.values(m).forEach((t) => { if (t?.isTexture) maps.add(t); }), all = new THREE.Group(); all.add(...k.players); for (const o of [set, all]) o.traverse((m) => m.material && [].concat(m.material).forEach(look)); [...k.blocks.plain, ...k.blocks.letters, ...Object.values(k.blocks.food)].forEach((b) => b.mats.forEach(look));
  k.all = k.done + maps.size + 1; for (const t of maps) { if (t.image) renderer.initTexture(t); yield; } k.compiled = Promise.all([set, all].map((o) => renderer.compileAsync(o, cam, scene))).catch(() => {});
}
function* hire(k) { for (const key of lineup(k.level).slice(k.players.length)) { k.players.push(makePlayer(key, k.level.trim, k.level.style)); yield; } }
/** One step of a level. True once there is nothing left to do. */
function advance(k) {
  if (k.finished) return true; ageToys(k.level.style === 'vintage'); k.finished = (k.steps ??= build(k)).next().done; k.done++; if (current) ageToys(current.level.style === 'vintage'); return k.finished;
}
/** The band for a level. Hired once, and back on stage for every game after that. */
const cast = (level) => { const k = kitFor(level); while (k.players.length < 6) advance(k); k.players.forEach((m) => { m.userData.hover = false; }); return k.players; };
function makeLevel(level) {
  const k = kitFor(level); while (!k.ready) advance(k); ageToys(level.style === 'vintage');
  if (current) scene.remove(current.set); current = k; scene.add(k.set); canvas.style.background = `linear-gradient(${level.sky[0]}, ${level.sky[1]} 62%)`; scene.fog = new THREE.Fog(level.sky[1], 30, 95);
  const [sky, fill, key, lamp, glow, edge] = { cosmic: ['#ffe9dc', 1.75, '#ffdcae', 2.9, '#58d8d8', 0.55], jazz: ['#dfe3f6', 1.4, '#fff0d6', 2.6, '#ffb15e', 1.8], midcentury: ['#eaf2fb', 1.7, '#fff0d2', 3, '#ffd9a8', 0.8], vintage: ['#eef3f8', 1.75, '#fff1d6', 2.7, '#bfe4ff', 0.7] }[level.style] || ['#fff6e4', 1.75, '#fff1d6', 2.7, '#bfe4ff', 0.7];
  hemi.color.set(sky); hemi.intensity = fill; sun.color.set(key); sun.intensity = lamp; rim.color.set(glow); rim.intensity = edge;
  tower.build(level, k.blocks);
}

const band = new Band(), ui = new UI(cam); let icons = {};
const tower = new Tower(RAPIER, scene, (power, id) => band.hit(power, id));
const game = new Game({ scene, tower, rig, band, ui, makeLevel, cast }), stroll = new Stroll({ scene, cam, game, band, ui });

function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.75 : 2)); renderer.setSize(w, h, false); cam.aspect = rig.aspect = w / h; rig.padding = Math.min(0.42, 210 / h); 
  // On the menu, slide the picture over so the tower stands clear of the title and cards.
  if (document.body.dataset.view === 'menu') cam.setViewOffset(w, h, w > 760 ? -w * 0.2 : 0, w > 760 ? h * 0.17 : h * 0.13, w, h);
  // The end card sits to the right on wide screens, and at the foot on phones, so the tower stays in the picture.
  else if (!document.getElementById('result').hidden) cam.setViewOffset(w, h, w > 760 ? 200 : 0, w > 760 ? 0 : h * 0.27, w, h);
  else cam.clearViewOffset();
  cam.updateProjectionMatrix(); rig.solve(); }

function showMenu() {
  if (stroll.active) stroll.end();
  game.scripts = []; game.clearVisitor(); game.hideGhosts(); game.halo.visible = false; band.stop(); game.state = 'menu'; game.over = false; game.level = LEVELS[0]; makeLevel(LEVELS[0]); game.dropBongo(); if (game.troupe) { scene.remove(game.troupe); game.troupe = null; }
  ui.menu(); resize(); rig.frame({ az: rig.now.az, el: 0.16, y: 3.4, h: 10, w: 8 });
}

// ---- input ----
const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), fingers = new Map(); let pull = null, spread = 0;
const point = (e) => { pt.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(pt, cam); };
const blockUnder = (e) => { point(e); return ray.intersectObjects(tower.blocks.filter((b) => b.standing).map((b) => b.mesh), false)[0]?.object.userData.block; };
/** The band member under the pointer, if nothing stands in front of it. */
const playerUnder = (e) => {
  if (document.body.dataset.view !== 'play' || !game.troupe || game.state === 'place') return null; point(e); const near = (p, lo, hi, r) => (ray.ray.distanceSqToSegment(new THREE.Vector3(p.x, lo, p.z), new THREE.Vector3(p.x, hi, p.z)) < r * r ? ray.ray.origin.distanceTo(p) : Infinity);
  const hits = game.troupe.children.filter((m) => m.visible).map((m) => [near(m.position, 1.2, 4.6, 1.45), m]).filter(([d]) => d < Infinity).sort((a, b) => a[0] - b[0]); if (!hits.length || (game.bongo && near(game.bongo.position, 0.6, 2.8, 1.5) < hits[0][0])) return null;
  return ray.intersectObjects(tower.blocks.map((b) => b.mesh), false).length ? null : hits[0][1];
};
const nudge = (m) => { if (nudge.on !== m) { if (nudge.on) nudge.on.userData.hover = false; if (m) m.userData.hover = true; nudge.on = m; } };
let tapped = null;
const myPick = () => game.state === 'pick' && !game.bot && !game.away;
/** A hut in the village, if one is under the pointer with nothing in front. */
const hutUnder = (e) => { if (!stroll.here || !myPick() || document.body.dataset.view !== 'play') return null; point(e); return ray.intersectObjects(tower.blocks.map((b) => b.mesh), false).length ? null : stroll.hutOn(ray); };
/** A baobab under the pointer: they can be set off at any moment that is not a drop. */
const treeUnder = (e) => { if (!stroll.here || game.state === 'place' || document.body.dataset.view !== 'play') return null; point(e); return ray.intersectObjects(tower.blocks.map((b) => b.mesh), false).length ? null : stroll.treeOn(ray); };
function aimAt(e) {
  point(e); const s0 = game.slot, hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -s0.pos.y), new THREE.Vector3()); if (!hit) return;
  const flat = (s) => { const d = hit.clone().sub(s.pos); return Math.abs(d.addScaledVector(s.axis, -d.dot(s.axis)).length()); };
  const s = [...game.open].sort((a, b) => flat(a) - flat(b))[0]; if (s !== game.slot) { game.slot = s; band.tap(s.slot + 2); }
}
function startPull(b, x, y) {
  const ax = tower.axis(b), p = tower.pos(b), [x0, y0] = ui.project(p), [x1, y1] = ui.project(p.clone().add(ax)), len = Math.hypot(x1 - x0, y1 - y0) || 1;
  // Sideways drift nudges the neighbours, so a straight pull is a safe pull.
  const [x2, y2] = ui.project(p.clone().add(ax.clone().cross(new THREE.Vector3(0, 1, 0)))), wide = Math.hypot(x2 - x0, y2 - y0) || 1, u = [(x1 - x0) / len, (y1 - y0) / len], k = ((x2 - x0) * u[0] + (y2 - y0) * u[1]) / wide, s2 = [(x2 - x0) / wide - k * u[0], (y2 - y0) / wide - k * u[1]];
  tower.grab(b, ax); pull = { b, x, y, ux: (x1 - x0) / len, uy: (y1 - y0) / len, px: Math.max(26, len), sx: s2[0], sy: s2[1] };
}
canvas.addEventListener('pointerdown', (e) => {
  band.unlock(); canvas.setPointerCapture(e.pointerId); if (stroll.active) return stroll.down(e); fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size > 1) { tapped = null; if (pull) { tower.release(); pull = null; ui.tag(null); } return; }
  if (game.state === 'place') { aimAt(e); return; } tapped = null;
  if (myPick()) {
    const b = blockUnder(e);
    if (b && !tower.drag && tower.dropped(b) && game.stray) { ui.tag(null); game.scoop(b); return; }
    if (b && tower.eligible().includes(b)) { const g = game.gripOf(b); game.touched = b; ui.tag(b, g); band.tap(b.layer); game.key = null; startPull(b, e.clientX, e.clientY); game.hintT = 0; return; }
    if (b) { band.nope(); ui.coach('The top rows stay put. Try a lower one.'); return; }
  }
  const m = playerUnder(e), hut = m ? null : hutUnder(e), tree = m || hut ? null : treeUnder(e); if (m || hut || tree) tapped = { m, hut, tree, x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', (e) => {
  if (stroll.active) return stroll.move(e, canvas);
  const was = fingers.get(e.pointerId); if (was) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) rig.zoom(spread / d); spread = d; return; } spread = 0;
  if (pull) { if (tower.drag) { const dx = e.clientX - pull.x, dy = e.clientY - pull.y; tower.drag.side = THREE.MathUtils.clamp((dx * pull.sx + dy * pull.sy) / pull.px, -1, 1) * 0.16; tower.drag.want = THREE.MathUtils.clamp(((e.clientX - pull.x) * pull.ux + (e.clientY - pull.y) * pull.uy) / pull.px, -4, 4); } return; }
  if (game.state === 'place') return aimAt(e);
  if (was) return rig.orbit(e.clientX - was[0], e.clientY - was[1]);
  if (myPick() && e.pointerType === 'mouse') { const b = blockUnder(e), ok = b && tower.eligible().includes(b); if (ok && hot !== b) ui.tag(b, game.gripOf(b)); if (!ok && hot) ui.tag(null); hot = ok ? b : null; canvas.style.cursor = ok ? 'grab' : ''; }
  if (e.pointerType === 'mouse') { const m = hot && myPick() ? null : playerUnder(e); nudge(m); const hut = m || hot ? null : hutUnder(e); stroll.tease(hut); const tree = m || hot || hut ? null : treeUnder(e); stroll.hum(tree); if (m || hut || tree) canvas.style.cursor = 'pointer'; else if (!hot) canvas.style.cursor = ''; }
});
let hot = null;
const lift = (e) => {
  if (stroll.active) return stroll.up(e);
  const had = fingers.delete(e.pointerId); if (pull) { tower.release(); pull = null; ui.tag(null); return; }
  if (tapped && had && !fingers.size && e.type === 'pointerup' && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 9) { if (tapped.hut) { fingers.clear(); if (myPick()) stroll.begin(tapped.hut); } else if (tapped.tree) stroll.spark(tapped.tree); else game.tickle(tapped.m); } tapped = null;
  if (had && game.state === 'place' && e.type === 'pointerup' && !fingers.size) game.dropNow = true;
};
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (!stroll.active) rig.zoom(1 + Math.sign(e.deltaY) * 0.07); }, { passive: false });

// Keyboard: arrows choose, hold Space to pull, Space to drop, number keys feed.
let hold = false;
addEventListener('keydown', (e) => {
  if ((e.key === 'f' || e.key === 'F') && !e.repeat && !e.metaKey && !e.ctrlKey && document.body.dataset.view !== 'menu') return ui.fullScreen();
  if (stroll.active) { if (!e.metaKey && !e.ctrlKey && !e.target.closest?.('button') && stroll.key(e, true)) e.preventDefault(); else if (e.key === 'Escape') stroll.leave(); return; }
  if (e.target.closest?.('button, input') || document.body.dataset.view !== 'play') return; const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; band.unlock();
  if ((e.key === 's' || e.key === 'S') && !e.metaKey && !e.ctrlKey && game.canFix) game.fix = true;
  if ((e.key === 'v' || e.key === 'V') && !e.metaKey && !e.ctrlKey && !tower.drag) stroll.wander();
  if (game.state === 'visit' && /^[1-5]$/.test(e.key)) { const f = Object.keys(game.basket)[e.key - 1]; if (f) game.feed(f); }
  if (myPick() && dir && !tower.drag) {
    const list = tower.eligible(); let b = game.key && list.includes(game.key) ? game.key : list.find((x) => x.layer === Math.floor(tower.top / 2)) || list[0]; if (game.key) { const [dx, dy] = dir, row = list.filter((x) => x.layer === b.layer).sort((p, q) => p.slot - q.slot); if (dx) b = row[(row.indexOf(b) + dx + row.length) % row.length]; else b = list.filter((x) => Math.sign(x.layer - b.layer) === dy).sort((p, q) => Math.abs(p.layer - b.layer) - Math.abs(q.layer - b.layer) || Math.abs(p.slot - b.slot) - Math.abs(q.slot - b.slot))[0] || b; }
    game.key = b; ui.tag(b, game.gripOf(b)); band.tap(b.layer); e.preventDefault();
  }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if (myPick() && game.key?.standing && !tower.drag) { const ax = tower.axis(game.key); if (ax.dot(cam.position) < 0) ax.negate(); tower.grab(game.key, ax); hold = true; } else if (game.state === 'place') game.dropNow = true; }
  if (game.state === 'place' && dir?.[0]) { const o = game.open, right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), s = [...o].sort((p, q) => p.pos.dot(right) - q.pos.dot(right)), i = s.indexOf(game.slot); game.slot = s[THREE.MathUtils.clamp(i + dir[0], 0, s.length - 1)]; band.tap(game.slot.slot + 2); }
});
addEventListener('blur', () => { stroll.keys = {}; });
addEventListener('keyup', (e) => { if (stroll.active) stroll.key(e, false); if ((e.key === ' ' || e.key === 'Enter') && hold) { hold = false; if (tower.drag && game.state === 'pick') tower.release(); } });
addEventListener('resize', resize);

/** Outline the block under the pointer, the keyboard choice, or, after a pause, a good suggestion. */
function mark() {
  if (!myPick()) { hot = null; return; } if (hold && tower.drag) tower.drag.want += game.dt * 1.9;
  const b = tower.drag?.b || hot || game.key; const tint = ['#7dff9b', '#ffe45c', '#ff7a5c'];
  if (b?.standing) return game.glow(b, tint[b.risk ?? 0]);
  if (game.hintT > (game.turn < 2 ? 0.7 : 7)) { if (!game.hint?.standing || game.hintTurn !== game.turn) { game.hintTurn = game.turn; game.hint = game.choose(1); } return game.glow(game.hint, '#ffffff', 0.08 + 0.08 * Math.sin(game.time * 6)); }
  game.glow(null);
}

const draw = () => renderer.render(stroll.inside ? stroll.hall.scene : scene, cam);
function frame(dt) {
  game.tick(dt); mark(); if (calm) rig.shake = 0;
  rig.tick(dt, game.state === 'menu' && !calm ? Math.sin(performance.now() / 5000) * 0.5 : 0);
  stroll.tick(dt);
  const az = stroll.active ? (stroll.sunAz ??= rig.now.az) : rig.now.az; sunRig.position.set(...(stroll.active ? [Math.round(cam.position.x), 0, Math.round(cam.position.z)] : [0, 0, 0])); sun.position.set(Math.sin(az - 0.75) * 15, 21, Math.cos(az - 0.75) * 15); // light always from the viewer's left
  if (current && game.lean) current.world.rotation.set(game.lean.z * 1.3, 0, -game.lean.x * 1.3);
  // Never film through the furniture: hide whatever stands between the camera and the table.
  if (current) { const c = cam.position, r = Math.hypot(c.x, c.z) || 1; for (const m of [...current.world.userData.props, ...(game.troupe?.children || [])]) { const p = m.position, d = Math.hypot(p.x, p.z); m.visible = (p.x * c.x + p.z * c.z) / (r * d) < 0.35 || r < d - 13 || stroll.active; } scene.fog.near = rig.now.dist + 12; scene.fog.far = rig.now.dist + 75; }
  document.getElementById('recenter').hidden = !(Math.abs(rig.user.az) + Math.abs(rig.user.el) > 0.12 || Math.abs(rig.user.zoom - 1) > 0.08); ui.fixer(game); ui.tick();
}

// ---- opening a level ----
const nextFrame = () => new Promise(requestAnimationFrame), nap = (ms) => new Promise((r) => setTimeout(r, ms)), idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 60);
let opening = false, covered = false, soon = null, warming = false;
const begin = (i) => { game.key = null; game.startLevel(i); resize(); };
/** The picture on the card grows to fill the screen, and the level is put together behind it. */
async function open(i, card) {
  if (opening) return; band.unlock(); const k = kitFor(LEVELS[i]); if (paused || (k.finished && k === current && !card)) return begin(i); // another go at the same level needs no curtain
  opening = true; const risen = ui.curtain(i, card), t0 = performance.now(); risen.then(() => { covered = opening; });
  try {
    await nextFrame(); await nextFrame(); // the curtain is moving before any work starts, and it keeps moving whatever the work does
    while (!k.finished) { const t = performance.now(); while (!advance(k) && performance.now() - t < 22); ui.built(k.done / k.all); await nextFrame(); }
    ui.built(1); await Promise.all([risen, Promise.race([k.compiled, nap(4000)]), nap(850 - (performance.now() - t0))]);
    begin(i); frame(0.001); draw(); await nextFrame();
  } finally { covered = opening = false; then = performance.now(); ui.reveal(); }
}
/** While the menu or the end card is up, quietly get on with the level most likely to be wanted next. */
function warm(i) { soon = kitFor(LEVELS[i]); if (!warming) { warming = true; idle(potter); } }
function potter() { if (!soon || soon.finished || opening || paused || !['menu', 'done'].includes(game.state)) { warming = false; return; } advance(soon); idle(potter); }

let then = 0, paused = false;
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - then) / 1000 || 0.016); then = now; if (paused || covered || document.hidden) return; frame(dt); draw(); }

async function boot() {
  await Promise.all([RAPIER.init(), document.fonts?.load('40px Chango').catch(() => {})]);
  icons = Object.fromEntries(FOODS.map((f) => [f, photo(makeFood(f), 192, 0.35, 0.12)]));
  ui.ready(Object.fromEntries(Object.entries(icons).map(([k, c]) => [k, c.toDataURL()])), {
    play: open, warm, menu: showMenu, layout: resize, recenter: () => rig.recenter(), fix: () => { band.unlock(); if (game.canFix) game.fix = true; }, mode: (m) => (game.mode = m), audio: (k, on) => { band.unlock(); band[k] = on; band.applyMix(); },
  });
  resize(); showMenu(); requestAnimationFrame(loop);
  window.timba = { advance, kitFor, LEVELS, game, tower, rig, band, ui, frame, rend: renderer, stroll, render: () => draw(), pause: (p) => (paused = p) }; // for tinkering in the console
}
boot().catch((err) => { console.error(err); document.getElementById('loading').textContent = 'This browser could not start 3D graphics. Try a recent Chrome, Safari, Edge or Firefox.'; });
