// The organic level's garden: a real lawn that moves in the wind, shell houses with pebbled glass, a house like a surfacing whale, bougainvillea, a slide down a green hill.
import * as THREE from 'three';
import { PAINTERS, rnd, mix, toyMat } from './textures.js';
import { sheet, matte, smudge, speckle, at, group, many, shade, hash, shrub, G } from './desert.js';

// ---- surfaces ----
/** Mown grass, seen from far enough away that single blades blur. Seamless. */
const turf = (S) => (g) => {
  g.fillStyle = '#4f9a24'; g.fillRect(0, 0, S, S); const wrap = (x, y, r, draw) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) draw(x + a, y + b); };
  for (let i = 0; i < 70; i++) { const r = rnd(60, 220); wrap(rnd(S), rnd(S), r, (x, y) => smudge(g, x, y, r, ['150,205,50', '24,84,22', '196,216,70'][i % 3], 0.2)); }
  g.lineCap = 'round'; const tones = ['#6db82e', '#3f861f', '#8fd23c', '#579f28', '#2f7019', '#a5da4a', '#76bd34'];
  for (let i = 0; i < 30000; i++) { const x = rnd(S), y = rnd(S), a = rnd(6.3), l = rnd(5, 14); g.strokeStyle = tones[i % 7]; g.globalAlpha = rnd(0.35, 0.95); g.lineWidth = rnd(0.9, 2.2); wrap(x, y, 15, (u, v) => { g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + Math.cos(a) * l * 0.6, v + Math.sin(a) * l * 0.6 - 2, u + Math.cos(a + 0.4) * l, v + Math.sin(a + 0.4) * l); g.stroke(); }); } g.globalAlpha = 1;
};
PAINTERS.turf = (n) => matte(sheet(1024, 1024, turf(1024), [+n, +n]), 0.95);
/** Hand-trowelled ferrocement: soft, uneven, a little weathered. */
PAINTERS.plaster = (hex) => matte(sheet(512, 512, (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) smudge(g, rnd(w), rnd(h), rnd(20, 110), i % 2 ? '255,255,255' : '120,96,74', 0.12); speckle(g, w, h, 5000, ['rgba(90,70,54,.16)', 'rgba(255,255,255,.32)'], 1, 3); }), 0.85);
/** The snail's markings: rust flames that follow the flutes. */
const FLUTES = 11;
PAINTERS.shell = (hex) => matte(sheet(1408, 1024, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) smudge(g, rnd(w), rnd(h), rnd(30, 140), i % 2 ? '255,255,250' : '196,160,120', 0.14); const u = w / FLUTES;
  for (let i = 0; i <= FLUTES; i++) for (const [wide, tone, alpha] of [[0.4, '196,120,66', 0.42], [0.27, '158,74,34', 0.62], [0.12, '92,36,20', 0.75]]) { g.fillStyle = `rgba(${tone},${alpha})`; g.beginPath(); const mid = (t) => i * u + Math.sin(t * 7 + i * 1.3) * u * 0.16, half = (t) => u * wide * 0.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7 * (0.75 + 0.35 * Math.sin(t * 19 + i * 2)); for (let k = 0; k <= 40; k++) { const t = k / 40; g.lineTo(mid(t) - half(t), h * (0.92 - t * 0.62)); } for (let k = 40; k >= 0; k--) { const t = k / 40; g.lineTo(mid(t) + half(t), h * (0.92 - t * 0.62)); } g.fill(); }
  speckle(g, w, h, 9000, ['rgba(80,50,34,.16)', 'rgba(255,255,255,.3)'], 1, 3);
}), 0.75);
/** Coloured glass pebbles of every size, packed into white plaster and lit from behind. */
PAINTERS.pebbled = () => { const map = sheet(1400, 900, (g, w, h) => {
  g.fillStyle = '#f4ecdc'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, ['rgba(130,110,90,.2)', 'rgba(255,255,255,.5)']); const glass = ['#e8412c', '#f8a01c', '#f8d21c', '#3fae3a', '#1c8fe0', '#6a4fc0', '#22b5a5', '#f0719a', '#c42a4a', '#2458b8', '#f47a1c'], put = [], near = 130;
  for (let i = 0; i < 9000; i++) { const x = rnd(w), y = rnd(h); let r = i < 200 ? rnd(46, 66) : i < 1500 ? rnd(26, 40) : rnd(6, 18); for (const p of put) if (Math.abs(p[0] - x) < near && Math.abs(p[1] - y) < near) r = Math.min(r, Math.hypot(p[0] - x, p[1] - y) - p[2] - 5); if (r > 5) put.push([x, y, r]); }
  put.forEach(([x, y, r], i) => { const c = glass[Math.floor(((x / w) * 5 + (y / h) * 4 + rnd(3.2)) * 1.3) % 11]; g.fillStyle = 'rgba(90,70,60,.55)'; g.beginPath(); g.arc(x - 1, y - 2, r + 2, 0, 7); g.fill(); const m = g.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r); m.addColorStop(0, mix(c, '#fffbe0', 0.45)); m.addColorStop(0.4, c); m.addColorStop(1, mix(c, '#1a0c20', 0.42)); g.fillStyle = m; g.beginPath(); g.ellipse(x, y, r, r * (0.84 + (i % 5) * 0.035), i, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - r * 0.36, y - r * 0.4, r * 0.2, r * 0.11, -0.7, 0, 7); g.fill(); });
}); return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.38, roughness: 0.3 }); };
/** A sun-coloured bubble window. */
PAINTERS.amber = () => new THREE.MeshBasicMaterial({ map: sheet(256, 128, (g, w, h) => { const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, '#fff0a0'); m.addColorStop(0.35, '#ffb52e'); m.addColorStop(0.75, '#f2761a'); m.addColorStop(1, '#a83a10'); g.fillStyle = m; g.fillRect(0, 0, w, h); for (let x = 20; x < w; x += 64) smudge(g, x, h * 0.36, 22, '255,255,240', 0.8); }) });
/** Copper-green skin with rose and rust coming through. */
PAINTERS.patina = () => matte(sheet(1024, 512, (g, w, h) => { g.fillStyle = '#a4cfa0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) smudge(g, rnd(w), rnd(h), rnd(24, 120), ['84,170,146', '214,222,160', '214,128,96', '70,146,112', '236,204,166', '110,190,180'][i % 6], 0.26); speckle(g, w, h, 10000, ['rgba(50,80,60,.22)', 'rgba(250,250,220,.26)'], 1, 4); }), 0.8);
/** Fair-weather clouds. */
PAINTERS.cloud = (n) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, map: sheet(768, 384, (g, w, h) => {
  const puffs = many(46, (i) => { const x = w * (0.16 + 0.68 * hash(i + n * 50)), lift = Math.sin(((x / w - 0.16) / 0.68) * Math.PI); return [[x, h * (0.72 - 0.42 * lift * hash(i * 3 + n * 9)), 28 + 54 * lift * hash(i * 7 + +n)]]; });
  for (const [x, y, r] of puffs) smudge(g, x, y + r * 0.35, r * 1.5, '170,192,222', 0.5); for (const [x, y, r] of puffs) { smudge(g, x - r * 0.1, y - r * 0.2, r * 1.3, '255,255,255', 0.85); smudge(g, x - r * 0.2, y - r * 0.4, r * 0.8, '255,255,255', 0.9); }
}) });

// ---- shapes ----
const lathe = (pts, seg, bend) => { const g = new THREE.LatheGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(48).map((v) => new THREE.Vector2(Math.max(0.001, v.x), v.y)), seg), p = g.attributes.position; if (bend) for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), a = (Math.floor(i / 49) / seg) * Math.PI * 2; bend(v, a, (i % 49) / 48); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
G.turnip = lathe([[2.5, 0], [2, 0.7], [2.5, 1.5], [4.6, 3], [5, 4.2], [4.2, 5.4], [2.5, 6.7], [1.2, 8.3], [0.55, 10.2], [0.16, 12.2], [0, 13]], FLUTES * 8, (v, a, t) => { const swell = Math.sin(Math.min(1, t * 1.25) * Math.PI), k = 1 + 0.075 * swell * Math.cos(a * FLUTES + Math.sin(t * 7) * 0.9); v.x = v.x * k + t * t * 0.9; v.z *= k * 0.86; });
G.bloom = lathe([[0, 0.7], [1.6, 0.72], [2.6, 1], [3.3, 1.75], [3.7, 2.3], [3.95, 2.25], [3.8, 1.6], [3, 0.6], [2.4, 0]], 90, (v, a, t) => { const k = 1 + 0.24 * Math.cos(a * 5) * Math.min(1, t * 1.6); v.x *= k; v.z *= k; v.y *= 1 + 0.1 * Math.cos(a * 5) * t; });
// A tunnel lying on its side, tail closed, mouth flaring open, with an inside as well as an outside.
G.whale = lathe([[0, 0], [1, 0.5], [1.8, 2], [2.2, 4.4], [2.35, 6.6], [2.9, 8.8], [3.5, 10.4], [3.55, 10.9], [3.15, 10.6], [2.6, 9.2], [2, 7.4]], 56, (v, a, t) => { v.z *= 0.86; if (t > 0.5) v.y += Math.cos(a - 1.5708) * (t - 0.5) * 2.4; }).rotateZ(-Math.PI / 2);
G.dome = new THREE.SphereGeometry(0.5, 40, 14, 0, 6.2832, 0, 1.5708); G.orb = new THREE.SphereGeometry(0.5, 24, 16); G.rim = new THREE.TorusGeometry(0.5, 0.08, 12, 36); G.trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.3, 1.6, 0.1], [-0.2, 3.4, 0], [0.2, 5.2, 0]].map((v) => new THREE.Vector3(...v))), 16, 0.32, 9);
// The glass wing: a teardrop, and a fat rolled edge round it.
const WING = [[-0.5, 0], [-0.8, 3.4], [0.6, 6.2], [3.2, 6.9], [6.4, 5.7], [9.2, 3.5], [10.8, 1.7], [10.7, 0.5], [9.2, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0)), edge = new THREE.CatmullRomCurve3(WING, true, 'centripetal');
G.wing = new THREE.ShapeGeometry(new THREE.Shape(edge.getPoints(80).map((v) => new THREE.Vector2(v.x, v.y)))); { const uv = G.wing.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 1) / 12, uv.getY(i) / 7.6); }
G.wingRim = new THREE.TubeGeometry(edge, 90, 0.42, 12, true);
/** A slide: half a pipe swept down a curve. */
G.slide = (() => { const c = new THREE.CatmullRomCurve3([[1.4, 5.2, -2.2], [2.2, 4.3, -0.4], [1, 3, 1.4], [-0.9, 1.7, 2.6], [-0.8, 0.7, 4.4], [0.4, 0.35, 5.8]].map((v) => new THREE.Vector3(...v))), N = 44, M = 14, pos = [], uv = [], idx = [], up = new THREE.Vector3(0, 1, 0); for (let i = 0; i <= N; i++) { const p = c.getPoint(i / N), side = c.getTangent(i / N).cross(up).normalize(); for (let k = 0; k <= M; k++) { const a = (k / M) * Math.PI, r = 1.02; pos.push(p.x + side.x * Math.cos(a) * r, p.y + 0.72 - Math.sin(a) * 0.86, p.z + side.z * Math.cos(a) * r); uv.push(k / M, i / 11); if (i < N && k < M) { const q = i * (M + 1) + k; idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
PAINTERS.chute = (hex) => { const m = PAINTERS.plaster(hex); m.side = THREE.DoubleSide; return m; };

// ---- planting ----
const PINKS = ['#e0219a', '#f24cb4', '#c4148a', '#ff7ac8'], LEAVES = ['#2f7a34', '#3f9240', '#246428', '#5cab46'];
/** Bougainvillea: a dark leafy heap with colour thickest where the sun gets at it. */
const bougain = (x, y, z, w, h, seed = 0, pinks = PINKS) => [at('orb', pinks === LIME ? '#5a9a2a' : '#2c6e30', [x, y + h * 0.28, z], [w * 0.8, h * 0.84, w * 0.58]), ...many(Math.round(190 + w * 40), (i) => { const a = i * 2.39996, u = 0.02 + 0.98 * hash(i + seed), q = Math.sqrt(1 - u * u), lump = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(u * 13 + a * 5), pink = hash(i * 3 + seed) < 0.3 + u * 0.5, s = (pink ? 0.5 : 0.62) * (0.75 + hash(i * 5) * 0.6); return at('leaf', pink ? pinks[i % pinks.length] : LEAVES[i % 4], [x + Math.cos(a) * q * w * 0.5 * lump, y + h * 0.3 + (u * 1.02 - 0.3) * h * 0.52 * lump, z + Math.sin(a) * q * w * 0.36 * lump], [s, s, s * 0.45], [a, i, u * 3]); })];
const tree = (x, z, h, tones) => { const k = h / 8; return [at('trunk', 'plaster:#8a6448', [x, 0, z], [k * 1.2, k, k * 1.2]), ...[[0, 6.6, 0, 5.4], [-2, 5.6, 0.5, 3.8], [2, 5.8, 0.2, 4.1], [0.3, 8.2, -0.3, 3.6]].flatMap(([a, b, c, w], j) => bougain(x + a * k, (b - w * 0.3) * k, z + c * k, w * k * 1.1, w * k * 0.95, j * 31, tones)), shade(x, z, 7 * k)]; };
const JACARANDA = ['#8a5ad8', '#a67cf0', '#7444c4', '#c09cff'], LIME = ['#a5d43c', '#c2e65a', '#86bd30', '#7ab52c'];
const mushrooms = (x, z, n, dx) => many(n, (k) => [at('disc', 'plaster:#efe6d6', [x + k * dx, 0.42 - k * 0.06, z + k * 1.35], [1.9 - (k % 2) * 0.3, 0.16, 1.35]), at('cyl', '#cdbfa8', [x + k * dx, 0.16, z + k * 1.35], [0.6, 0.4, 0.5])]);

// ---- houses ----
const porthole = (x, y, z, s, turn = 0, tilt = 0) => group(at('orb', 'amber:', [0, 0, 0], [s, s, s * 0.45]), at('rim', 'plaster:#f3eadb', [0, 0, 0.05], [s * 1.06, s * 1.06, s * 1.2])).translateX(x).translateY(y).translateZ(z).rotateY(turn).rotateX(tilt);
const shell = (i) => { const wing = group(at('wing', 'pebbled:', [0, 0, 0]), at('wingRim', 'plaster:#f3eadb', [0, 0, 0.02])); wing.position.set(-1.4, 0, 0.5); wing.rotation.y = -0.2; wing.scale.setScalar(0.92);
  return group(at('turnip', 'shell:#f2e6d0', [-3, 0, 0], [0.98, 0.98, 0.98]), wing, porthole(-1.4, 5.2, 3.35, 2.1, 0.35, -0.12), porthole(-4.9, 3.6, 3.5, 1.2, -0.45), porthole(-0.7, 7.2, 1.7, 1.15, 0.5, -0.5), ...mushrooms(-2.2, 4.4, 4, 0.9), ...bougain(-7.4, 0, 1.6, 4, 3.4, i + 2), ...bougain(7.8, 0, 2.1, 3, 1.9, i + 9, LIME), ...shrub(3, 2, 0.7, '#3f9240', '#5cab46'), shade(-2, 1.6, 15, 8)); };
const whale = (i) => { const body = group(at('whale', 'patina:', [0, 0, 0]), at('orb', 'amber:', [9.1, 0.35, 0], [0.9, 5.5, 4.7]), ...[-0.85, 0.85].map((z) => at('cyl', 'plaster:#e4e6c8', [9.55, 0.35, z], [0.2, 4.9, 0.2])), at('cyl', 'plaster:#e4e6c8', [9.55, 0.1, 0], [0.18, 4.4, 0.18], [Math.PI / 2, 0, 0]), at('blade', 'patina:', [2.2, 1.7, 0], [1, 1.7, 0.36], [0, 0, 0.7]), at('blade', 'patina:', [0.6, 1.1, 0], [0.7, 1.2, 0.3], [0, 0, 0.8]), group(at('orb', '#bfe2ea', [0, 0, 0], [1.7, 1.45, 0.4]), at('rim', 'patina:', [0, 0, 0.08], [1.9, 1.6, 1.6])).translateX(3).translateY(0.35).translateZ(1.8).rotateX(-0.06), group(at('orb', '#7a3a1e', [0, 0, 0], [1.5, 1.1, 0.3]), at('rim', 'patina:', [0, 0, 0.05], [1.65, 1.25, 1.4])).translateX(5.5).translateY(0.5).translateZ(1.98).rotateX(-0.06)); body.position.set(-4.2, 6.3, -2.6); body.rotation.set(0, -0.8, 0.07); body.scale.setScalar(0.88);
  return group(at('dome', 'turf:3', [0, -0.3, -1], [18, 9.4, 11]), body, ...bougain(-3.7, 2.6, 2.4, 6.4, 3.8, i), ...bougain(1.6, 2.2, 3, 5.2, 3.2, i + 5), ...bougain(5.7, 0.4, 2.7, 4, 3, i + 11, ['#ff5a7a', '#f2307a', '#ff8a5a', '#e0219a']), shade(0, 2.6, 18, 9)); };
const slideHill = (i) => group(at('dome', 'turf:3', [1.6, -0.3, -2.6], [13, 11.4, 10.5]), at('dome', 'turf:2', [-5, -0.3, -1.6], [9, 6, 8]), at('slide', 'chute:#a9c79a', [1.2, 0.1, 0]), ...bougain(-2.6, 0.5, 2.1, 5, 4.2, i + 3), ...bougain(4.7, 0.2, 1.9, 4.4, 3.8, i + 7), ...bougain(1.7, 4.8, -3, 3.8, 2.4, i + 13), shade(0, 2.6, 17, 8));
const seat = (i) => group(group(at('bloom', 'gloss:#f9b81c', [0, 0, 0], [0.98, 0.9, 0.98]), at('orb', '#a8431c', [0, 0.9, 0], [1.8, 0.7, 1.8]), at('orb', '#e8641c', [0, 1.35, 0], [0.8, 1, 0.8])).translateY(0.95).rotateX(0.36), ...many(9, (k) => { const a = k * 0.7 + 0.35; return bougain(Math.cos(a) * 5, 0, Math.sin(a) * 4.4 - 0.3, 2.2, 1.2, k + i, LIME); }), shade(0, 0, 13, 11), ...tree(-4.6, -4, 9, JACARANDA));
const grove = (i) => group(...tree(-2.4, -1.2, 11, i % 2 ? JACARANDA : LIME), ...tree(3.4, -2.2, 8.6, i % 2 ? LIME : PINKS), ...bougain(0.7, 0, 1.8, 4.4, 2.6, i), ...bougain(-5, 0, 1.7, 3, 2, i + 4, ['#ffb52e', '#ffd34a', '#ff8a2e', '#ffe27a']));
export const meadowProp = (i) => [shell, grove, slideHill, whale, grove, seat, slideHill][i % 7](i);
/** Green hills further off, and clouds. */
export const downs = () => [...many(11, (i) => { const a = i * 0.571 + 0.2, r = 58 + (i % 3) * 9; return at('dome', 'turf:7', [Math.cos(a) * r, -1.5, Math.sin(a) * r], [44 + (i % 4) * 7, 15 + (i % 3) * 7, 30], [0, -a + 1.57, 0]); }), ...many(30, (i) => { const a = i * 2.4, r = 38 + hash(i) * 12; return [at('orb', LEAVES[i % 4], [Math.cos(a) * r, 1, Math.sin(a) * r], [3 + hash(i * 3) * 3, 3, 3.4]), at('orb', LEAVES[(i + 1) % 4], [Math.cos(a + 0.05) * r, 0.9, Math.sin(a + 0.05) * r], [2.6, 2.4 + hash(i) * 1.5, 2.6])]; }), ...many(9, (i) => { const a = i * 0.698 + 0.15, m = at('plane', `cloud:${i % 3}`, [Math.cos(a) * 82, 27 + (i % 3) * 9, Math.sin(a) * 82], [40 + (i % 2) * 14, 18 + (i % 2) * 6, 1], [0, -a - 1.5708, 0]); return m; })];

// ---- the lawn ----
/** Stepping stones leave the stage in two lazy curves. */
const STONES = many(2, (path) => many(6, (k) => { const r = 8.5 + k * 2.25, a = path * 3.1 + 0.9 + Math.sin(k * 0.8 + path) * 0.16; return [[Math.cos(a) * r, Math.sin(a) * r, [1.05, 0.8, 1.15, 0.9][(k + path) % 4]]]; }));
/** One tuft is seven bent blades. Normals point up, so a field of them is lit as a field and not as thousands of slivers. */
export function tufts(low, high) {
  const pos = [], nor = [], col = [], root = new THREE.Color(low), tip = new THREE.Color(high); for (let b = 0; b < 7; b++) { const a = b * 2.4, d = 0.05 + b * 0.035, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 0.03, h = 0.24 + (b % 3) * 0.07, bx = Math.cos(a) * 0.09, bz = Math.sin(a) * 0.09, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, mid = root.clone().lerp(tip, 0.5); const L = [x - sx, 0, z - sz], R = [x + sx, 0, z + sz], l = [x + bx * 0.4 - sx * 0.7, h * 0.55, z + bz * 0.4 - sz * 0.7], r = [x + bx * 0.4 + sx * 0.7, h * 0.55, z + bz * 0.4 + sz * 0.7], T = [x + bx * 1.5, h, z + bz * 1.5]; for (const [v, c] of [[L, root], [R, root], [r, mid], [L, root], [r, mid], [l, mid], [l, mid], [r, mid], [T, tip]]) { pos.push(...v); nor.push(0, 1, 0); col.push(c.r, c.g, c.b); } }
  const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); tuft.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return tuft;
}
/** A material whose blades lean with the wind, and the clock that drives it. */
export function breezy() {
  const wind = { value: 0 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  mat.onBeforeCompile = (s) => { s.uniforms.wind = wind; s.vertexShader = `uniform float wind;\n${s.vertexShader}`.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec2 at = instanceMatrix[3].xz; float gust = sin(wind * 1.3 + at.x * 0.35 + at.y * 0.22) + 0.5 * sin(wind * 3.1 + at.x * 1.1 - at.y * 0.8); transformed.x += gust * position.y * position.y * 0.55; transformed.z += gust * position.y * position.y * 0.3;'); s.fragmentShader = s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  return { wind, mat };
}
/** Turf, and standing on it thousands of blades that lean with the wind. */
export function lawn(still) {
  const g = new THREE.Group(), geo = new THREE.CircleGeometry(90, 72), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 11, p.getY(i) / 11); geo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(geo, matte(sheet(1024, 1024, turf(1024), [1, 1]), 0.95)); ground.receiveShadow = true; g.add(ground);
  for (const [x, z, r] of STONES) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 0.16, 30), toyMat('plaster:#efe6d6')); m.position.set(x, 0.06, z); m.scale.z = 0.82; m.rotation.y = x; m.receiveShadow = true; g.add(m); }
  const tuft = tufts('#3b7d1c', '#a4dc48'), { wind, mat } = breezy();
  const N = innerWidth < 760 ? 8500 : 13000, blades = new THREE.InstancedMesh(tuft, mat, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); let n = 0;
  for (let i = 0; n < N && i < N * 2; i++) { const r = Math.sqrt(7.05 ** 2 + Math.random() * (24 ** 2 - 7.05 ** 2)), a = Math.random() * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; if (STONES.some(([u, v, s]) => Math.hypot(u - x, v - z) < s + 0.12)) continue; const s = (0.8 + Math.random() * 0.75) * (r < 8 ? 1.15 : 1); blades.setMatrixAt(n, m4.compose(new THREE.Vector3(x, -0.02, z), q.setFromAxisAngle(up, Math.random() * 6.3), new THREE.Vector3(s, s * (0.75 + Math.random() * 0.6), s))); blades.setColorAt(n++, c.setHSL(0.24 + Math.random() * 0.07, 0.45, 0.72 + Math.random() * 0.24)); }
  blades.count = n; blades.receiveShadow = true; blades.frustumCulled = false; if (!still) blades.onBeforeRender = () => { wind.value = (performance.now() / 1000) % 3600; }; g.add(blades);
  // Daisies and buttercups, here and there.
  const daisy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 5).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 420); for (let i = 0; i < 420; i++) { const k = i % 60, ca = k * 1.7, cr = 8 + hash(k) * 13, x = Math.cos(ca) * cr + rnd(-0.9, 0.9), z = Math.sin(ca) * cr + rnd(-0.9, 0.9), hide = Math.hypot(x, z) < 7.2; daisy.setMatrixAt(i, m4.makeTranslation(x, hide ? -2 : 0.27 + Math.random() * 0.08, z)); daisy.setColorAt(i, c.set(['#ffffff', '#ffe04a', '#ffffff', '#ff9ad0'][k % 4])); } daisy.frustumCulled = false; g.add(daisy);
  return g;
}
