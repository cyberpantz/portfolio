// A desert garden from the 1960s: rusted steel, slump block and teak under one long roof, a pierced breeze-block screen, cacti, gravel and stepping stones.
import * as THREE from 'three';
import { PAINTERS, canvas, rnd, mix, toyMat } from './textures.js';

export const sheet = (w, h, draw, repeat) => { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; };
export const matte = (map, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness, ...extra });
export const smudge = (g, x, y, r, rgb, a) => { const m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, `rgba(${rgb},${a})`); m.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2); };
export const speckle = (g, w, h, n, tones, lo = 1, hi = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = tones[i % tones.length]; g.fillRect(rnd(w), rnd(h), rnd(lo, hi), rnd(lo, hi)); } };
/** The shadow a deep eave throws across the top of a wall. */
const eave = (g, w, a, b) => { g.fillStyle = 'rgba(52,24,18,.5)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, b); g.lineTo(0, a); g.fill(); };

// ---- walls ----
/** Slump block: long adobe-coloured bricks that sagged a little before they set. */
PAINTERS.slump = (hex) => matte(sheet(1024, 1024, (g, w, h) => {
  g.fillStyle = mix(hex, '#5d4634', 0.42); g.fillRect(0, 0, w, h); const bh = h / 21, bw = bh * 3.7;
  for (let r = 0; r < 21; r++) for (let k = -1; k * bw < w; k++) {
    const x = k * bw + (r % 2) * bw * 0.5 + rnd(-3, 3), y = r * bh, c = mix(hex, ['#ffffff', '#a37b58', '#e8c39a', '#7f6a58'][Math.floor(rnd(4))], rnd(0.04, 0.24)), m = g.createLinearGradient(0, y, 0, y + bh); m.addColorStop(0, mix(c, '#fffaf0', 0.3)); m.addColorStop(0.55, c); m.addColorStop(1, mix(c, '#4a3020', 0.34)); g.fillStyle = m;
    g.beginPath(); g.moveTo(x + 4, y + 5); g.lineTo(x + bw - 4, y + 4); g.quadraticCurveTo(x + bw + 1, y + bh * 0.6, x + bw - 5, y + bh - 3); g.quadraticCurveTo(x + bw * 0.5, y + bh + rnd(-3, 2), x + 5, y + bh - 3); g.quadraticCurveTo(x - 1, y + bh * 0.6, x + 4, y + 5); g.fill();
  }
  speckle(g, w, h, 9000, ['rgba(70,44,28,.2)', 'rgba(255,246,228,.24)']); for (let i = 0; i < 22; i++) smudge(g, rnd(w), rnd(h), rnd(60, 190), '110,70,44', 0.13); eave(g, w, 150, 95);
}));
/** Weathering steel in tall sheets, rusted to orange and streaked by rain. */
PAINTERS.corten = (hex) => matte(sheet(1024, 1024, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h); let x = 0, n = 0; const cuts = [0, 0.19, 0.42, 0.6, 0.83, 1];
  for (let i = 0; i < 5; i++) { const a = cuts[i] * w, b = cuts[i + 1] * w; g.fillStyle = `rgba(${i % 2 ? '60,18,8' : '225,120,56'},${0.12 + (i % 3) * 0.05})`; g.fillRect(a, 0, b - a, h); }
  for (let i = 0; i < 330; i++) smudge(g, rnd(w), rnd(h), rnd(12, 95), ['228,122,52', '92,30,14', '196,78,34', '64,22,14'][i % 4], 0.22);
  for (let i = 0; i < 130; i++) { x = rnd(w); n = rnd(h * 0.6); const l = rnd(70, 420), m = g.createLinearGradient(0, n, 0, n + l), c = i % 3 ? '70,22,10' : '240,150,80'; m.addColorStop(0, `rgba(${c},.26)`); m.addColorStop(1, `rgba(${c},0)`); g.fillStyle = m; g.fillRect(x, n, rnd(3, 16), l); }
  speckle(g, w, h, 12000, ['rgba(50,14,6,.3)', 'rgba(250,160,90,.22)'], 1, 4);
  for (let i = 1; i < 5; i++) { const a = cuts[i] * w; g.fillStyle = 'rgba(30,8,4,.8)'; g.fillRect(a - 3, 0, 6, h); g.fillStyle = 'rgba(255,170,100,.35)'; g.fillRect(a + 3, 0, 3, h); }
  for (const [i, y] of [[0, 0.62], [1, 0.34], [2, 0.7], [3, 0.42], [4, 0.58]]) { g.fillStyle = 'rgba(30,8,4,.75)'; g.fillRect(cuts[i] * w, y * h, (cuts[i + 1] - cuts[i]) * w, 5); for (const e of [0.03, 0.5, 0.97]) { g.beginPath(); g.arc((cuts[i] + (cuts[i + 1] - cuts[i]) * e) * w, y * h + 17, 5, 0, 7); g.fill(); } }
  eave(g, w, 95, 150);
}), 0.82);
/** Corrugated roofing, edge on. */
PAINTERS.roof = (hex) => matte(sheet(1024, 128, (g, w, h) => { for (let x = 0; x < w; x += 16) { const m = g.createLinearGradient(x, 0, x + 16, 0); m.addColorStop(0, mix(hex, '#200804', 0.5)); m.addColorStop(0.5, mix(hex, '#ffc9a0', 0.24)); m.addColorStop(1, mix(hex, '#200804', 0.5)); g.fillStyle = m; g.fillRect(x, 0, 16, h); } for (let i = 0; i < 70; i++) smudge(g, rnd(w), rnd(h), rnd(16, 70), i % 2 ? '235,130,60' : '60,20,12', 0.24); }), 0.7);
/** One wide teak door with a slot of dark glass and a long brass pull. */
PAINTERS.pivot = (hex) => matte(sheet(512, 1024, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(${k % 2 ? '90,40,14' : '255,200,130'},.12)`; g.fillRect((k * w) / 4, 0, w / 4, h); }
  for (let i = 0; i < 420; i++) { const x = rnd(w); g.strokeStyle = i % 3 ? 'rgba(92,40,14,.2)' : 'rgba(255,214,150,.2)'; g.lineWidth = rnd(0.8, 2.6); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-9, 9), h * 0.3, x + rnd(-14, 14), h * 0.6, x + rnd(-7, 7), h); g.stroke(); }
  for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(100,44,16,.32)'; g.lineWidth = 3; g.beginPath(); g.ellipse(w * 0.66, h * 0.52, 12 + k * 9, 90 + k * 52, 0, 0, 7); g.stroke(); }
  const m = g.createLinearGradient(0, h * 0.2, 0, h * 0.72); m.addColorStop(0, '#5d8794'); m.addColorStop(0.3, '#1c3a38'); m.addColorStop(1, '#0f1f1c'); g.fillStyle = '#24130c'; g.fillRect(w * 0.15, h * 0.17, w * 0.2, h * 0.58); g.fillStyle = m; g.fillRect(w * 0.18, h * 0.185, w * 0.14, h * 0.55); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(w * 0.18, h * 0.42); g.lineTo(w * 0.32, h * 0.3); g.lineTo(w * 0.32, h * 0.38); g.lineTo(w * 0.18, h * 0.5); g.fill();
  g.fillStyle = 'rgba(50,20,8,.5)'; g.fillRect(w * 0.86 + 7, h * 0.32 + 7, 15, h * 0.36); g.fillStyle = '#e9bd62'; g.fillRect(w * 0.86, h * 0.32, 15, h * 0.36); eave(g, w, 110, 90);
}), 0.55);
/** Big dark panes with the garden and the sky caught in them. */
PAINTERS.garden = (n) => new THREE.MeshBasicMaterial({ map: sheet(1024, 640, (g, w, h) => {
  const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, '#8fbfd4'); m.addColorStop(0.24, '#4d8088'); m.addColorStop(0.5, '#1f4a45'); m.addColorStop(1, '#0f2420'); g.fillStyle = m; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1b3f3d'; g.beginPath(); g.moveTo(0, h * 0.5); for (let i = 0; i <= 20; i++) g.lineTo((i / 20) * w, h * (0.42 - 0.17 * Math.sin((i / 20) * 3.1 + +n) + rnd(-0.015, 0.015))); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  for (let i = 0; i < 6; i++) { const x = w * (0.1 + i * 0.16 + rnd(-0.03, 0.03)), t = h * rnd(0.32, 0.62), r = rnd(24, 46); g.fillStyle = i % 2 ? '#143029' : '#214c3e'; g.beginPath(); g.roundRect(x - r, h - t, r * 2, t, r); g.fill(); g.strokeStyle = 'rgba(140,190,150,.2)'; g.lineWidth = 3; for (let k = -2; k < 3; k++) { g.beginPath(); g.moveTo(x + k * r * 0.36, h - t + r * 0.5); g.lineTo(x + k * r * 0.36, h); g.stroke(); } }
  g.fillStyle = '#f2b84e'; g.beginPath(); g.arc(w * 0.74, h * 0.4, 30, 0, 7); g.fill(); smudge(g, w * 0.74, h * 0.4, 170, '255,190,90', 0.5); g.fillStyle = '#24130c'; g.fillRect(w * 0.74 - 2, 0, 4, h * 0.36); // a globe lamp indoors
  g.fillStyle = 'rgba(225,244,255,.17)'; for (const [o, t] of [[0.18, 0.13], [0.36, 0.04], [0.82, 0.16]]) { g.beginPath(); g.moveTo(w * o, 0); g.lineTo(w * (o + t), 0); g.lineTo(w * (o + t) - h * 0.7, h); g.lineTo(w * o - h * 0.7, h); g.fill(); }
  g.fillStyle = '#20140f'; for (const x of [0, 0.5, 1]) g.fillRect(w * x - 11, 0, 22, h); g.fillRect(0, 0, w, 20); g.fillRect(0, h - 22, w, 22); g.fillStyle = 'rgba(20,8,4,.4)'; g.fillRect(0, 0, w, 90);
}) });
/** Breeze block: rings that touch, so the gaps between them are four-pointed stars. Cut right through. */
PAINTERS.breeze = (hex) => { const n = 8, S = 1024, u = S / n, map = sheet(S, S, (g) => {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x + 0.5) * u, Y = (y + 0.5) * u, c = mix(hex, ['#ffffff', '#8a4a24', '#ffd9a0'][(x * 5 + y * 3) % 3], 0.1 + ((x * 7 + y * 11) % 5) * 0.03);
    g.strokeStyle = c; g.lineWidth = 23; g.beginPath(); g.arc(X, Y, u * 0.41, 0, 7); g.stroke(); g.strokeStyle = mix(c, '#fff4dc', 0.45); g.lineWidth = 5; g.beginPath(); g.arc(X, Y, u * 0.46, 3.4, 5.9); g.stroke(); g.beginPath(); g.arc(X, Y, u * 0.34, 0.3, 2.7); g.stroke();
    g.strokeStyle = c; g.lineWidth = 15; for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.7854; g.beginPath(); g.moveTo(X + Math.cos(a) * u * 0.4, Y + Math.sin(a) * u * 0.4); g.lineTo(X + Math.cos(a) * u * 0.71, Y + Math.sin(a) * u * 0.71); g.stroke(); }
    g.fillStyle = c; g.save(); g.translate(X, Y); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * 0.7854, r = k % 2 ? u * 0.065 : u * 0.35; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(80,36,18,.55)'; g.lineWidth = 3; g.globalCompositeOperation = 'source-atop'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * u, 0); g.lineTo(i * u, S); g.moveTo(0, i * u); g.lineTo(S, i * u); g.stroke(); } for (let i = 0; i < 60; i++) smudge(g, rnd(S), rnd(S), rnd(40, 150), i % 2 ? '110,50,24' : '255,232,190', 0.16);
}); return new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.92 }); };
/** Woven cane. */
PAINTERS.wicker = (hex) => matte(sheet(512, 512, (g, w, h) => { g.fillStyle = mix(hex, '#2a1206', 0.7); g.fillRect(0, 0, w, h); const u = 16; for (let y = 0; y < h / u; y++) for (let x = 0; x < w / u; x++) { const over = (x + y) % 2, c = mix(hex, (x * 3 + y * 5) % 4 ? '#ffe0a8' : '#7a4418', 0.2), X = x * u, Y = y * u, m = over ? g.createLinearGradient(X, 0, X + u, 0) : g.createLinearGradient(0, Y, 0, Y + u); m.addColorStop(0, mix(c, '#2a1206', 0.5)); m.addColorStop(0.5, mix(c, '#fff0cc', 0.24)); m.addColorStop(1, mix(c, '#2a1206', 0.5)); g.fillStyle = m; over ? g.fillRect(X + 2, Y, u - 4, u) : g.fillRect(X, Y + 2, u, u - 4); } }, [2, 1]));
/** Ribs in light and shade, a spine cluster every so often along each ridge. */
const RIBS = 14;
PAINTERS.cactus = (hex) => { const gold = hex === '#c9b23a'; return matte(sheet(RIBS * 48, 512, (g, w, h) => {
  for (let i = 0; i < RIBS; i++) { const x = i * 48, m = g.createLinearGradient(x, 0, x + 48, 0); m.addColorStop(0, mix(hex, '#0c2418', 0.62)); m.addColorStop(0.5, mix(hex, '#e8f0b8', 0.22)); m.addColorStop(1, mix(hex, '#0c2418', 0.62)); g.fillStyle = m; g.fillRect(x, 0, 49, h); g.lineCap = 'round'; for (let y = 8; y < h; y += gold ? 15 : 21) for (let k = 0; k < 7; k++) { const a = rnd(6.3); g.strokeStyle = gold ? 'rgba(255,240,150,.95)' : k % 3 ? 'rgba(250,240,214,.85)' : 'rgba(150,90,60,.8)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x + 24, y); g.lineTo(x + 24 + Math.cos(a) * 12, y + Math.sin(a) * 10); g.stroke(); } }
  const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(255,250,200,.2)'); m.addColorStop(0.7, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(70,40,20,.5)'); g.fillStyle = m; g.fillRect(0, 0, w, h);
})); };
/** Sandstone with bands of iron in it. 'rock:' for boulders, 'hill:' adds scrub. */
const stone = (hex, scrub) => matte(sheet(1024, 512, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const y = rnd(h); g.strokeStyle = ['rgba(120,58,30,.24)', 'rgba(255,226,186,.26)', 'rgba(70,44,40,.2)'][i % 3]; g.lineWidth = rnd(3, 22); g.beginPath(); g.moveTo(-10, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.0123 + i) * 16 + rnd(-7, 7)); g.stroke(); }
  for (let i = 0; i < 90; i++) smudge(g, rnd(w), rnd(h), rnd(20, 90), i % 2 ? '96,54,38' : '255,222,180', 0.2); speckle(g, w, h, 9000, ['rgba(60,30,24,.3)', 'rgba(255,236,206,.3)', 'rgba(150,84,50,.3)'], 1, 4);
  if (scrub) for (let i = 0; i < 2600; i++) { const x = rnd(w), y = h * (0.12 + 0.88 * Math.sqrt(Math.random())), r = rnd(1, 2.8); g.fillStyle = 'rgba(50,30,24,.35)'; g.beginPath(); g.ellipse(x + r * 0.6, y + r * 0.5, r * 1.2, r * 0.7, 0, 0, 7); g.fill(); g.fillStyle = ['#6f7a3e', '#87904d', '#59683a'][i % 3]; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill(); }
}), 0.95);
PAINTERS.rock = (hex) => stone(hex); PAINTERS.hill = (hex) => stone(hex, true);
/** Soft shade on the ground beneath a thing. */
PAINTERS.shade = (rgb) => new THREE.MeshBasicMaterial({ map: sheet(128, 128, (g) => smudge(g, 64, 64, 64, rgb, 0.6)), transparent: true, depthWrite: false });

// ---- shapes ----
/** Fluted like a cactus: a rounded column whose skin runs in and out along its ribs. */
const ribbed = (squat) => { const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14, y = squat ? 0.5 - 0.5 * Math.cos(t * Math.PI) : t < 0.6 ? t * 1.35 : 0.81 + 0.19 * Math.sin(((t - 0.6) / 0.4) * 1.571), r = squat ? Math.sin(Math.max(0.12, t) * Math.PI) ** 0.75 : (t < 0.6 ? 0.8 + t * 0.34 : Math.cos(((t - 0.6) / 0.4) * 1.571)); return new THREE.Vector2(Math.max(0.001, r * 0.5), y); }); const g = new THREE.LatheGeometry(pts, RIBS * 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 - 0.13 * Math.cos(Math.floor(i / 15) * 1.5708); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; };
const lumpy = (seed, w, h) => { const g = new THREE.SphereGeometry(0.5, w, h), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 9 + seed) * Math.cos(z * 8 - seed) + 0.1 * Math.sin(y * 17 + x * 11 + seed * 2) + 0.05 * Math.sin(z * 31 + y * 23); p.setXYZ(i, x * k, y * k, z * k); } const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat; };
/** A ridge that rises steeply and slopes away, creased by dry gullies. */
const ridge = (seed) => { const g = new THREE.SphereGeometry(0.5, 90, 26, 0, 6.2832, 0, 1.5708), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), gully = Math.sin(a * 13 + seed) * 0.05 + Math.sin(a * 29 + seed * 3 + y * 9) * 0.04 + Math.sin(a * 47 + y * 17) * 0.022, k = 1 + gully * (1.2 - y) + 0.07 * Math.sin(y * 21 + seed); p.setXYZ(i, x * k - y * 0.2, Math.max(-0.02, y * (1 + 0.2 * Math.sin(x * 8 + seed) + 0.11 * Math.sin(x * 19 + z * 13) + 0.06 * Math.sin(x * 43 + z * 31 + seed))), z * k); } const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat; };
export const G = {
  slab: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 20), disc: new THREE.CylinderGeometry(0.5, 0.52, 1, 36), ball: new THREE.SphereGeometry(0.5, 14, 10), ring: new THREE.TorusGeometry(0.5, 0.055, 8, 28), column: ribbed(false), barrel: ribbed(true), blade: new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0), leaf: new THREE.OctahedronGeometry(0.5),
  rockA: lumpy(1.3, 14, 9), rockB: lumpy(4.1, 14, 9), hillA: ridge(0.7), hillB: ridge(3.9), tub: new THREE.LatheGeometry([[0, 0], [0.66, 0], [0.7, 0.05], [0.5, 0.55], [0.52, 0.72], [0.98, 1.3], [1.04, 1.36], [0.98, 1.38], [0.8, 1.16], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 32), basket: new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.5, 1.1], [0.72, 1.16], [0.72, 1.24], [0, 1.24]].map(([x, y]) => new THREE.Vector2(x, y)), 28),
};
export const at = (geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) => { const m = new THREE.Mesh(G[geo], toyMat(color)); m.position.set(...p); m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); m.rotation.set(...r); return m; };
export const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g; };
export const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat();
export const shade = (x, z, w, d = w) => at('plane', 'shade:58,26,30', [x, 0.045, z], [w, d, 1], [-Math.PI / 2, 0, 0]);
/** Repeatable scatter: the garden looks the same on every visit. */
export const hash = (n) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5) % 1;

// ---- planting ----
const GREENS = ['#4f8a58', '#5f9468', '#467a5a'];
const column = (x, z, h, w, k = 0) => [at('column', `cactus:${GREENS[k % 3]}`, [x, 0, z], [w, h, w], [0, k, 0]), shade(x + 0.5, z - 0.2, w * 2.6)];
const barrel = (x, z, w) => [at('barrel', 'cactus:#c9b23a', [x, -0.06, z], [w, w * 0.86, w], [0, x, 0]), at('ball', '#fff0a0', [x, w * 0.8, z], [w * 0.34, w * 0.1, w * 0.34]), shade(x + 0.2, z, w * 1.8)];
/** A saguaro with its arms up. */
const saguaro = (x, z, h, arms = 2) => [...column(x, z, h, 1.5, 1), ...many(arms, (i) => { const d = i % 2 ? -1 : 1, y = h * (0.4 + (i % 3) * 0.1); return [at('column', `cactus:${GREENS[1]}`, [x + 0.35 * d, y, z], [0.72, 1.55, 0.72], [0, 0, -1.42 * d]), at('column', `cactus:${GREENS[1]}`, [x + 1.62 * d, y - 0.12, z], [0.84, h * (0.36 - i * 0.05), 0.84]), at('ball', `cactus:${GREENS[1]}`, [x + 1.6 * d, y + 0.12, z], [0.84, 0.8, 0.84])]; }), ...many(4, (i) => at('ball', i % 2 ? '#fff6e0' : '#f27aa0', [x + Math.cos(i * 1.7) * 0.34, h - 0.08, z + Math.sin(i * 1.7) * 0.34], 0.36))];
export const agave = (x, z, s, tone = '#6d9a8c', y = 0) => [...many(26, (i) => { const a = i * 2.4, up = 0.24 + (i / 26) * 1.12; return at('blade', i % 3 ? tone : mix(tone, '#e6f0c8', 0.28), [x + Math.cos(a) * 0.1 * s, y, z + Math.sin(a) * 0.1 * s], [0.34 * s, (2.2 - i * 0.018) * s, 0.12 * s], [0, 0, 0]).rotateY(-a).rotateZ(-(1.571 - up)); }), ...(y ? [] : [shade(x, z, 3.8 * s)])];
/** Yucca in flower: a tall stalk hung with cream bells. */
const yucca = (x, z, h) => [...agave(x, z, 0.72, '#7d9a5a'), at('cyl', '#8d9a52', [x, h / 2, z], [0.13, h, 0.13]), ...many(30, (i) => { const t = i / 30, a = i * 2.4, r = 0.62 * (1 - t) + 0.1; return at('ball', i % 4 ? '#fff4d2' : '#e6e2a0', [x + Math.cos(a) * r, h * (0.56 + t * 0.46), z + Math.sin(a) * r], [0.27, 0.4, 0.27]); })];
export const boulder = (x, z, w, h = w * 0.62, k = 0) => [at(k % 2 ? 'rockB' : 'rockA', `rock:${['#a9714a', '#b98a66', '#8f6a5c'][k % 3]}`, [x, h * 0.3, z], [w, h, w * 0.8], [0, k * 1.9, 0]), shade(x + 0.3, z, w * 1.5)];
export const shrub = (x, z, s, a = '#6f8f3e', b = '#8fa84c') => many(9, (i) => at('ball', i % 2 ? a : b, [x + Math.cos(i * 2.4) * 0.55 * s, (0.4 + (i % 3) * 0.32) * s, z + Math.sin(i * 2.4) * 0.5 * s], [0.95 * s, 0.8 * s, 0.95 * s]));
const pebbles = (n, w, d, seed) => many(n, (i) => at('ball', ['#e9d9c2', '#c79a7c', '#a87a68', '#f4eadb'][i % 4], [(hash(i + seed) - 0.5) * w, 0.05, 1.4 + (hash(i * 3 + seed) - 0.2) * d], [0.2 + hash(i) * 0.36, 0.2, 0.18 + hash(i + 9) * 0.3]));
/** A creeper that has taken over a wall: dense at the top, trailing off below. */
const vine = (x0, x1, top, z, seed) => many(230, (i) => { const u = hash(i + seed), t = hash(i * 7 + seed), len = 1.4 + 5 * Math.abs(Math.sin(u * 7 + seed)) * (0.55 + 0.45 * Math.sin(u * 23)); const s = 0.36 + hash(i * 5) * 0.34; return at('leaf', ['#3f7a34', '#5f9c3c', '#86b84a', '#4c8a3e'][i % 4], [x0 + (x1 - x0) * u, top - t * t * len - t * 0.4, z + hash(i * 11) * 0.34], [s, s * 1.15, 0.14], [hash(i) - 0.7, hash(i * 2) * 1.4 - 0.7, hash(i * 3) * 3]); });
const geraniums = (x, y, z, s = 1) => [at('cyl', '#b5532e', [x, y + 0.3 * s, z], [0.8 * s, 0.6 * s, 0.8 * s]), ...many(8, (i) => at('ball', '#4c8a3e', [x + Math.cos(i * 2.4) * 0.42 * s, y + 0.72 * s, z + Math.sin(i * 2.4) * 0.42 * s], [0.52 * s, 0.24 * s, 0.52 * s])), ...many(13, (i) => at('ball', i % 3 ? '#e2341f' : '#ff6a3c', [x + Math.cos(i * 2.4) * (0.1 + i * 0.042) * s, y + (1.24 - i * 0.026) * s, z + Math.sin(i * 2.4) * (0.1 + i * 0.042) * s], 0.36 * s))];

// ---- the house, in two halves ----
const long = (y0, y1, deep = 5.6) => { const w = 11.6, tilt = Math.atan2(y1 - y0, w), y = (y0 + y1) / 2; return [at('slab', 'roof:#8c3b22', [0, y + 0.42, -0.2], [w, 0.16, deep], [0, 0, tilt]), at('slab', '#a34a2a', [0, y + 0.26, deep / 2 - 0.22], [w, 0.42, 0.14], [0, 0, tilt]), at('slab', '#4a2519', [0, y + 0.1, 0], [w, 0.3, deep - 0.5], [0, 0, tilt]), ...many(6, (i) => { const x = -5 + i * 2; return at('slab', '#5d2c1c', [x, y - 0.18 + Math.tan(tilt) * x, 0.9], [0.22, 0.42, 3.2], [0, 0, tilt]); })]; };
const steel = (i) => group(at('slab', 'corten:#a4502a', [0, 4.7, -1.6], [10.8, 9.4, 1.4]), at('plane', `garden:${i}`, [1.9, 3.5, -0.86], [5.4, 4.4, 1]), at('slab', '#2a1610', [1.9, 1.24, -0.76], [5.8, 0.18, 0.36]), ...long(10.6, 8.9), at('cyl', '#6e3a26', [-3, 11.4, -1.4], [1.1, 1.6, 1.1]), at('cyl', '#8c4a2e', [-3, 12.2, -1.4], [1.5, 0.22, 1.5]), ...vine(-5.2, -1.4, 9.3, -0.8, i + 1), ...column(-3.9, 1.5, 4.4, 1.25, 1), ...column(-2.7, 1.1, 3.4, 1.05, 2), ...column(-4.9, 2.2, 2.7, 1.3, 0), ...barrel(-1.5, 2.6, 1.15), ...barrel(-0.4, 3, 0.8), ...agave(1.4, 2, 0.95), ...boulder(3.6, 2.2, 2.2, 1.4, i), ...yucca(4.6, 1.3, 5.2), ...pebbles(26, 10, 4, i));
const block = (i) => group(at('slab', 'slump:#d9bd96', [-2.2, 3.9, -1.6], [6.4, 7.8, 1.4]), at('slab', 'slump:#d9bd96', [-6, 4.05, -2], [3, 8.1, 1.2]), at('slab', '#3d2017', [3.1, 6.55, -1.7], [4.4, 1.7, 1.1]), at('plane', 'pivot:#b8692e', [2.5, 3.05, -1.05], [2.9, 6, 1]), at('plane', `garden:${i + 1}`, [4.55, 3.05, -1.06], [1.1, 5.8, 1]), ...[0.98, 3.98, 5.2].map((x) => at('slab', '#4a2519', [x, 3.6, -0.98], [0.18, 7.2, 0.3])), at('plane', `garden:${i + 2}`, [-2.6, 3.7, -0.87], [3.9, 3.2, 1]), at('slab', '#efe0c4', [-2.6, 2, -0.74], [4.3, 0.2, 0.4]),
  ...long(8.9, 7.2, 7), at('slab', 'roof:#8c3b22', [-6.4, 9.32, -0.9], [2.4, 0.16, 5]), ...vine(-5.2, -3.4, 7.9, -0.8, i + 5), ...many(5, (k) => at('slab', k % 2 ? '#cfc4b4' : '#dcd2c2', [2.6, 0.06, 0.6 + k * 1.3], [3.6, 0.14, 1.12])), at('slab', '#c98d3e', [2.6, 0.17, 0.35], [2.6, 0.06, 0.9]), ...column(-0.4, 1.4, 5.4, 1.5, 2), ...column(-3.6, 1.6, 3, 1.35, 1), ...agave(-2, 2.6, 0.85, '#7ea59c'), ...barrel(-4.6, 2.7, 1.05), ...boulder(0.1, 3.4, 1.9, 1.2, i + 1), ...agave(5.2, 1.6, 0.7, '#8aa86a'), ...pebbles(24, 6, 4, i + 3).map((m) => { m.position.x -= 2.2; return m; }), at('ball', 'glow:#ffe2a0', [0.7, 5.6, -0.5], 0.5));

// ---- the patio ----
/** The pierced screen stands three layers deep, so you see the thickness of the blocks as you move past. */
const screen = (i) => group(...[-0.42, -0.21, 0].map((z, k) => at('plane', `breeze:${['#8f4f2b', '#b06a3a', '#e3a25c'][k]}`, [0, 4.5, z], [8.4, 8.4, 1])), ...[-4.45, 4.45].map((x) => at('slab', '#5f3826', [x, 4.8, -0.2], [0.5, 9.6, 0.6])), at('slab', '#7a4a30', [0, 9.5, 0.2], [11, 0.75, 0.8]), ...many(5, (k) => at('slab', '#6b3f2a', [-4 + k * 2, 9.95, 0.6], [0.3, 0.34, 4.4])), at('slab', 'slump:#c9a07a', [0, 0.5, 1.1], [8.6, 1, 1.5]), at('slab', '#5a3422', [0, 1.01, 1.1], [8.1, 0.06, 1.1]), ...many(6, (k) => geraniums(-3.4 + k * 1.36, 0.72, 1.1, 0.86)), ...agave(-3.6, 3, 0.8), ...barrel(3.2, 3, 1.2), ...barrel(4.3, 2.5, 0.8), at('plane', 'shade:58,26,30', [0, 0.05, 1.8], [13, 6, 1], [-Math.PI / 2, 0, 0]), ...pebbles(16, 9, 3, i));
const gate = (i) => group(...[-4.2, 4.2].map((x) => at('slab', 'brick:#a5583f', [x, 3.4, 0], [2.4, 6.8, 1.6])), ...[-4.2, 4.2].map((x) => at('slab', '#e2d4bc', [x, 6.9, 0], [2.7, 0.24, 1.9])), at('slab', '#7a4a30', [0, 8.6, 0], [11.4, 0.7, 0.9]), ...[-4.2, 4.2].map((x) => at('slab', '#5f3826', [x, 7.7, 0], [0.5, 1.6, 0.5])), ...[0.3, 5.2].map((y) => at('slab', '#1f1a1e', [0, y, 0], [6, 0.13, 0.13])), ...many(9, (k) => at('slab', '#1f1a1e', [-2.8 + k * 0.7, 2.75, 0], [0.1, 5, 0.1])), ...many(8, (k) => [at('ring', '#1f1a1e', [-2.45 + k * 0.7, 4.8, 0], 0.62), at('ring', '#1f1a1e', [-2.45 + k * 0.7, 0.72, 0], 0.62)]), ...[-1.4, 0, 1.4].flatMap((x) => [at('ring', '#c98d3e', [x, 2.75, 0.02], 1.3), at('ring', '#1f1a1e', [x, 2.75, 0.02], 0.8)]),
  ...many(4, (k) => at('slab', k % 2 ? '#cfc4b4' : '#dcd2c2', [0, 0.06, 1.2 + k * 1.3], [4.4, 0.14, 1.12])), ...geraniums(-4.2, 7, 0, 1.1), ...agave(4.2, 0, 0.62, '#6d9a8c', 7), ...shrub(-4.6, 2, 1.4), ...boulder(4.2, 2.4, 2, 1.2, i), at('ball', '#e8432c', [2.6, 0.62, 3.2], 1.24), shade(2.9, 3.1, 2), ...shrub(-1.8, -3, 2.2, '#5f8f3e', '#86b04c'), ...shrub(2, -3.4, 2.6, '#4f8038', '#7aa644'));
/** Somewhere to sit: a cane tub chair with cushions, and a drum table. */
const lounge = () => group(at('disc', '#d9d0c2', [0, 0.05, 0.4], [9, 0.12, 6.6]), at('tub', 'wicker:#b9783a', [-1.6, 0.1, 0], [2.3, 2.5, 2.1], [0, 0.4, 0]), at('ball', '#6f9a3c', [-2.5, 3.1, -0.6], [2.2, 1.7, 1.1], [-0.3, 0.3, 0.3]), at('ball', '#f2a56a', [-1, 3.05, -0.35], [1.9, 1.6, 1], [-0.3, -0.2, -0.2]), at('ball', '#e9d3a4', [-1.6, 2.75, 0.4], [3, 0.7, 2.7]), at('basket', 'wicker:#a5642c', [2.4, 0.1, 0.8], [1.5, 1.7, 1.5]), ...geraniums(2.4, 2.2, 0.8, 1.25), shade(-1.2, 0.2, 7, 6), ...saguaro(5, -2.6, 8.4, 2), ...agave(-5, -1, 1.1), ...boulder(4.8, 1.6, 1.6, 1, 2));
const garden = (i) => group(...saguaro(-2.2, -0.6, 9.4, 3), ...column(1.4, -1.2, 5.2, 1.5, 0), ...column(2.7, -0.4, 3.8, 1.25, 1), ...yucca(4.6, 0.2, 6.6), ...agave(-4.7, 1.2, 1.15), ...agave(0.4, 1.7, 0.9, '#8aa86a'), ...barrel(2.6, 1.9, 1.35), ...barrel(3.9, 2.3, 0.95), ...barrel(-2.3, 2.1, 1.1), ...boulder(-0.9, 0.7, 2.8, 1.9, i), ...boulder(5, 2, 1.7, 1, i + 1), ...shrub(-3.9, -1.9, 1.6), ...shrub(3.6, -2.4, 1.8, '#7f8f46', '#a8b05a'), ...pebbles(34, 11, 3.4, i + 7));
export const desertProp = (i) => [steel, block, garden, screen, lounge, gate, garden][i % 7](i);

/** Desert mountains in the haze. */
export const mountains = () => [['hillA', -0.5, 84, 58, 19, '#b3734e', 0.4], ['hillB', 0.3, 96, 76, 15, '#a8806a', 2], ['hillA', 1.15, 90, 50, 22, '#b98058', 3.4], ['hillB', 1.95, 94, 74, 14, '#a97a66', 1], ['hillA', 2.75, 88, 58, 20, '#b3734e', 5], ['hillB', 3.55, 97, 80, 15, '#ab8468', 0.2], ['hillA', 4.4, 90, 60, 18, '#b57a55', 2.6], ['hillB', 5.1, 95, 66, 16, '#a8806a', 4.4]].map(([k, a, r, w, h, c, turn]) => at(k, `hill:${c}`, [Math.cos(a) * r, -0.8, Math.sin(a) * r], [w, h * 2, w * 0.7], [0, turn, 0]));
/** Open desert between the garden and the mountains. */
export const outback = () => many(46, (i) => { const a = i * 2.4, r = 33 + hash(i) * 26, x = Math.cos(a) * r, z = Math.sin(a) * r, all = i % 4 === 0 ? column(x, z, 4 + hash(i * 3) * 5, 1.5, i) : i % 4 === 1 ? boulder(x, z, 1.6 + hash(i * 5) * 2.6, undefined, i) : shrub(x, z, 0.8 + hash(i * 7), ['#7f8f46', '#8a8450'][i % 2], ['#a8b05a', '#b3a86a'][i % 2]); return all; });

// ---- underfoot ----
const pea = () => sheet(1024, 1024, (g, w) => {
  g.fillStyle = '#8a5238'; g.fillRect(0, 0, w, w); const tones = ['#c98a5e', '#b5714a', '#dba67a', '#a4603f', '#e6bf96', '#94563a', '#c07f58'];
  for (let i = 0; i < 15000; i++) { const x = rnd(w), y = rnd(w), r = rnd(2.4, 6.4), a = rnd(3); for (const dx of x < 9 ? [0, w] : x > w - 9 ? [0, -w] : [0]) for (const dy of y < 9 ? [0, w] : y > w - 9 ? [0, -w] : [0]) { g.fillStyle = 'rgba(64,28,20,.55)'; g.beginPath(); g.ellipse(x + dx + 1.3, y + dy + 1.7, r, r * 0.75, a, 0, 7); g.fill(); g.fillStyle = tones[i % 7]; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.75, a, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,214,.34)'; g.beginPath(); g.ellipse(x + dx - r * 0.3, y + dy - r * 0.25, r * 0.4, r * 0.24, a, 0, 7); g.fill(); } }
}, [1, 1]);
const paver = () => sheet(512, 512, (g, w, h) => { g.fillStyle = '#d8cfc0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) smudge(g, rnd(w), rnd(h), rnd(40, 130), i % 2 ? '150,120,100' : '255,250,238', 0.17); speckle(g, w, h, 7000, ['rgba(110,86,72,.34)', 'rgba(255,252,244,.5)', 'rgba(168,110,78,.4)'], 1, 4); g.strokeStyle = 'rgba(96,60,44,.4)'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h / 2, w * 0.488, 0, 7); g.stroke(); });
/** Raked pea gravel with round concrete stepping stones wandering off towards the house. */
export function desertGround() {
  const g = new THREE.Group(), geo = new THREE.CircleGeometry(90, 72), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getY(i) / 9); geo.rotateX(-Math.PI / 2);
  const gravel = new THREE.Mesh(geo, matte(pea(), 0.95)); gravel.receiveShadow = true; g.add(gravel); const top = new THREE.MeshStandardMaterial({ map: paver(), roughness: 0.92 }), side = new THREE.MeshStandardMaterial({ color: '#b3a48f', roughness: 0.95 });
  for (let path = 0; path < 5; path++) for (let k = 0; k < 7; k++) { const r = 8.6 + k * 1.95, a = path * 1.2566 + 0.35 + Math.sin(k * 0.9 + path * 2) * 0.13, s = [1.7, 1.15, 1.9, 1.35, 1.6, 1.2, 1.8][(k + path * 2) % 7]; const m = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.56, s * 0.58, 0.07, 32), [side, top, side]); m.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r); m.rotation.y = k * 1.3 + path; m.receiveShadow = true; g.add(m); }
  return g;
}
