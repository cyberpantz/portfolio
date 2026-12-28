// The other hut. Three goats behind a rail, and every one of them is starving, or says so. The nanny and the kid each want
// something in particular. The billy wants whatever is in the air.
import * as THREE from 'three';
import { FOODS } from './config.js';
import { ARTWORKS, paintWork } from './artworks.js';
import { sculpt, lump, twin, limb, bit, locks, blend, soft, ink, between, noise } from './clay.js';
import { at, group, sheet, matte, shade, smudge, speckle, hash } from './desert.js';
import { eyesOf } from './creatures.js';
import { curtain, basket, hen } from './village.js';
import { toyMat, rnd } from './textures.js';
import { bake, makeFood } from './toys.js';

const TAU = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, pair = (fn) => [1, -1].flatMap(fn), many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / Math.max(1, n - 1))).flat(), lit = (map, extra = {}) => new THREE.MeshBasicMaterial({ map, ...extra });
const put = (kids, p = [0, 0, 0], r = [0, 0, 0]) => { const g = new THREE.Group(), all = [kids].flat(9); if (all.length) g.add(...all); g.position.set(...p); g.rotation.set(...r); return g; };

// ---- goats ----
const CAST = {
  billy: { size: 1.14, coat: '#e8dabd', deep: '#b79c74', face: '#7d4423', iris: '#e0a422', lids: '#6a381d', horn: '#a08a68' },
  nanny: { size: 1, coat: '#9a5a30', deep: '#5e321b', face: '#8f4f29', iris: '#d98f1e', lids: '#7a4425', horn: '#57473a' },
  kid: { size: 0.72, coat: '#f3ebdb', deep: '#cbbca2', face: '#2b2422', iris: '#8fb0a0', lids: '#3a302c', horn: '#4c4038' },
};
/** Coat colour anywhere on the body. */
const COATS = {
  billy: (x, y, z) => { const c = CAST.billy; return blend(blend(ink(c.coat), ink(c.deep), soft(1.35, 0.95, y) * 0.55 + noise(x * 12, y * 3, z * 12) * 0.3), ink(c.face), soft(0.02, 0.24, x + (noise(x * 5, y * 5, z * 5) - 0.5) * 0.35)); },
  nanny: (x, y, z) => { const c = CAST.nanny, a = blend(ink(c.coat), ink(c.deep), noise(x * 10, y * 3, z * 10) * 0.5); return blend(blend(a, ink('#241512'), soft(0.1, 0.05, Math.abs(z)) * soft(1.7, 1.8, y)), ink('#f0dfc2'), soft(1.22, 1.05, y) * 0.75 + (noise(x * 7 + 3, y * 7, z * 7) > 0.74 ? 0.75 : 0)); },
  kid: (x, y, z) => { const n = noise(x * 1.7 + 4.2, y * 1.9, z * 1.7 + 8) * 0.8 + noise(x * 5, y * 5, z * 5) * 0.2; return blend(blend(ink(CAST.kid.coat), ink(CAST.kid.deep), noise(x * 11, y * 4, z * 11) * 0.35), ink(CAST.kid.face), soft(0.505, 0.535, n)); },
};
const FACES = {
  billy: (x, y, z) => blend(blend(ink('#7d4423'), ink('#4f2915'), noise(x * 14, y * 7, z * 14) * 0.7), ink('#f1e4ca'), Math.max(soft(0.1, 0.055, Math.abs(z)) * soft(-0.1, 0.02, y), soft(0.42, 0.52, x) * 0.85)),
  nanny: (x, y, z) => blend(blend(ink('#8f4f29'), ink('#5a2f19'), noise(x * 14, y * 7, z * 14) * 0.6), ink('#f3e4c6'), Math.max(soft(0.38, 0.5, x), soft(0.045, 0.02, Math.abs(Math.abs(z) - 0.13 - (0.5 - x) * 0.05)) * soft(0, 0.1, y) * 0.9)),
  kid: (x, y, z) => blend(blend(ink('#2b2422'), ink('#4a3e39'), noise(x * 14, y * 7, z * 14) * 0.6), ink('#f6eddc'), Math.max(soft(0.075, 0.045, Math.abs(z - 0.02)) * soft(0.52, 0.4, x), soft(0.36, 0.42, x) * soft(0.66, 0.6, x) * 0.95)),
};

/** One goat, facing +x, standing on the floor. Everything that moves hangs off its own joint. */
export function makeGoat(who) {
  const c = CAST[who], g = new THREE.Group(), young = who === 'kid', fur = (x, y, z) => (noise(x * 17, y * 3.4, z * 17) - 0.5) * (who === 'billy' ? 0.06 : 0.03);
  const trunk = sculpt(`goat ${who}`, { from: [-0.85, 1.5, 0], to: [0.0, 1.55, 0], seg: [100, 80], size: [420, 320], rough: 0.95, lumps: [lump(-0.42, 1.5, 0, 0.74, 0.47, 0.41), lump(0.08, 1.56, 0, 0.36, 0.5, 0.37, { k: 0.25 }), lump(-0.95, 1.52, 0, 0.34, 0.43, 0.36, { k: 0.22 }), lump(-0.42, 1.24, 0, 0.56, 0.36, 0.42, { k: 0.2 }), ...twin(0.1, 1.24, 0.2, 0.17, 0.34, 0.15, { k: 0.14 }), ...twin(-0.98, 1.22, 0.22, 0.22, 0.38, 0.16, { k: 0.14 })], relief: fur, paint: COATS[who] });
  const leg = (x, z, back) => [limb([[x, 1.22, z], [x + (back ? -0.09 : 0.02), 0.66, z * 1.06], [x + (back ? 0.0 : 0.01), 0.36, z * 1.06], [x, 0.1, z * 1.06]], [0.15, young ? 0.1 : 0.08, 0.06, 0.066], (t) => (who === 'billy' && !back ? between('#6a3a1f', '#38200f', t) : who === 'nanny' ? between('#8a4f2b', '#f0dfc2', soft(0.45, 0.6, t)) : young ? between('#f3ebdb', '#2b2422', soft(0.52, 0.6, t)) : between('#d9c8a6', '#8d7553', t)), { sides: 12, steps: 16 }), ...pair((d) => bit('orb', '#2a2019', [x + 0.035, 0.07, z * 1.06 + 0.035 * d], [0.17, 0.15, 0.075]))];
  const still = put([trunk, ...pair((d) => [leg(0.12, 0.19 * d, false), leg(-1.0, 0.21 * d, true)])]);
  if (who === 'billy') still.add(locks(trunk.userData.scatter(1500, (p, n) => n.y < 0.45 && p.y < 1.75).map(({ p, n, i }) => ({ p: p.clone().addScaledVector(n, -0.02), dir: n.clone().multiplyScalar(0.35).add(V3(-0.12, -1, 0)), len: 0.2 + soft(1.7, 1.1, p.y) * 0.2 + (i % 5) * 0.015, wide: 0.1, from: p.x > 0.12 ? '#6a3a1f' : '#bba27b', to: p.x > 0.12 ? (i % 3 ? '#8f5530' : '#a3683c') : i % 4 ? '#f1e6cd' : '#ddcba6' })), 0.25));
  g.add(bake(still)); const tail = put(limb([[0, 0, 0], [-0.16, 0.14, 0], [-0.24, 0.33, 0]], [0.09, 0.085, 0.02], (t) => between(young ? c.face : c.coat, c.deep, 0.5 - t * 0.5), { sides: 10, steps: 8 }), [-1.24, 1.74, 0]); g.add(tail);

  // Neck, then head, then jaw.
  const neck = put([], [0.2, 1.72, 0]), head = put([], [0.5, 0.74, 0]), jaw = put([], [0.1, -0.13, 0]); g.add(neck); neck.add(head); head.add(jaw);
  const nape = (t, a) => (who === 'billy' ? between('#7d4423', '#4f2915', noise(t * 9, a * 3, 2) * 0.8) : who === 'nanny' ? between('#9a5a30', '#5e321b', noise(t * 9, a * 3, 2) * 0.6) : between('#f3ebdb', '#2b2422', soft(0.5, 0.62, t + noise(a * 1.5, t * 4, 1) * 0.3)));
  neck.add(bake(put([limb([[-0.14, -0.24, 0], [0.12, 0.24, 0], [0.38, 0.62, 0], [0.5, 0.8, 0]], young ? [0.28, 0.2, 0.16, 0.15] : [0.35, 0.25, 0.19, 0.17], nape, { sides: 22, steps: 22 }),
    ...(who === 'billy' ? [locks(many(150, (i) => { const t = hash(i), a = i * 2.4, r = 0.3 - t * 0.1; return [{ p: V3(-0.02 + t * 0.44 + Math.cos(a) * r * 0.55, -0.1 + t * 0.72 - Math.cos(a) * r * 0.5, Math.sin(a) * r), dir: V3(Math.cos(a) * 0.6, -0.85, Math.sin(a) * 0.6), len: 0.3, wide: 0.12, from: '#55301a', to: i % 3 ? '#8a5230' : '#a3683c' }]; }), 0.3)] : []),
    ...(who === 'nanny' ? [put(bit('hoop', '#b4271c', [0, 0, 0], [0.47, 0.47, 1.1], [0, Math.PI / 2, 0]), [0.14, 0.27, 0], [0, 0, 0.98]), bit('rod', '#d9a032', [0.36, 0.06, 0], [0.15, 0.15, 0.15]), bit('orb', '#d9a032', [0.36, 0.13, 0], [0.15, 0.13, 0.15]), bit('rod', '#e8b84a', [0.36, -0.015, 0], [0.18, 0.03, 0.18]), bit('pip', '#6b4310', [0.36, -0.05, 0], 0.07)] : []),
    ...(young ? many(13, (i) => { const a = (i / 13) * TAU; return bit('pip', ['#3df2dc', '#e8a21f', '#d8371f'][i % 3], [0.16 + Math.cos(a) * 0.2 * 0.8, 0.3 - Math.cos(a) * 0.2 * 0.62, Math.sin(a) * 0.21], 0.085); }) : [])])));
  const skull = sculpt(`goat face ${who}`, { from: [0.02, 0.06, 0], to: [0.42, -0.02, 0], seg: [100, 80], size: [420, 320], rough: 0.85, lumps: [lump(0.02, 0.08, 0, 0.25, 0.25, 0.2), lump(0.22, 0.05, 0, 0.26, 0.18, 0.155, { k: 0.12 }), lump(0.46, -0.03, 0, 0.2, 0.115, 0.125, { k: 0.12 }), lump(0.6, -0.025, 0, 0.085, 0.085, 0.112, { k: 0.05 }), ...twin(0.13, 0.17, 0.15, 0.11, 0.07, 0.07, { k: 0.05 }), ...twin(0.665, 0.012, 0.052, 0.035, 0.018, 0.024, { k: 0.02, cut: true }), lump(0.68, -0.05, 0, 0.03, 0.05, 0.006, { k: 0.012, cut: true })], relief: (x, y, z) => fur(x, y, z) * soft(0.45, 0.2, x) * 0.6, paint: (x, y, z) => blend(FACES[who](x, y, z), ink('#4a2b28'), soft(0.625, 0.66, x) * soft(-0.075, -0.045, y) * 0.75) });
  const eyes = eyesOf({ eye: [0, 0, 0.165, young ? 0.155 : 0.145], iris: c.iris, pupil: [0.42, 1.25], lids: c.lids }), balls = eyes.balls.map((b, i) => { const d = i ? -1 : 1; return put([put([...b.children], [0, 0, 0], [0, -0.62 * d, 0])], [0.17, 0.115, 0.165 * d]); }), lids = eyes.lids.map((l, i) => { const d = i ? -1 : 1, m = put([bake(put([...l.children]))], [0.17, 0.115, 0.165 * d], [0, -0.62 * d, 0]); return m; });
  const rings = (t) => between(c.horn, '#3b2d22', (Math.sin(t * 74) > 0.35 ? 0.5 : 0.05) + t * 0.25), horns = who === 'billy' ? pair((d) => limb([[-0.02, 0.22, 0.08 * d], [-0.06, 0.52, 0.14 * d], [-0.28, 0.86, 0.25 * d], [-0.66, 0.96, 0.42 * d], [-0.98, 0.74, 0.62 * d]], [0.1, 0.1, 0.085, 0.06, 0.012], rings, { sides: 14, steps: 60 })) : who === 'nanny' ? pair((d) => limb([[-0.02, 0.24, 0.07 * d], [-0.07, 0.46, 0.1 * d], [-0.24, 0.64, 0.16 * d]], [0.055, 0.045, 0.008], rings, { sides: 12, steps: 30 })) : pair((d) => limb([[-0.01, 0.24, 0.08 * d], [-0.03, 0.38, 0.1 * d]], [0.045, 0.02], rings, { sides: 10, steps: 8 }));
  const tuft = locks(many(who === 'billy' ? 46 : 22, (i) => [{ p: V3(0.06 - hash(i) * 0.16, 0.3, (hash(i * 3) - 0.5) * 0.16), dir: V3(0.75, 0.45, (hash(i * 3) - 0.5) * 1.6), len: (who === 'billy' ? 0.24 : 0.14) + hash(i * 7) * 0.08, wide: 0.055, from: who === 'billy' ? '#4f2915' : c.face, to: who === 'billy' ? '#a3683c' : who === 'nanny' ? '#b87443' : '#5a4c46' }]), 0.7);
  head.add(bake(put([skull, ...balls, ...horns, tuft, bit('orb', '#2a1214', [0.4, -0.1, 0], [0.42, 0.1, 0.17])])), ...lids);
  const ears = pair((d) => { const long = who === 'nanny', e = put([limb(long ? [[0, 0, 0], [0.01, 0.02, 0.1 * d], [0.04, -0.3, 0.2 * d], [0.1, -0.64, 0.17 * d]] : [[0, 0, 0], [0, 0.03, 0.16 * d], [-0.02, 0.0, 0.42 * d]], long ? [0.05, 0.1, 0.14, 0.03] : [0.05, 0.1, 0.015], (t, a) => (long ? between(Math.sin(t * 19 + a * 4) > 0.55 ? '#f3e4c6' : '#8f4f29', '#5a2f19', t * 0.3) : between(c.face, '#c98a78', Math.cos(a) > 0.5 ? 0.6 : 0.05)), { sides: 14, steps: 16, flat: 0.32 })], [-0.05, 0.17, 0.17 * d]); return e; }); head.add(...ears);
  jaw.add(bake(put([sculpt(`goat jaw ${who}`, { from: [0.1, -0.02, 0], to: [0.36, -0.02, 0], seg: [48, 36], size: [160, 120], rough: 0.85, lumps: [lump(0.2, -0.03, 0, 0.26, 0.06, 0.1), lump(0.42, -0.01, 0, 0.085, 0.05, 0.088, { k: 0.06 })], paint: (x, y, z) => FACES[who](x + 0.1, y - 0.13, z) }), bit('orb', '#d06a6a', [0.3, 0.025, 0], [0.3, 0.05, 0.11]), ...many(4, (i) => bit('orb', '#fff6e2', [0.46, 0.035, (i - 1.5) * 0.032], [0.025, 0.05, 0.03])),
    ...(young ? [] : [locks(many(who === 'billy' ? 80 : 26, (i, t) => [{ p: V3(0.2 + hash(i) * 0.2, -0.06, (hash(i * 3) - 0.5) * 0.12), dir: V3(0.05, -1, (hash(i * 3) - 0.5) * 0.35), down: V3(-1, -0.2, 0), len: (who === 'billy' ? 0.42 : 0.2) + hash(i * 5) * 0.14, wide: 0.06, from: who === 'billy' ? '#d8c8a4' : '#c9a877', to: '#fbf3e0' }]), 0.25)])])));
  g.scale.setScalar(c.size); g.traverse((m) => { if (m.isMesh) m.castShadow = true; });

  const s = { who, look: V3(4, 2.4, 0), gape: 0, chew: 0, hop: 0, bleat: 0, reach: 0, full: 0, seed: who.length * 1.7 + (young ? 9 : 0) }, now = { yaw: 0, pitch: 0, gape: 0, reach: 0, full: 0 }, eye = V3(); let clock = s.seed;
  g.userData = { ...s, state: s, mouth: () => jaw.localToWorld(V3(0.42, 0.05, 0)), brow: () => head.localToWorld(V3(0.1, 0.4, 0)), base: V3(),
    tick: (dt) => {
      clock += dt; const ease = (k, to, rate) => { now[k] += (to - now[k]) * (1 - Math.exp(-dt * rate)); return now[k]; }; for (const k of ['chew', 'hop', 'bleat']) s[k] = Math.max(0, s[k] - dt);
      const f = ease('full', s.full ? 1 : 0, 1.6), r = ease('reach', s.reach, 6), jump = s.hop > 0 ? Math.abs(Math.sin(s.hop * 9)) * (young ? 0.42 : 0.16) : 0; g.position.copy(g.userData.base); g.position.y += jump - f * 0.52 * c.size; g.rotation.z = jump * 0.25; g.updateMatrixWorld(true);
      eye.copy(s.look); g.worldToLocal(eye); eye.sub(V3(0.7, 2.45, 0)); const yaw = ease('yaw', clamp(Math.atan2(-eye.z, Math.max(0.3, eye.x)), -1.1, 1.1) * (1 - f * 0.6), 6), pitch = ease('pitch', clamp(Math.atan2(eye.y, Math.hypot(eye.x, eye.z)), -0.55, 0.7), 6), cud = s.chew > 0 ? 1 : f * 0.7, w = clock * (s.chew > 0 ? 13 : 5.5), cry = s.bleat > 0 ? 0.55 + Math.sin(clock * 46) * 0.3 : 0;
      neck.rotation.set(0, yaw * 0.45, -r * 0.62 + Math.sin(clock * 0.9) * 0.03 - f * 0.12); head.rotation.set(Math.sin(clock * 0.6) * 0.06 + Math.sin(w * 0.5) * cud * 0.03, yaw * 0.55, pitch + r * 0.5 - 0.06 + cry * 0.3 + f * 0.05 + Math.sin(clock * 0.9 + 1) * 0.03);
      const open = Math.max(ease('gape', s.gape, 14), cry, cud * (0.22 + 0.22 * Math.sin(w))); jaw.rotation.z = -0.05 - open * 0.52; jaw.position.z = Math.cos(w) * 0.035 * cud; // goats chew sideways
      const blink = (clock * 0.27) % 1 < 0.04 ? 1 : f * 0.6; lids.forEach((l) => { l.children[0].rotation.z = 0.95 - blink * 1.35; });
      ears.forEach((e, i) => { const flick = Math.max(0, Math.sin(clock * 1.7 + i * 2.1)) ** 20; e.rotation.x = (i ? -1 : 1) * (who === 'nanny' ? -0.05 - flick * 0.4 - jump * 0.8 : 0.1 - flick * 0.7 - cry * 0.4 + f * 0.35); }); tail.rotation.x = Math.sin(clock * (s.chew > 0 || s.hop > 0 ? 24 : 9)) * (0.5 - f * 0.35) * (Math.sin(clock * 0.8) > -0.2 || s.chew > 0 ? 1 : 0.1);
    } };
  g.userData.state = s; return g;
}

// ---- the room ----
const R = 8.6, HIGH = 4.6, RAIL = -0.9;
/** Rough earth, smeared on by hand and daubed with white, with the light from the door and the window already in it. */
const wall = () => sheet(3072, 512, (g, w, h) => {
  const U = w / (TAU * R), V = h / HIGH, y = (m) => h - m * V, x = (a) => (((a / TAU) % 1 + 1) % 1) * w; g.fillStyle = '#8f4a2a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) smudge(g, rnd(w), rnd(h), rnd(30, 120), i % 2 ? '190,104,60' : '70,28,18', 0.16);
  for (let i = 0; i < 1300; i++) { const a = rnd(w), q = rnd(h), r = rnd(12, 40), t = rnd(6); g.strokeStyle = i % 2 ? 'rgba(255,190,130,.10)' : 'rgba(40,10,6,.14)'; g.lineWidth = rnd(1.5, 4); g.beginPath(); g.arc(a, q, r, t, t + rnd(0.5, 1.5)); g.stroke(); } speckle(g, w, h, 7000, ['rgba(40,14,8,.25)', 'rgba(255,214,150,.18)', 'rgba(226,180,96,.5)'], 1, 4);
  // Goats, drawn with a finger by somebody small.
  g.strokeStyle = g.fillStyle = '#efe0c2'; g.lineCap = g.lineJoin = 'round'; const doodle = (cx, cy, s, d) => { g.save(); g.translate(cx, cy); g.scale(s * d, s); g.lineWidth = 9; g.beginPath(); g.ellipse(0, 0, 46, 20, 0, 0, 7); g.fill(); for (const k of [-36, -22, 24, 38]) { g.beginPath(); g.moveTo(k, 10); g.lineTo(k + 3, 56); g.stroke(); } g.beginPath(); g.moveTo(38, -6); g.lineTo(62, -40); g.lineTo(88, -30); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(62, -42); g.quadraticCurveTo(48, -78, 26, -70); g.moveTo(66, -42); g.quadraticCurveTo(58, -84, 34, -84); g.moveTo(84, -26); g.lineTo(82, -10); g.moveTo(-44, -8); g.lineTo(-58, -26); g.stroke(); g.restore(); };
  for (let i = 0; i < 13; i++) { const a = (i / 13) * w + 90; doodle(a, y(2.55) + Math.sin(i * 2.2) * 16, 0.62 + (i % 3) * 0.1, i % 4 === 2 ? -1 : 1); } g.lineWidth = 7; for (const m of [3.5, 1.45]) { g.beginPath(); for (let k = 0; k <= 160; k++) g.lineTo((k / 160) * w, y(m) + (k % 2 ? 9 : -9)); g.stroke(); } for (let i = 0; i < 90; i++) { g.beginPath(); g.arc((i / 90) * w, y(1.24) + Math.sin(i) * 3, 6, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(60,20,12,.36)'; g.fillRect(0, 0, w, h); const dim = g.createLinearGradient(0, 0, 0, h); dim.addColorStop(0, 'rgba(24,6,6,.75)'); dim.addColorStop(0.35, 'rgba(24,6,6,.05)'); dim.addColorStop(0.8, 'rgba(24,6,6,0)'); dim.addColorStop(1, 'rgba(24,6,6,.5)'); g.fillStyle = dim; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'screen'; for (const [a, m, r, k] of [[Math.PI, 2.6, 5.4, 0.55], [Math.PI - 0.8, 2.6, 4, 0.4], [Math.PI + 0.8, 2.6, 4, 0.4], [1.2, 2.5, 3.2, 0.42], [-1.2, 2.3, 3.4, 0.3]]) { const f = g.createRadialGradient(x(a), y(m), 0, x(a), y(m), r * U); f.addColorStop(0, `rgba(255,176,96,${k})`); f.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = f; g.fillRect(x(a) - r * U, 0, r * 2 * U, h); }
});
const floor = () => sheet(2048, 2048, (g, w) => {
  const c = w / 2, u = c / R; g.fillStyle = '#7b4222'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) smudge(g, rnd(w), rnd(w), rnd(40, 170), i % 2 ? '186,110,56' : '52,20,12', 0.15);
  for (let i = 0; i < 9000; i++) { const x = rnd(w), y = rnd(w), deep = y < c + RAIL * u, a = rnd(TAU), l = rnd(20, 60); if (!deep && Math.random() < 0.72) continue; g.strokeStyle = ['#e9c474', '#c99a4a', '#f6dfa0', '#a9762f', '#d8ad58'][i % 5]; g.globalAlpha = 0.85; g.lineWidth = rnd(2, 4.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1;
  g.globalCompositeOperation = 'overlay'; smudge(g, c, c - 1 * u, 6.5 * u, '255,214,150', 0.55); g.globalCompositeOperation = 'source-over'; const f = g.createRadialGradient(c, c, 4 * u, c, c, R * u); f.addColorStop(0, 'rgba(30,8,6,0)'); f.addColorStop(1, 'rgba(30,8,6,.62)'); g.fillStyle = f; g.fillRect(0, 0, w, w);
});
let straw = null; const STRAW = () => (straw ??= matte(sheet(512, 512, (g, w) => { g.fillStyle = '#8f6224'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const x = rnd(w), y = rnd(w), a = rnd(TAU), l = rnd(20, 60); g.strokeStyle = ['#a9762f', '#c99a4a', '#e9c474', '#f3d99a', '#7a5220'][i % 5]; g.lineWidth = rnd(2, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }, [2, 1])));
const hay = (x, z, w, h, n, k = 0) => [new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 16).scale(w * 1.75, h * 1.5, w * 1.55).translate(x, h * 0.28, z), STRAW()), locks(many(n, (i) => { const u = 1 - (i + 0.5) / n, a = i * 2.4, r = Math.sqrt(1 - u * u), t = hash(i + k) * TAU; return [{ p: V3(x + Math.cos(a) * r * w * 0.85, u * h * 0.95, z + Math.sin(a) * r * w * 0.75), dir: V3(Math.cos(t) + Math.cos(a) * 0.6, 0.35 - hash(i * 3) * 0.7, Math.sin(t) + Math.sin(a) * 0.6), len: 0.5 + hash(i * 5) * 0.35, wide: 0.045, from: ['#c99a4a', '#b07f34'][i % 2], to: ['#f3d99a', '#e9c474', '#ffe9ae'][i % 3] }]; }), 0.2), shade(x, z, w * 2.9)];
const pole = (a, b, r, k = 0) => limb([a, a.map((v, i) => (v + b[i]) / 2 + (i === 1 ? Math.sin(k * 5) * 0.05 : 0)), b], [r, r * 0.88, r * 0.94], (t, q) => between('#a8794c', '#5a3a22', 0.25 + 0.3 * Math.sin(t * 34 + k + Math.sin(q * 3))), { sides: 9, steps: 18 });
const rope = (x, y, z) => many(4, (i) => bit('hoop', i % 2 ? '#e6cf9c' : '#c9ab6c', [x, y - 0.075 + i * 0.05, z], [0.33, 0.33, 0.7], [Math.PI / 2 + (i % 2 ? 0.35 : -0.35), 0, 0]));

let made = null;
export const makePen = () => (made ??= (() => {
  const scene = new THREE.Scene(), still = new THREE.Group(), works = []; scene.background = new THREE.Color('#1c0b08'); scene.add(new THREE.HemisphereLight('#ffe0b6', '#7a4024', 1.7)); const key = new THREE.DirectionalLight('#ffe2b0', 2.6), rim = new THREE.DirectionalLight('#a9a0ff', 2.2); key.position.set(4, 7, 8); rim.position.set(-7, 5, -6); scene.add(key, rim);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R + 0.1, 64).rotateX(-Math.PI / 2), lit(floor())), ring = new THREE.Mesh(new THREE.CylinderGeometry(R, R, HIGH, 80, 1, true).translate(0, HIGH / 2, 0), lit(wall(), { side: THREE.BackSide })), cone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, R + 0.4, 5, 56, 1, true).translate(0, HIGH + 2.4, 0), new THREE.MeshBasicMaterial({ map: toyMat('thatch:').map, side: THREE.BackSide, color: '#b9774e' })); scene.add(ground, ring, cone);
  still.add(...many(14, (i) => { const a = (i / 14) * TAU + 0.22, s = Math.sin(a), c = Math.cos(a); return limb([[s * 8.7, 4.5, c * 8.7], [s * 4.5, 6.9, c * 4.5], [s * 0.3, 9.3, c * 0.3]], [0.17, 0.14, 0.11], (t, b) => between('#8a5836', '#3f2417', 0.3 + 0.35 * Math.sin(t * 30 + b * 2)), { sides: 7, steps: 14 }); }));
  // Two little windows with the evening in them, and what comes through.
  const dusk = sheet(64, 128, (g) => { const f = g.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, '#6a5a98'); f.addColorStop(0.7, '#ffbd84'); f.addColorStop(0.72, '#b5522a'); f.addColorStop(1, '#d9713a'); g.fillStyle = f; g.fillRect(0, 0, 64, 128); });
  for (const [a, y] of [[Math.PI - 0.8, 2.9], [Math.PI + 0.8, 2.9]]) { const g = group(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), lit(dusk)), at('slab', '#5a3420', [0, 0.66, 0.08], [1.5, 0.16, 0.3]), at('slab', '#5a3420', [0, -0.66, 0.1], [1.5, 0.16, 0.36]), ...pair((d) => at('slab', '#5a3420', [0.62 * d, 0, 0.08], [0.16, 1.4, 0.28])), ...[-0.24, 0.2].map((x) => pole([x, -0.65, 0.12], [x + 0.05, 0.65, 0.12], 0.045, x * 9))); g.position.set(Math.sin(a) * (R - 0.1), y, Math.cos(a) * (R - 0.1)); g.rotation.y = a + Math.PI; still.add(g); }
  const ray = sheet(64, 256, (g) => { const f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, 'rgba(255,214,150,0)'); f.addColorStop(0.2, 'rgba(255,214,150,.9)'); f.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 256); const s = g.createLinearGradient(0, 0, 64, 0); s.addColorStop(0, '#000'); s.addColorStop(0.3, 'rgba(0,0,0,0)'); s.addColorStop(0.7, 'rgba(0,0,0,0)'); s.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(0, 0, 64, 256); }), beams = pair((d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 7.5).translate(0, -3.75, 0), lit(ray, { transparent: true, opacity: 0.17, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(5.9 * d, 3.2, -5.8); m.rotation.set(-0.9, 0.75 * d, 0, 'YXZ'); scene.add(m); return m; });
  // The rail. It has been chewed.
  const posts = [-7.6, -5.1, -2.95, 2.95, 5.1, 7.6]; still.add(...posts.map((x, i) => [pole([x, 0, RAIL], [x + 0.04, 1.78 + hash(i) * 0.2, RAIL], 0.13, i), rope(x, 1.24, RAIL), rope(x, 0.66, RAIL)]).flat(2), ...posts.slice(1).flatMap((x, i) => [pole([posts[i] - 0.2, 1.24, RAIL + 0.12], [x + 0.2, 1.22, RAIL + 0.12], 0.085, i), pole([posts[i] - 0.2, 0.66, RAIL + 0.12], [x + 0.2, 0.68, RAIL + 0.12], 0.075, i + 7)]));
  still.add(...hay(-5.3, -4.7, 1.9, 1.5, 700), ...hay(5.7, -4.4, 1.6, 1.1, 480, 40), ...hay(0.4, -6.6, 2, 0.9, 480, 90), ...many(150, (i) => at('slab', ['#e9c474', '#c99a4a', '#f3d99a'][i % 3], [(hash(i) - 0.5) * 11, 0.03 + hash(i * 3) * 0.07, -1 + (hash(i * 7) - 0.62) * 8], [0.5 + hash(i * 5) * 0.5, 0.025, 0.035], [0, i, 0])));
  // A trough, some baskets, a bucket with a bite out of it, one sandal.
  still.add(...pair((d) => [at('slab', '#8a5a32', [0, 0.34, -0.2 + 0.26 * d], [2.7, 0.36, 0.08], [0.22 * d, 0, 0]), at('slab', '#6a4022', [1.32 * d, 0.32, -0.2], [0.1, 0.42, 0.62]), at('slab', '#5a3420', [1.05 * d, 0.09, -0.2], [0.14, 0.18, 0.7])]), new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10).scale(2.5, 0.34, 0.46).translate(0, 0.4, -0.2), STRAW()), shade(0, -0.2, 3.8, 1.5), ...basket(-4.9, 0, 3.4, 1.1), ...basket(-5.7, 0, 2.2, 0.85, '#b98438'), ...basket(5.6, 0, 1.0, 0.9), shade(-5.1, 3, 3.4),
    limb([[-3.7, 0, 1.0], [-3.7, 0.3, 1.0], [-3.7, 0.72, 1.0]], [0.27, 0.31, 0.36], (t) => between(Math.abs(t - 0.2) < 0.05 || Math.abs(t - 0.8) < 0.05 ? '#5c5f66' : '#8f6a42', '#3f2a1a', Math.sin(t * 5) * 0.1 + 0.15), { sides: 20, steps: 12, ends: [0, 0] }), shade(-3.7, 1, 1.2), bit('orb', '#5a2f1a', [3.4, 0.05, 1.7], [0.52, 0.09, 0.24], [0, 0.6, 0]), limb([[3.42, 0.08, 1.56], [3.5, 0.24, 1.66], [3.5, 0.08, 1.82]], [0.03, 0.035, 0.03], '#b4271c', { sides: 6, steps: 8 }));
  // One of the paintings came here on loan.
  { const a = 1.12, W = 2, H = W * (1160 / 900), art = ARTWORKS[5], src = paintWork(art), g2 = src.getContext('2d'), w = src.width, h = src.height; g2.globalCompositeOperation = 'destination-out'; const bite = (x, y, r) => { for (let i = 0; i < 5; i++) { g2.beginPath(); g2.arc(x + Math.cos(i * 1.3) * r * 0.45, y + Math.sin(i * 1.3) * r * 0.45, r * (0.5 + hash(i + r) * 0.16), 0, 7); g2.fill(); } }; bite(w * 0.97, h * 0.98, w * 0.42); bite(w * 0.62, h * 1.02, w * 0.2); bite(w * 1.0, h * 0.55, w * 0.17); bite(0, h * 0.9, w * 0.14);
    const map = new THREE.CanvasTexture(src); map.colorSpace = THREE.SRGBColorSpace; const picture = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lit(map, { alphaTest: 0.5, color: '#f4dcc0' })); picture.userData.work = 0; picture.position.z = 0.1;
    const g = group(...pair((d) => [at('slab', '#6a4022', [0, (H / 2 + 0.08) * d, 0.05], [W + 0.4, 0.17, 0.16]), at('slab', '#6a4022', [(W / 2 + 0.08) * d, 0, 0.05], [0.17, H + 0.2, 0.16])]), at('slab', '#a3765a', [0, 0, 0.02], [W, H, 0.03]), limb([[-0.7, H / 2 + 0.14, 0.05], [0, H / 2 + 0.6, 0.02], [0.7, H / 2 + 0.14, 0.05]], [0.02, 0.02, 0.02], '#e6cf9c', { sides: 5, steps: 8 })); g.position.set(Math.sin(a) * (R - 0.16), 2.75, Math.cos(a) * (R - 0.16)); g.rotation.set(0, a + Math.PI, 0.05, 'YXZ'); still.add(g); g.updateMatrix(); picture.applyMatrix4(g.matrix); scene.add(picture);
    works.push({ title: `${art.title}, some of it`, note: 'Kindly lent by the gallery. The goats say it was very good.', picture, a, x: Math.sin(a) * (R - 3.9), z: Math.cos(a) * (R - 3.9) }); }
  const out = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 4.1), lit(dusk)); out.position.set(0, 2.05, -0.06); const door = group(...pair((d) => at('slab', '#6a3a22', [1.5 * d, 2.1, 0], [0.34, 4.4, 0.5])), at('slab', '#6a3a22', [0, 4.3, 0], [3.4, 0.3, 0.55]), ...curtain(4, 2.6, 4).map((m) => { m.position.z += 0.12; return m; })); door.position.set(0, 0, R - 0.2); door.rotation.y = Math.PI; still.add(door); door.updateMatrix(); out.applyMatrix4(door.matrix); scene.add(out);
  const lamp = bake(group(limb([[0, 0.5, 0], [0, 4.6, 0]], [0.02, 0.02], '#2f1a16', { sides: 5, steps: 2 }), at('ball', '#8a4a26', [0, 0.12, 0], [0.8, 0.92, 0.8]), ...many(24, (n) => { const t = n * 2.4, u = 0.9 - (n / 24) * 1.7, q = Math.sqrt(Math.max(0, 1 - u * u)); return at('ball', 'glow:#ffd28a', [Math.cos(t) * q * 0.39, 0.12 + u * 0.45, Math.sin(t) * q * 0.39], 0.1); }))); lamp.position.set(-2.6, 4.7, 1.2); scene.add(lamp); still.add(...hen(4.5, 2.9, 2.5, 1, 1));
  // The kid stands on a crate, because otherwise nobody would notice it.
  const crate = bake(group(...many(4, (i) => at('slab', i % 2 ? '#a06c3e' : '#8a5a32', [0, 0.13 + i * 0.19, 0], [1.75, 0.16, 1.7])), ...pair((d) => pair((e) => at('slab', '#5a3a22', [0.8 * d, 0.38, 0.78 * e], [0.14, 0.78, 0.16]))), shade(0, 0, 2.6, 2.8))); crate.position.set(2.28, 0, -2.35); scene.add(crate); still.add(shade(-2.1, -2.5, 2.6, 3.6), shade(0, -2.6, 1.9, 3.2)); scene.add(bake(still));
  const goats = [['billy', -2.3, 0, -2.2, 4], ['nanny', 0.02, 0, -2.15, 2], ['kid', 2.25, 0.79, -2.0, 3]].map(([who, x, y, z, room]) => { const g = makeGoat(who); g.userData.base.set(x, y, z); g.rotation.y = -Math.PI / 2 + x * 0.05; const touch = new THREE.Mesh(new THREE.SphereGeometry(who === 'kid' ? 0.8 : 0.95, 10, 8)); scene.add(g); return Object.assign(g.userData.state, { g, room, left: room, wish: null, wait: 0, touch, call: rnd(1.5, 4) }); });

  // ---- supper ----
  const flying = [], models = {}; let clock = 0, sleep = 0, last = null;
  const wish = (o) => { if (o.who === 'billy') return; const others = goats.map((q) => q.wish), pool = FOODS.filter((f) => f !== last && !others.includes(f)); o.wish = last = pool[Math.floor(Math.random() * pool.length)]; };
  const pen = { scene, works, door: out, ground, goats, size: R, walls: [[-5, 2.9, 1.3], [5.6, 1, 0.7], [-3.7, 1, 0.3]], front: RAIL + 1.35, stand: V3(0, 0, 0), on: () => {},
    /** Somebody walked in. On a narrow screen the goats squeeze up. */
    open(narrow) { goats.forEach((o, i) => { o.g.userData.base.x = (i - 1) * (narrow ? 1.62 : 2.27); }); crate.position.x = narrow ? 1.64 : 2.28; goats.forEach((o) => { if (!o.full && !o.wish) wish(o); o.hop = 0.7; o.call = rnd(0.2, 1.4); }); },
    /** Throw food. It goes to whoever asked for it. If nobody did, the billy has it. */
    feed(kind, from) {
      const free = goats.filter((o) => !o.full && !flying.some((f) => f.to === o)), to = free.find((o) => o.wish === kind) || free.find((o) => o.who === 'billy'); if (!to) return false;
      const m = (models[kind] ??= makeFood(kind)).clone(); m.position.copy(from); scene.add(m); flying.push({ m, kind, to, from: from.clone(), t: 0, asked: to.wish === kind }); to.gape = 1; if (!to.wish) to.reach = 1; return true;
    },
    poke(o) { o.hop = 0.7; o.bleat = 0.6; },
    get hungry() { return goats.some((o) => !o.full); },
    tick(dt, eye) {
      clock += dt; lamp.rotation.z = Math.sin(clock * 0.8) * 0.04; beams.forEach((b, i) => { b.material.opacity = 0.16 + Math.sin(clock * 0.5 + i * 2) * 0.03; });
      for (const f of [...flying]) {
        f.t = Math.min(1, f.t + dt / 0.8); const k = f.t, p = f.m.position.lerpVectors(f.from, f.to.g.userData.mouth(), k); p.y += Math.sin(k * Math.PI) * 1.1; f.m.rotation.set(k * 4, k * 6, 0); f.m.scale.setScalar(0.34 * Math.min(1, 0.4 + k * 2) * clamp((1 - k) / 0.08, 0.3, 1)); if (k < 1) continue;
        flying.splice(flying.indexOf(f), 1); scene.remove(f.m); const o = f.to; o.gape = 0; o.reach = 0; o.chew = 1.5; o.left--; o.hop = o.who === 'billy' ? 0 : 0.7; o.wait = 1.3; if (o.wish) { o.wish = null; } pen.on('ate', o, f.asked);
      }
      const air = flying.at(-1); for (const o of goats) {
        o.look.copy(air ? air.m.position : eye); if (!air && o.wait <= 0 && Math.sin(clock * 0.4 + o.seed) > 0.93) o.look.x += 3; o.g.userData.tick(dt); o.touch.position.copy(o.g.position).add(V3(0, o.who === 'kid' ? 1.55 : 2.2, 0.7)); o.touch.updateMatrixWorld(true);
        if (o.wait > 0 && (o.wait -= dt) <= 0) { if (o.left <= 0) { o.full = 1; pen.on('full', o); if (!pen.hungry) { sleep = 45; pen.on('all'); } } else wish(o); }
        if (!o.full && o.wait <= 0 && (o.call -= dt) < 0) { o.call = rnd(4, 9); o.bleat = 0.7; if (Math.random() < 0.5) o.hop = 0.35; pen.on('call', o); }
      }
      if (sleep > 0 && (sleep -= dt) <= 0) { goats.forEach((o) => { o.full = 0; o.left = o.room; o.call = rnd(0.5, 3); wish(o); }); pen.on('again'); }
    } };
  return pen;
})());
