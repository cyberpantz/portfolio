// Wooden toy models built from simple turned and sanded shapes: animals, foods, scenery, Don Bongó.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toyMat } from './textures.js';
import { PAINT } from './config.js';
import { meadowProp, downs } from './meadow.js';
import { desertProp, mountains, outback } from './desert.js';
import { villageProp, beyond } from './village.js';
import * as play from './instruments.js';
import { beast, croc, frog, cow, llama, oddity, eyesOf, mouthOf, armOf } from './creatures.js';

const G = {
  ball: new THREE.SphereGeometry(0.5, 24, 18), box: new RoundedBoxGeometry(1, 1, 1, 2, 0.08), slab: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
  cone: new THREE.ConeGeometry(0.5, 1, 20), taper: new THREE.CylinderGeometry(0.36, 0.5, 1, 24), arc: new THREE.TorusGeometry(0.5, 0.13, 10, 20, Math.PI),
  plane: new THREE.PlaneGeometry(1, 1), dome: new THREE.SphereGeometry(0.5, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), ring: new THREE.TorusGeometry(0.5, 0.1, 10, 24), half: new THREE.CylinderGeometry(0.5, 0.5, 1, 24, 1, false, 0, Math.PI), drum: new THREE.CylinderGeometry(0.62, 0.42, 1, 28),
};
/** part('ball', 'tomato', [x,y,z], [sx,sy,sz], [rx,ry,rz]) */
function part(geo, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(G[geo], toyMat(color)); m.position.set(...p); m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); m.rotation.set(...r); m.castShadow = shadow; return m;
}
const group = (...kids) => { const g = new THREE.Group(), all = kids.flat(); if (all.length) g.add(...all); return g; };
const eyes = (x, y, z, s = 0.24) => [-1, 1].flatMap((d) => [part('ball', '#fffaf0', [x, y, z * d], s), part('ball', '#1c1210', [x + s * 0.3, y, z * d + d * s * 0.16], s * 0.6)]);
const legs = (color, x, z, h, w) => [-1, 1].flatMap((a) => [-1, 1].map((b) => part('taper', color, [x * a, 0.55 + h / 2, z * b], [w, h, w])));
/** Every animal rides a little pull-along cart. */
function cart(len, wide, color, wheel) {
  const wheels = [-1, 1].flatMap((a) => [-1, 1].map((b) => { const w = group(part('cyl', wheel, [0, 0, 0], [0.66, 0.2, 0.66], [Math.PI / 2, 0, 0]), part('cyl', 'pine', [0, 0, 0], [0.2, 0.26, 0.2], [Math.PI / 2, 0, 0]), part('box', 'pine', [0.2, 0, 0], [0.12, 0.12, 0.23])); w.position.set(len * 0.33 * a, 0.33, wide * 0.56 * b); return w; }));
  const g = group(part('box', color, [0, 0.5, 0], [len, 0.24, wide]), wheels); g.userData.wheels = wheels; return g;
}
const tagged = (tag, m) => { m.userData.tag = tag; return m; };
const pair = (fn) => [-1, 1].flatMap(fn);
const BODIES = {
  // The red lion is a nod to old painted toy wagons.
  lion: () => ({ cart: cart(3.1, 1.6, 'pine', 'tomato'), parts: [
    ...legs('tomato', 0.85, 0.42, 1, 0.46), part('ball', 'tomato', [-0.2, 2, 0], [2.7, 1.45, 1.35]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 9) * 6.283; return part('ball', i % 2 ? 'orange' : 'yellow', [1.1, 2.85 + Math.cos(a) * 0.72, Math.sin(a) * 0.72], [0.55, 0.85, 0.85]); }),
    part('ball', 'tomato', [1.4, 2.85, 0], 1.35), part('ball', 'pine', [1.92, 2.62, 0], [0.55, 0.5, 0.75]), part('ball', 'ink', [2.14, 2.78, 0], [0.22, 0.2, 0.3]), ...pair((d) => [part('ball', 'tomato', [1.25, 3.55, 0.5 * d], 0.42)]),
    part('arc', 'tomato', [-1.65, 2.5, 0], [1, 1.5, 0.9], [0, 0, 1.2]), part('ball', 'yellow', [-1.95, 3.2, 0], 0.5), ...eyes(1.92, 3.1, 0.28, 0.26)] }),
  peacock: () => ({ cart: cart(2.6, 1.4, 'lacquer', 'gold'), parts: [
    part('ball', 'sapphire', [0.1, 1.6, 0], [1.9, 1.5, 1.2]), part('taper', 'sapphire', [0.95, 2.45, 0], [0.62, 1.7, 0.62], [0, 0, -0.2]), part('ball', 'sapphire', [1.18, 3.4, 0], 0.75), part('cone', 'gold', [1.65, 3.35, 0], [0.24, 0.5, 0.24], [0, 0, -Math.PI / 2]),
    ...[-1, 0, 1].flatMap((d) => [part('cyl', 'gold', [1.05, 3.95, d * 0.14], [0.05, 0.5, 0.05], [d * 0.35, 0, 0.1]), part('ball', 'emerald', [1.03, 4.2, d * 0.23], 0.17)]),
    ...Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 2.7, y = Math.cos(a), z = Math.sin(a); return [part('ball', i % 2 ? 'emerald' : 'teal', [-0.75, 1.7 + y * 1.45, z * 1.45], [0.16, 2.6, 0.72], [a, 0, 0]), part('ball', 'gold', [-0.68, 1.7 + y * 2.35, z * 2.35], [0.17, 0.55, 0.55]), part('ball', 'sapphire', [-0.64, 1.7 + y * 2.35, z * 2.35], [0.18, 0.3, 0.3])]; }).flat(), ...eyes(1.4, 3.5, 0.24, 0.2)] }),
  // Off the Gulf for the second set, parasol up.
  pelican: () => ({ cart: cart(2.6, 1.4, 'purple', 'gold'), parts: [
    part('ball', 'cream', [-0.1, 1.65, 0], [2.3, 1.7, 1.5]), ...pair((d) => [part('ball', 'walnut', [-0.35, 1.8, 0.66 * d], [1.9, 1, 0.34], [0, 0, 0.25]), part('ball', 'teak', [-0.75, 1.62, 0.72 * d], [1.3, 0.6, 0.28], [0, 0, 0.3]), part('cyl', 'orange', [0.1, 0.75, 0.35 * d], [0.16, 0.5, 0.16])]), part('cone', 'walnut', [-1.4, 1.9, 0], [0.8, 1.1, 0.9], [0, 0, 1.9]),
    part('taper', 'cream', [0.78, 2.4, 0], [0.62, 1.5, 0.62], [0, 0, -0.12]), part('ball', 'cream', [0.98, 3.32, 0], [0.95, 0.86, 0.82]), part('ball', 'yellow', [0.92, 3.6, 0], [0.75, 0.4, 0.64]), ...[0, 1, 2].map((k) => part('cone', 'walnut', [0.5 - k * 0.04, 3.45 - k * 0.2, 0], [0.18, 0.6, 0.18], [0, 0, 1.1 + k * 0.25])),
    part('cone', 'orange', [2.3, 3.3, 0], [0.34, 2, 0.5], [0, 0, -Math.PI / 2]), part('ball', 'tomato', [3.22, 3.22, 0], [0.24, 0.3, 0.2]), ...pair((d) => [part('cone', 'ruby', [0.98, 2.66, 0.2 * d], [0.3, 0.4, 0.26], [Math.PI / 2 * -d, 0, 0])]), part('ball', 'ruby', [1.06, 2.66, 0], 0.2),
    part('cyl', 'gold', [-0.95, 3.3, 0], [0.09, 3, 0.09], [0, 0, 0.16]), part('dome', 'purple', [-1.17, 4.4, 0], [2.7, 1.5, 2.7], [0, 0, 0.16]), ...Array.from({ length: 16 }, (_, k) => { const a = k * 0.3927; return part('ball', k % 2 ? 'gold' : 'emerald', [-1.17 + Math.cos(a) * 1.32, 4.4 + Math.cos(a) * 0.21, Math.sin(a) * 1.34], 0.3); }), part('ball', 'gold', [-1.3, 5.2, 0], 0.24), ...eyes(1.27, 3.5, 0.29, 0.24)] }),
  cat: () => ({ cart: cart(2.7, 1.4, 'teal', 'mustard'), parts: [
    ...legs('teak', 0.75, 0.36, 0.9, 0.34), part('ball', 'teak', [-0.15, 1.85, 0], [2.4, 1.2, 1.15]), ...[-0.7, -0.2, 0.3].map((x) => part('ring', 'walnut', [x, 1.85, 0], [1.13, 1.08, 1.1], [0, Math.PI / 2, 0])), part('ball', 'teak', [1.1, 2.85, 0], [1.35, 1.2, 1.5]),
    ...pair((d) => [part('cone', 'teak', [1, 3.55, 0.45 * d], [0.5, 0.75, 0.4], [0.15 * d, 0, 0]), part('cone', 'rust', [1.07, 3.52, 0.45 * d], [0.3, 0.55, 0.3], [0.15 * d, 0, 0]), part('ball', 'cream', [1.66, 2.62, 0.15 * d], [0.34, 0.3, 0.36]), part('cyl', 'cream', [1.72, 2.62, 0.6 * d], [0.04, 0.8, 0.04], [Math.PI / 2 - 0.12 * d, 0, 0])]),
    part('ball', 'rust', [1.82, 2.78, 0], 0.17), part('taper', 'teak', [-1.35, 2.7, 0], [0.26, 2, 0.26], [0, 0, 0.3]), part('ball', 'walnut', [-1.65, 3.7, 0], [0.36, 0.55, 0.36]), part('ring', 'mustard', [0.85, 2.25, 0], [0.85, 0.85, 1.1], [0, Math.PI / 2, 0]), ...eyes(1.62, 3.05, 0.33, 0.34)] }),
  snail: () => ({ cart: cart(3.3, 1.6, 'green', 'magenta'), parts: [
    part('ball', 'lime', [0, 0.95, 0], [3.3, 0.85, 1.2]), ...[0, 1, 2, 3].map((i) => part('ball', 'lime', [1.3 + i * 0.12, 1.2 + i * 0.32, 0], 0.95 - i * 0.05)), part('ball', 'lime', [1.72, 2.4, 0], [1.05, 0.95, 1]), ...pair((d) => [part('cyl', 'lime', [1.8, 3, 0.3 * d], [0.14, 0.9, 0.14], [0.25 * d, 0, -0.15])]),
    ...Array.from({ length: 26 }, (_, i) => { const a = i * 0.42 - 0.5, r = 1.28 * 0.93 ** i, z = 1.15 * 0.95 ** i; return part('ball', i % 3 ? (i % 3 === 1 ? 'cream' : 'orange') : 'walnut', [-0.35 - Math.cos(a) * r * 0.95, 2.05 - Math.sin(a) * r, 0], [z, z, z * 1.35]); }),
    part('cone', 'cream', [-0.35, 3.75, 0], [0.7, 0.9, 0.7]), part('ball', 'tomato', [2.18, 2.22, 0], [0.12, 0.12, 0.42]), ...eyes(1.86, 3.5, 0.41, 0.36)] }),
  flamingo: () => ({ cart: cart(2.3, 1.4, 'yellow', 'aqua'), parts: [
    ...pair((d) => [part('cyl', 'ink', [0, 1.4, 0.25 * d], [0.13, 1.7, 0.13]), part('ball', 'tomato', [0, 1.4, 0.25 * d], 0.26)]), part('ball', 'pink', [-0.2, 2.65, 0], [2.1, 1.3, 1.2]), part('ball', 'coral', [-1.05, 2.9, 0], [1.1, 0.6, 0.7], [0, 0, -0.5]),
    ...pair((d) => [part('ball', 'coral', [-0.3, 2.75, 0.56 * d], [1.4, 0.8, 0.25])]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => part('ball', i % 2 ? 'cream' : 'pink', [0.75 + Math.sin(i * 0.75) * 0.32, 2.85 + i * 0.22, 0], 0.46)), part('ball', 'pink', [1.25, 4.45, 0], [0.95, 0.75, 0.72]),
    part('cone', 'cream', [1.75, 4.3, 0], [0.4, 0.5, 0.36], [0, 0, -1.9]), part('cone', 'ink', [1.98, 4.1, 0], [0.3, 0.45, 0.3], [0, 0, -2.7]), part('box', 'aqua', [1.5, 4.62, 0], [0.16, 0.34, 0.95]), part('box', 'yellow', [1.2, 4.62, 0], [0.55, 0.1, 0.96]), ...eyes(1.55, 4.62, 0.24, 0.26)] }),
  elephant: () => ({ cart: cart(3.8, 2.1, 'gold', 'magenta'), parts: [
    ...legs('indigo', 1, 0.62, 1.1, 0.78), part('ball', 'purple', [-0.3, 2.6, 0], [3.4, 2.6, 2.3]), part('ball', 'purple', [1.4, 3.25, 0], [1.9, 1.9, 1.75]), ...pair((d) => [part('ball', 'indigo', [1.05, 3.3, 1.15 * d], [0.35, 1.8, 1.6], [0, -0.45 * d, 0]), part('ring', 'glow:#ffcf4d', [1.2, 3.28, 1.2 * d], [1.1, 1.2, 0.8], [0, Math.PI / 2 - 0.45 * d, 0]), part('ring', 'glow:#ff6ac1', [1.25, 3.28, 1.22 * d], [0.55, 0.6, 0.8], [0, Math.PI / 2 - 0.45 * d, 0]), part('cone', 'cream', [2.25, 2.5, 0.42 * d], [0.22, 0.8, 0.22], [0, 0, -2.2])]),
    ...[0, 1, 2, 3, 4, 5].map((i) => tagged('trunk', part('ball', i % 2 ? 'gold' : 'purple', [2.25 + Math.sin(i * 0.5) * 0.42, 3 - i * 0.29, 0], 0.72 - i * 0.06))), ...[-1.1, -0.4, 0.3].map((x, i) => part('ring', ['glow:#53f0ff', 'glow:#ffcf4d', 'glow:#53f0ff'][i], [x, 2.6, 0], [[2.2, 2.45, 2.35][i], [2.45, 2.72, 2.62][i], 0.7], [0, Math.PI / 2, 0])), part('cone', 'gold', [1.3, 4.5, 0], [0.9, 0.9, 0.9]), part('ball', 'glow:#ff6ac1', [1.3, 5, 0], 0.3), ...eyes(2.12, 3.6, 0.5, 0.3)] }),
};
// Where each head pivots, and how far it is lifted on a visible spring (0 for a plain neck).
const NECK = { lion: [0.95, 2.1, 0.42], peacock: [0.8, 2.0, 0], pelican: [0.75, 2.55, 0], cat: [0.85, 2.3, 0.36], flamingo: [0.7, 2.8, 0], snail: [1.6, 1.95, 0] };
// Mouths: where each opens, and its size [deep, tall, wide]. Birds have a hinged lower beak in place of a round mouth; the pelican's comes with a pouch.
const MAW = { lion: [[2.13, 2.42, 0], [0.26, 0.5, 0.56]], peacock: [[1.45, 3.29, 0], 'gold', 0.46], pelican: [[1.32, 3.18, 0], 'orange', 1.9, 0.62], cat: [[1.76, 2.38, 0], [0.24, 0.44, 0.5]], flamingo: [[1.62, 4.2, 0], 'cream', 0.52], snail: [[2.14, 2.2, 0], [0.24, 0.5, 0.58]], elephant: [[2.3, 2.42, 0], [0.4, 0.62, 0.74]] };
function makeMouth(kind) {
  const [at, look, long, pouch] = MAW[kind], maw = new THREE.Group(); maw.position.set(...at);
  if (typeof look === 'string') { maw.add(part('cone', look, [long / 2, -0.02, 0], [0.2, long, 0.2], [0, 0, -Math.PI / 2]), part('ball', 'coral', [long * 0.3, 0.06, 0], [long * 0.5, 0.06, 0.12])); if (!pouch) return { maw, set: (k) => { maw.rotation.z = -k * 0.85; } };
    const bag = part('ball', 'yellow', [long * 0.4, -pouch * 0.3, 0], [long * 0.76, pouch, 0.46]); maw.add(bag); return { maw, set: (k) => { maw.rotation.z = -k * 0.6; bag.scale.y = pouch * (1 + k * 0.7); bag.position.y = -pouch * (0.3 + k * 0.32); } }; }
  const hole = group(part('ball', 'ink', [0, 0, 0], look, [0, 0, 0], false), part('ball', 'coral', [look[0] * 0.3, -look[1] * 0.26, 0], [look[0] * 0.7, look[1] * 0.42, look[2] * 0.6], [0, 0, 0], false)); maw.add(hole);
  return { maw, set: (k) => { hole.visible = k > 0.03; hole.scale.set(1, 0.08 + k * 0.92, 0.75 + k * 0.25); hole.position.y = -k * look[1] * 0.12; } };
}
export function makeAnimal(kind) {
  const d = BODIES[kind](), n = NECK[kind], mouthPart = makeMouth(kind), trunk = new THREE.Group(), curl = d.parts.filter((m) => m.userData.tag === 'trunk');
  d.parts.push(mouthPart.maw);
  const head = new THREE.Group(), body = new THREE.Group();
  if (n) {
    head.position.set(n[0], n[1] + n[2], 0);
    for (const m of d.parts) if (m.position.x > n[0] - 0.62 && m.position.y > n[1]) { m.position.x -= n[0]; m.position.y -= n[1]; head.add(m); }
    if (n[2]) for (let i = 0; i < 6; i++) body.add(part('ring', 'ink', [n[0], n[1] + 0.02 + i * 0.13, 0], [0.5, 0.5, 0.45], [Math.PI / 2 + 0.16, 0, 0]));
    body.add(head);
  }
  body.add(...d.parts.filter((m) => m.parent !== head));
  if (curl.length) { trunk.position.set(2.1, 3.05, 0); curl.forEach((m) => { m.position.sub(trunk.position); trunk.add(m); }); body.add(trunk); }
  const rest = curl.map((m) => m.position.clone());
  /** 0 shut, 1 wide open. The elephant also curls its trunk up out of the way. */
  const setMouth = (k) => { mouthPart.set(k); curl.forEach((m, i) => { const r = rest[i], a = k * (1.1 + i * 0.22); m.position.set(r.x * Math.cos(a) - r.y * Math.sin(a), r.x * Math.sin(a) + r.y * Math.cos(a), 0); }); }; setMouth(0);
  // Pull cord and handle, trailing in front.
  const x0 = d.cart.children[0].scale.x / 2, cord = Array.from({ length: 9 }, (_, i) => part('ball', 'cream', [x0 + 0.1 + i * 0.2, 0.42 - Math.min(i, 3) * 0.1, Math.sin(i * 0.8) * 0.28], [0.26, 0.09, 0.09], [0, -Math.cos(i * 0.8) * 0.8, 0]));
  const g = group(d.cart, body, cord, part('cyl', 'pine', [x0 + 1.85, 0.14, 0], [0.16, 1, 0.16], [Math.PI / 2, 0, 0]));
  g.userData = { body, head, wheels: d.cart.userData.wheels, maw: mouthPart.maw, setMouth }; return g;
}

// ---- food, carved and painted ----
/** A carved body: a tube along a curve whose thickness changes on the way. rad(t) is the radius, lobes gives soft edges, flat squashes it into a leaf. */
function carve(mat, pts, rad, { sides = 20, steps = 40, lobes = 0, ridge = 0.05, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), geo = new THREE.TubeGeometry(curve, steps, 1, sides), pos = geo.attributes.position, { normals: N, binormals: B } = geo, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) { curve.getPointAt(i / steps, c); for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, r = rad(i / steps) * (1 + ridge * Math.cos(lobes * a) * (lobes ? 1 : 0)); v.copy(c).addScaledVector(N[i], -Math.cos(a) * r * flat).addScaledVector(B[i], Math.sin(a) * r); pos.setXYZ(i * (sides + 1) + k, v.x, v.y, v.z); } }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m;
}
/** Skin painted on a canvas: x runs along the body, y around it. */
const SKINS = {}; const skin = (name, w, h, draw, rough = 0.42) => (SKINS[name] ??= (() => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: rough });
})());
const wash = (g, w, h, stops, down) => { const m = down ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0); stops.forEach(([k, c]) => m.addColorStop(k, c)); g.fillStyle = m; g.fillRect(0, 0, w, h); };
const dots = (g, w, h, n, col, r) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse((i * 97.3) % w, (i * 61.7) % h, r * (0.5 + (i % 5) * 0.25), r * (0.4 + (i % 3) * 0.2), i, 0, 7); g.fill(); } };
const swell = (t, a = 1, b = 1) => Math.sin(Math.PI * t ** a) ** b;
const leafy = (g, w, h) => { wash(g, w, h, [[0, '#d9e59a'], [0.35, '#8fc03a'], [1, '#3c8f3a']]); g.strokeStyle = 'rgba(40,90,30,.35)'; g.lineWidth = 1.5; for (let y = 3; y < h; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } };
const SEED = new THREE.SphereGeometry(0.5, 9, 7), bead = (mat, p, s, r = [0, 0, 0]) => { const m = new THREE.Mesh(SEED, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); return m; };
/** A slab cut to a shape, with softened edges. */
const cut = (mat, shape, depth, z = 0) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 28 }), mat); m.position.z = z - depth / 2; m.castShadow = true; return m; };
const FOOD = {
  // Kernels in staggered rows, husk peeled back like a collar.
  corn: () => { const cob = (t) => 0.31 * Math.min(1, (1 - t) * 2.6 + 0.24) ** 0.6, gold = [toyMat('#ffd23a'), toyMat('#f9b81e'), toyMat('#ffe173')];
    return [carve(toyMat('#f2b01c'), [[0, -0.62, 0], [0, 0, 0], [0, 0.86, 0]], (t) => cob(t) * 0.9), bead(gold[2], [0, 0.86, 0], [0.2, 0.2, 0.2]),
      ...Array.from({ length: 12 }, (_, r) => Array.from({ length: 12 }, (_, k) => { const t = 0.14 + r * 0.072, a = ((k + (r % 2) / 2) / 12) * Math.PI * 2, q = cob(t); return bead(gold[(k * 5 + r * 3) % 7 > 4 ? 1 : (k + r) % 5 ? 0 : 2], [Math.cos(a) * q, -0.62 + t * 1.48, Math.sin(a) * q], [q * 0.56, 0.135, q * 0.56]); })).flat(),
      ...[[0.95, 1], [2.5, 0.9], [4.0, 1.05], [5.4, 0.86]].map(([a, k]) => { const m = carve(skin('husk', 128, 64, leafy, 0.6), [[0.05, -0.86, 0], [0.33, -0.5, 0], [0.42 * k, -0.05, 0], [0.78 * k, 0.36 * k, 0]], (t) => 0.3 * swell(t, 0.62, 0.75) + 0.008, { flat: 0.16 }); m.rotation.y = a; return m; }), part('cyl', '#b7c86a', [0, -0.92, 0], [0.2, 0.22, 0.2])]; },
  // One proper banana: long neck, soft edges, a little green left at the stem, freckles where it is ripe.
  banana: () => { const peel = skin('banana', 512, 128, (g, w, h) => { wash(g, w, h, [[0, '#8b9a35'], [0.1, '#c9c63a'], [0.22, '#fbd42a'], [0.8, '#ffcf1f'], [0.95, '#e8b21c'], [1, '#6b4a1e']]);
      for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(176,120,10,.30)'; g.fillRect(w * 0.12, (k * h) / 5 - 1.5, w * 0.82, 3); g.fillStyle = 'rgba(255,240,150,.35)'; g.fillRect(w * 0.2, ((k + 0.5) * h) / 5 - 4, w * 0.62, 8); } g.save(); g.beginPath(); g.rect(w * 0.3, 0, w * 0.6, h); g.clip(); dots(g, w, h, 46, 'rgba(112,66,18,.55)', 2.6); g.restore(); });
    return [carve(peel, [[-0.74, 0.92, 0], [-0.76, 0.66, 0], [-0.68, 0.24, 0], [-0.4, -0.2, 0], [0.06, -0.44, 0], [0.5, -0.38, 0], [0.86, -0.1, 0]], (t) => (t < 0.15 ? 0.075 + t * 0.25 : 0.1125 + 0.18 * swell((t - 0.15) / 0.85, 0.8, 0.62) - Math.max(0, t - 0.86) * 0.42), { lobes: 5, ridge: 0.06, steps: 64, sides: 30 }),
      carve(toyMat('#5d3d1c'), [[-0.735, 0.99, 0], [-0.74, 0.95, 0], [-0.745, 0.88, 0]], () => 0.088, { steps: 4, lobes: 5 }), part('ball', '#5d3d1c', [-0.735, 0.99, 0], [0.17, 0.06, 0.17]), part('ball', '#3f2811', [0.875, -0.085, 0], [0.13, 0.11, 0.13])]; },
  // A garden carrot: knobbly shoulders, growth rings, a wisp of root and feathery greens.
  carrot: () => { const root = skin('carrot', 512, 64, (g, w, h) => { wash(g, w, h, [[0, '#d8640f'], [0.12, '#f5842a'], [0.7, '#fb9134'], [1, '#e8741c']]); for (let i = 0; i < 30; i++) { g.fillStyle = i % 3 ? 'rgba(150,56,6,.42)' : 'rgba(255,205,140,.5)'; g.fillRect(20 + ((i * 83) % (w - 60)), (i * 29) % h, 3, 12 + (i % 4) * 7); } });
    return [carve(root, [[0, 0.5, 0], [0.02, 0.1, 0], [-0.03, -0.45, 0], [0.05, -1.02, 0]], (t) => Math.max(0.012, 0.37 * Math.min(1, t * 9 + 0.35) ** 0.5 * (1 - t) ** 0.72 * (1 + Math.sin(t * 46) * 0.018))),
      ...[[0, 0.06], [1.3, 0.34], [2.6, 0.3], [3.9, 0.36], [5.2, 0.28]].flatMap(([a, out], j) => { const X = Math.cos(a) * out, Z = Math.sin(a) * out, at = (t) => [X * t * t * 1.5, 0.46 + t * (0.72 - out * 0.5), Z * t * t * 1.5], c = j % 2 ? 'green' : 'lime';
        return [carve(toyMat('#5fae3c'), [at(0), at(0.5), at(1)], (t) => 0.045 - t * 0.02, { steps: 10, sides: 8 }), ...[0.36, 0.52, 0.68, 0.84, 1].flatMap((t, n) => [-1, 1].map((d) => { const [x, y, z] = at(t); return bead(toyMat(c), [x + d * 0.1 * (1.25 - t * 0.6), y + 0.05, z + (n % 2 ? 0.05 : -0.05)], [0.24 - n * 0.02, 0.11, 0.12], [0, 0, d * 0.7]); }))]; })]; },
  // A picnic slice, point up.
  melon: () => { const sector = (r0, r1) => { const q = new THREE.Shape(), a = -Math.PI / 2 - 0.72, b = -Math.PI / 2 + 0.72; if (r0) { q.absarc(0, 0, r1, a, b, false); q.absarc(0, 0, r0, b, a, true); } else { q.moveTo(0, 0); q.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); q.absarc(0, 0, r1, a, b, false); } q.closePath(); return q; };
    const kids = [cut(toyMat('#f04a3e'), sector(0, 1.3), 0.34), cut(toyMat('#ff8a78'), sector(1.24, 1.36), 0.33), cut(toyMat('#f3f6d8'), sector(1.37, 1.44), 0.34), cut(toyMat('#2f8a3f'), sector(1.46, 1.57), 0.36), ...[-0.56, -0.28, 0, 0.28, 0.56].map((a) => part('box', '#175c2c', [Math.sin(a) * 1.53, -Math.cos(a) * 1.53, 0], [0.13, 0.17, 0.43], [0, 0, a])),
      ...[[0, 0.52], [-0.3, 0.8], [0.27, 0.78], [-0.02, 1.04], [-0.42, 1.12], [0.4, 1.1]].flatMap(([a, r]) => pair((d) => [bead(toyMat('#1c1210'), [Math.sin(a) * r, -Math.cos(a) * r, 0.2 * d], [0.085, 0.16, 0.05], [0, 0, a])]))]; return [group(...kids).translateY(0.82)]; },
  // A blushing mango with its leaf still on.
  mango: () => { const blush = skin('mango', 128, 256, (g, w, h) => { wash(g, w, h, [[0, '#c23a3a'], [0.28, '#ee5a34'], [0.55, '#fb9a2c'], [0.82, '#f7c337'], [1, '#a9c04a']], true); const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(120,180,60,.55)'); m.addColorStop(0.35, 'rgba(120,180,60,0)'); m.addColorStop(0.7, 'rgba(120,180,60,0)'); m.addColorStop(1, 'rgba(120,180,60,.55)'); g.fillStyle = m; g.fillRect(0, 0, w, h); dots(g, w, h, 90, 'rgba(255,236,170,.55)', 1.2); });
    const geo = new THREE.SphereGeometry(0.62, 40, 30), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y / 0.62; p.setXYZ(i, p.getX(i) * (1 + k * 0.12) + 0.2 * k * k - 0.1 + (k < 0 ? k * 0.1 : 0), y * 1.16, p.getZ(i) * (0.86 + k * 0.06)); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, blush); m.castShadow = true; m.rotation.z = 0.3;
    return [m, carve(toyMat('#6b4522'), [[-0.12, 0.66, 0], [-0.13, 0.8, 0], [-0.06, 0.93, 0]], (t) => 0.05 - t * 0.012, { steps: 8, sides: 8 }), (() => { const l = carve(skin('mangoleaf', 128, 64, (g, w, h) => { wash(g, w, h, [[0, '#2f7d36'], [1, '#69b545']]); g.fillStyle = '#c7e08a'; g.fillRect(0, h / 4 - 1.5, w, 3); g.fillRect(0, (h * 3) / 4 - 1.5, w, 3); }), [[0, 0, 0], [0.25, 0.16, 0], [0.55, 0.13, 0], [0.86, -0.06, 0]], (t) => 0.17 * swell(t, 0.8, 0.8) + 0.004, { flat: 0.14 }); l.position.set(-0.1, 0.84, 0); l.rotation.x = 0.9; return l; })()]; },
};
export const makeFood = (kind) => { const m = bake(group(FOOD[kind]())); m.children.forEach((k) => (k.castShadow = true)); return m; };

const BALL = new THREE.SphereGeometry(0.5, 14, 10), STEAM = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6, depthWrite: false });
/** The computer player: a conga with a face, a straw hat and very good timing. */
export function makeBongo(color = 'tomato') {
  const g = group(part('drum', color, [0, 1.3, 0], [2, 2.6, 2]), part('cyl', '#fbf1dc', [0, 2.64, 0], [2.4, 0.14, 2.4]), part('ring', 'yellow', [0, 2.52, 0], [2.5, 2.5, 1.4], [Math.PI / 2, 0, 0]), part('ring', 'yellow', [0, 0.5, 0], [1.9, 1.9, 1.2], [Math.PI / 2, 0, 0]));
  const hat = group(part('cyl', 'pine', [0, 0.06, 0], [2.7, 0.12, 2.7]), part('cyl', 'pine', [0, 0.35, 0], [1.4, 0.6, 1.4]), part('cyl', 'blue', [0, 0.2, 0], [1.45, 0.2, 1.45])); hat.position.y = 2.8;
  // The face, in pieces so it can change its mind. Lines are drawn as tubes that hug the drum: [y, z] points, thickness, distance off the skin.
  const line = (pts, r, off = 0) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([y, z]) => new THREE.Vector3(Math.sqrt((0.84 + y * 0.154) ** 2 - z * z) + off, y, z))), 28, r, 10), toyMat('#1c1210')); const cap = new THREE.SphereGeometry(r, 12, 8); m.geometry.computeBoundingBox(); for (const end of [0, 1]) { const p = new THREE.Mesh(cap, m.material); m.geometry.parameters.path.getPoint(end, p.position); m.add(p); } return m; };
  const looks = eyes(1.02, 1.85, 0.36, 0.46), pupils = [looks[1], looks[3]];
  const lids = [-1, 1].map((d) => { const l = group(part('dome', color, [0, 0, 0], 0.52), part('ring', '#1c1210', [0, 0, 0], [0.49, 0.49, 0.42], [Math.PI / 2, 0, 0])); l.position.set(1.02, 1.85, 0.36 * d); return l; });
  const grin = part('arc', '#1c1210', [1.0, 1.25, 0], [0.62, 0.5, 0.7], [Math.PI, Math.PI / 2, 0]), tache = group(...[-1, 1].map((d) => part('ball', '#1c1210', [0, 0, 0.2 * d], [0.14, 0.16, 0.46], [0.3 * d, 0, 0]))); tache.position.set(1.12, 1.47, 0);
  const smirk = group(line([[1.13, 0.22], [1.08, 0.04], [1.09, -0.18], [1.18, -0.36], [1.31, -0.46]], 0.045, 0.02), line([[1.21, -0.56], [1.31, -0.55], [1.4, -0.49]], 0.032, 0.02));
  const brows = [line([[2.17, -0.6], [2.34, -0.4], [2.27, -0.14]], 0.06, 0.12), line([[2.17, 0.58], [2.17, 0.36], [2.11, 0.13]], 0.06, 0.12)];
  // Losing: brows down in the middle, a hard frown, and steam from under the hat.
  const frown = group(line([[1.1, -0.42], [1.2, -0.3], [1.27, -0.08], [1.27, 0.1], [1.19, 0.31], [1.07, 0.42]], 0.05, 0.02), line([[0.98, -0.16], [1.01, 0], [0.98, 0.16]], 0.03, 0.02)), scowl = [line([[2.4, -0.68], [2.3, -0.4], [2.07, -0.1]], 0.075, 0.13), line([[2.07, 0.1], [2.3, 0.4], [2.4, 0.68]], 0.075, 0.13)];
  const steam = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(BALL, STEAM); m.visible = false; return m; });
  g.add(hat, ...looks, ...lids, ...brows, ...scowl, frown, grin, tache, smirk, ...steam);
  // A pair of bongós on a stand, and two jointed arms to play them.
  const drums = [-1, 1].map((d) => { const m = group(part('drum', d < 0 ? 'blue' : 'orange', [0, 0, 0], [0.66, 0.62, 0.66]), part('cyl', 'cream', [0, 0.33, 0], [0.78, 0.06, 0.78]), part('ring', 'yellow', [0, 0.27, 0], [0.8, 0.8, 0.7], [Math.PI / 2, 0, 0])); m.position.z = 0.4 * d; return m; });
  const kit = group(...drums, part('cyl', 'walnut', [0, -0.45, 0], [0.16, 0.6, 0.16]), part('cyl', 'walnut', [0, -0.75, 0], [1, 0.1, 1])); kit.position.set(1.95, 0.8, 0); g.add(kit);
  const arms = [-1, 1].map((d) => {
    const hand = group(part('ball', 'pine', [0, 0, 0], [0.5, 0.24, 0.42]), ...[-1, 0, 1].map((f) => part('ball', 'pine', [0.27, 0, f * 0.13], [0.34, 0.16, 0.14])), part('ball', 'pine', [0.05, 0.03, -0.24 * d], [0.28, 0.16, 0.16], [0, 0.6 * d, 0]), part('cyl', '#fbf1dc', [-0.25, 0.03, 0], [0.34, 0.16, 0.34], [0, 0, Math.PI / 2]));
    const a = { hand, d, shoulder: new THREE.Vector3(0.25, 1.75, 1.02 * d), beads: [0, 1, 2, 3, 4, 5].map((k) => part('ball', color, [0, 0, 0], 0.36 - k * 0.018)), extra: [0, 1, 2, 3, 4].map(() => part('ball', color, [0, 0, 0], 0.32)) }; a.hand.rotation.order = 'YXZ'; a.fold = new THREE.CatmullRomCurve3([[0.25, 1.62, 1.04], [0.62, 1.02, 1.2], [1.1, 0.7, 0.72], [d > 0 ? 1.27 : 1.1, d > 0 ? 0.72 : 0.78, 0], [d > 0 ? 1.18 : 1, d > 0 ? 0.8 : 0.76, -0.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z * d))); g.add(hand, ...a.beads, ...a.extra); return a;
  });
  const mix = (a, b, k) => a + (b - a) * k, spot = new THREE.Vector3();
  /**
   * A bad loser. fury.k 0..1 puts both hands to his head, fury.cross 0..1 turns shock into a scowl. fury.act 'hat' or 'drum' makes him snatch that thing,
   * hold it up and hurl it down; fury.t is the time since he started, and fury.gone is set to the thing itself at the moment he lets go.
   */
  const fury = (g.userData.fury = { k: 0, cross: 0, act: null, t: 0, gone: null, nice: false, bow: 0, clap: 1 }), reach = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], bent = new THREE.CatmullRomCurve3(reach);
  const POSES = { head: [0.12, 3.12, 0.92], bald: [0.3, 2.86, 0.62], drum: [1.95, 0.95, 0.42], up: [0.5, 4.15, 0.8], down: [1.75, 1.5, 0.7] }, STEPS = { hat: [[0, 'head'], [0.12, 'head'], [0.42, 'up'], [0.8, 'up'], [0.94, 'down'], [1.3, 'down'], [1.75, 'bald']], drum: [[0, 'head'], [0.45, 'drum'], [0.55, 'drum'], [0.95, 'up'], [1.35, 'up'], [1.49, 'down'], [1.9, 'down'], [2.4, 'head']] };
  const drape = (m, k) => { const { d } = m;
      // The arm keeps its length: whatever the hand does not use goes into the elbow.
      reach[0].copy(m.shoulder); reach[2].copy(m.hand.position); const gap = reach[0].distanceTo(reach[2]), bow = Math.sqrt(Math.max(0.03, 1.28 ** 2 - (gap / 2) ** 2)); reach[1].addVectors(reach[0], reach[2]).multiplyScalar(0.5); reach[1].z += bow * 0.94 * d; reach[1].y -= bow * 0.22; bent.updateArcLengths();
      const all = [...m.beads, ...m.extra]; all.forEach((bd, n) => { bent.getPointAt(n / all.length * 0.96, spot); if (n < 6) bd.position.lerp(spot, k); else { bd.position.copy(spot); bd.visible = k > 0.25; bd.scale.setScalar(0.31 * k); } });
  };
  const rant = (time) => {
    const { k, cross, act, t } = fury, rest = hat.parent === g ? 'head' : 'bald', steps = act ? STEPS[act] : [[0, rest], [1, rest]]; let i = 0; while (i < steps.length - 2 && t > steps[i + 1][0]) i++;
    const [t0, a] = steps[i], [t1, b] = steps[i + 1], u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))), e = u * u * (3 - 2 * u), shake = a === 'up' && b === 'up' ? Math.sin(time * 46) * 0.05 : 0, rock = act ? 0 : Math.sin(time * 13) * 0.035 * Math.max(0, Math.sin(time * 1.7)), loose = act && t > (act === 'hat' ? 0.88 : 1.43);
    const at = (c) => mix(POSES[a][c], POSES[b][c], e), x = at(0) + shake, y = at(1) + rock, z = at(2) * (act === 'drum' && t > 0.45 && t < 1.45 ? 0.62 : 1), top = Math.max(0, Math.min(1, (y - 1.4) / 1.5));
    arms.forEach((m) => {
      const { d } = m; spot.set(x, y, z * d); m.hand.position.lerp(spot, k); m.hand.rotation.set(mix(m.hand.rotation.x, 0, k), mix(m.hand.rotation.y, d * mix(0.5, 1.35, top), k), mix(m.hand.rotation.z, mix(0, rest === 'bald' && !act ? -0.35 : 0.5, top), k));
      drape(m, k);
    });
    if (act === 'hat' && hat.parent === g) { hat.position.set(mix(0, x - 0.12, k), 2.8 + Math.max(0, y - 3.12), 0); hat.rotation.set(0, 0, a === 'up' && b === 'down' ? -e * 1.4 : shake * 2); if (loose) fury.gone = hat; }
    if (act === 'drum' && drums[0].parent && (drums[0].parent === kit || drums[0].parent === g) && t > 0.5) { if (drums[0].parent === kit) g.attach(drums[0]); drums[0].position.set(x, y, 0); drums[0].rotation.set(0, 0, a === 'up' && b === 'down' ? -e * 1.6 : shake * 3); if (loose) fury.gone = drums[0]; }
    const angry = cross * k; frown.visible = k > 0.4; scowl.forEach((m) => { m.visible = k > 0.4; m.position.y = mix(0.2, -0.03, cross) + rock; }); if (k > 0.4) { grin.visible = smirk.visible = false; brows.forEach((m) => (m.visible = false)); }
    lids.forEach((l, n) => { l.visible = angry > 0.05; l.rotation.z = mix(1.2, 0.16, angry); l.rotation.x = angry * (n ? -0.34 : 0.34); });
    const look = Math.max(0, Math.min(1, Math.sin(time * 0.8) * 4 - 1.5)) * cross; pupils.forEach((m, n) => { const d = n ? 1 : -1; m.position.set(1.02 + 0.125, 1.85 - angry * 0.08 - look * 0.05, 0.36 * d + mix(0.02 * d, -0.03 * d + look * 0.07, cross)); }); // glares at you, then down at what is left
    tache.rotation.set(0, 0, 0); tache.position.y = 1.47 + angry * (0.03 + Math.sin(time * 21) * 0.012 * Math.max(0, Math.sin(time * 1.7)));
    steam.forEach((m, n) => { const u2 = (time * 1.15 + (n >> 1) * 0.25) % 1, d = n % 2 ? 1 : -1, puff = angry * Math.max(0, Math.sin(time * 1.7 - 0.4)); m.visible = puff > 0.05; m.position.set(0.1, 2.62 + u2 * 0.75, d * (1.3 + u2 * 1.15)); m.scale.setScalar(puff * Math.sin(Math.PI * u2 ** 0.7) * 0.42 + 0.001); });
  };
  /** A good loser: he tips his hat with a bow, claps for you, and then keeps time to himself. */
  const span = (t, a, b, c, d) => { const s = (p, q) => { const x = Math.max(0, Math.min(1, (t - p) / (q - p))); return x * x * (3 - 2 * x); }; return s(a, b) * (1 - s(c, d)); };
  const bravo = (time) => {
    const t = fury.t, grab = span(t, 0.1, 0.55, 2.35, 2.8), tip = span(t, 0.6, 1.0, 1.75, 2.25), clap = span(t, 3, 3.4, 6.2, 6.7), beat = Math.abs(Math.sin((t - 3.4) * 9)); fury.bow = tip * 0.17; fury.clap = clap > 0.95 ? beat : 1;
    arms.forEach((m) => {
      const { d } = m, k = Math.max(clap, d > 0 ? grab : 0); if (k < 0.01) return; if (d > 0 && grab > 0.01) { spot.set(0.42 + tip * 0.75, 2.98 + tip * 0.8, 1.22 - tip * 0.1); m.hand.position.lerp(spot, grab); m.hand.rotation.set(0, mix(0, 1.2, grab), mix(0, 0.35, grab)); }
      if (clap > 0.01) { spot.set(1.95, 1.46 + beat * 0.08, d * (0.17 + beat * 0.42)); m.hand.position.lerp(spot, clap); m.hand.rotation.set(d * mix(0, -1.35, clap), 0, mix(0, 0.55, clap)); } drape(m, k);
    });
    if (hat.parent === g) { hat.position.set(tip * 0.75, 2.8 + tip * 0.8, tip * -0.1); hat.rotation.set(tip * 0.25, 0, tip * -0.42); }
    const wide = span(t, 0.5, 0.9, 6.6, 7.2); brows.forEach((m, i) => { m.visible = wide > 0.3; m.position.y = wide * 0.1 - 0.02; }); pupils.forEach((m, i) => { const d = i ? 1 : -1; m.position.set(1.158, 1.85, 0.36 * d + mix(0.0736 * d, 0.01 * d, Math.min(1, t * 3))); }); // looks you in the eye
  };
  /** Lift 0 rests a hand on its drum, 1 raises it. The beaded arm follows, bowed out at the elbow. Smug 0..1 folds the arms and changes the face. */
  g.userData.play = (lifts, smug = 0, time = 0) => {
    arms.forEach((a, i) => {
      const up = lifts[i] * (1 - smug), d = a.d; a.hand.position.set(1.82 - up * 0.12, 1.25 + up * 0.62, 0.42 * d); a.hand.rotation.set(smug * 1.45, smug * (d > 0 ? 1.85 : -1.75), up * 0.55);
      a.beads.forEach((b, k) => { const t = k / 6, bow = Math.sin(t * Math.PI); b.position.lerpVectors(a.shoulder, a.hand.position, t); b.position.z += bow * 0.42 * d; b.position.y -= bow * 0.22; if (smug) b.position.lerp(a.fold.getPointAt(k / 5.6, spot), smug); });
      a.extra.forEach((b, k) => { b.visible = smug > 0.3; b.scale.setScalar(0.33 * smug + 0.001); a.fold.getPointAt((k + 0.5) / 5.6, b.position); }); // folded arms are a longer reach, so they get more beads
      if (smug) a.hand.position.lerp(a.fold.getPointAt(1, spot), smug);
    });
    kit.position.set(mix(1.95, 0.9, smug), 0.8, mix(0, 2.35, smug)); // drums pushed aside: his work here is done
    if (hat.parent === g) hat.rotation.set(smug * 0.1, 0, smug * -0.07); frown.visible = false; scowl.forEach((m) => (m.visible = false));
    // Half-closed eyes on you, with a slow glance at the wreckage now and then. One brow stays up and gives a little hitch.
    const on = smug > 0.4, glance = smug * Math.max(0, Math.min(1, Math.sin(time * 0.9) * 4 - 2.6)), hitch = Math.max(0, Math.sin(time * 0.9 + 2.4) * 5 - 4);
    lids.forEach((l) => { l.visible = smug > 0.02; l.rotation.z = mix(1.2, -0.06, smug); });
    pupils.forEach((m, i) => { const d = i ? 1 : -1; m.position.set(1.02 + mix(0.138, 0.112, smug), 1.85 - smug * 0.03, 0.36 * d + mix(0.0736 * d, -0.01 - glance * 0.07, smug)); });
    brows.forEach((m, i) => { m.visible = on; m.position.y = (i ? 0 : hitch * 0.05) - (1 - smug) * 0.15; }); smirk.visible = on; grin.visible = !on; tache.rotation.x = smug * 0.07; tache.position.set(1.12, 1.47 + smug * 0.06, smug * 0.05);
    if (fury.nice) bravo(time); else if (fury.k > 0.01) rant(time);
  };
  g.userData.play([0, 0]); return g;
}

// ---- the band ----
// Six wooden creatures, one per instrument. They face +x and sit on pull-along carts that roll round to stay behind the tower.
// arms: [rest pitch, inward yaw, swing] for each hand; hold: what each hand carries.
const tuft = (c, x, y, z, s, r) => part('cone', c, [x, y, z], [0.3 * s, 0.8 * s, 0.3 * s], r, false);
const stick = (c = 'pine') => [part('cyl', c, [0.3, 0.1, 0], [0.1, 0.9, 0.1], [0, 0, -1.15])];
const CAST = {
  // A shaggy horned beast, sitting on a cajón.
  cajon: { ...beast, at: [0, 2.75, 0], eye: [0.62, 0.72, 0.27, 0.42], maw: [[0.68, 0.18, 0], [0.4, 0.62, 0.95]], reaches: true, arms: [[0, 0, 0.55], [0, 0, 0.55]], hold: () => [[], []], // hands on the tapa, the front face
    gear: () => play.cajon(part) },
  // A grinning crocodile with a quijada, the jawbone rattle.
  quijada: { ...croc, at: [-0.1, 2.35, 0], eye: [0.35, 0.72, 0.27, 0.36], maw: [[1.28, 0.02, 0], [0.7, 0.36, 0.6]], arms: [[-0.1, 0.42, 0.1], [0.02, 0.5, 0.85]], hold: () => [play.jawbone(), []],
    gear: () => [] },
  // A bullfrog with a cajita, the little box with a clapping lid.
  cajita: { ...frog, at: [0, 1.95, 0], eye: [0.42, 0.82, 0.44, 0.46], maw: [[0.72, 0.22, 0], [0.34, 0.5, 1.25]], arms: [[-0.34, 0.3, 0.3], [-0.2, 0.42, 0.8]], hold: () => [[], stick()], lid: true,
    gear: () => play.cajita(part) },
  // A dairy cow. Of course she plays the cowbell.
  bell: { ...cow, at: [0, 2.35, 0], eye: [0.55, 0.7, 0.27, 0.36], maw: [[0.98, 0.02, 0], [0.3, 0.34, 0.6]], arms: [[0.02, 0.4, 0.12], [0.02, 0.55, 0.85]], hold: () => [play.cowbell(), stick('walnut')],
    gear: () => [] },
  // A long-necked llama in pompoms, on two congas.
  conga: { ...llama, at: [-0.1, 3, 0], eye: [0.36, 0.6, 0.3, 0.3], maw: [[0.86, 0.1, 0], [0.3, 0.36, 0.5]], arms: [[-0.06, -0.12, 0.7], [-0.06, -0.12, 0.7]], hold: () => [[], []], shoulder: 1.95,
    gear: () => [play.conga('teal', 'yellow', 1.25, 0.62), play.conga('tomato', 'aqua', 1.25, -0.62)] },
  // Nobody knows what this one is. Three eyes, perfect time.
  clave: { ...oddity, at: [0, 1.75, 0], eye: [0.62, 0.78, 0.4, 0.4], third: true, maw: [[0.74, 0.2, 0], [0.34, 0.52, 0.85]], arms: [[0.05, 0.62, 0.12], [0.1, 0.5, 0.85]], hold: () => [play.claveStick([0.25, 0.1, 0.1], [Math.PI / 2, 0, 0.4]), play.claveStick([0.3, 0.05, 0], [0, 0, 1.4])],
    gear: () => [] },
};
// The Lagos line-up: the same creatures, handed Afrobeat instruments.
Object.assign(CAST, {
  kit: { ...CAST.cajon, reaches: false, thump: play.kickHead, gear: play.drumkit, arms: [[-0.18, 0.02, 0.75], [-0.07, 0.02, 0.6]], hold: () => [play.drumstick(), play.drumstick()] },
  bass: { ...CAST.quijada, smokes: true, pose: ['fist', 'hook'], arms: [[-0.12, -0.12, 0.05], [-0.62, 0.42, 0.42]], hold: () => [[], []],
    body: () => [...CAST.quijada.body(), play.electricBass(), ...play.strap()] },
  organ: { ...CAST.cajita, lid: false, arms: [[-0.3, 0.1, 0.34], [-0.3, 0.1, 0.34]], hold: () => [[], []], gear: play.comboOrgan },
  guitar: { ...CAST.bell, pose: ['fist', 'hook'], arms: [[-0.12, -0.12, 0.05], [-0.62, 0.42, 0.42]], hold: () => [[], []],
    body: () => [...CAST.bell.body(), play.electricGuitar(), ...play.strap()] },
  sax: { ...CAST.clave, lean: 0.16, maw: [[0.74, 0.12, 0], [0.24, 0.3, 0.36]], arms: [[0.14, 0.64, 0.1], [-0.2, 0.64, 0.14]], hold: () => [[], []], pose: ['hook', 'hook'], body: () => [...CAST.clave.body(), ...play.saxophone()] },
  // Frenchmen Street: an upright taller than the crocodile playing it, and a washboard worn as a waistcoat.
  upright: { ...CAST.quijada, plays: 'bass', pose: ['fist', 'hook'], smokes: true, arms: [[0.98, -0.12, 0.05], [-0.4, 0.62, 0.42]], hold: () => [[], []],
    body: () => [...CAST.quijada.body(), play.uprightBass()] },
  board: { ...CAST.cajita, lid: false, worn: true, pose: ['hook', 'hook'], arms: [[-0.2, 0.44, 0.34], [-0.2, 0.44, 0.34]], hold: () => [[], []],
    gear: () => [part('cyl', 'walnut', [0, 0.3, 0], [1.1, 0.6, 1.1]), part('cyl', 'ruby', [0, 0.56, 0], [1.25, 0.12, 1.25])], body: () => [...CAST.cajita.body(), ...play.washboard()],
    head: () => [...CAST.cajita.head(), group(part('cyl', 'pine', [0, 0, 0], [1.3, 0.07, 1.3]), part('cyl', 'pine', [0, 0.2, 0], [0.86, 0.36, 0.86]), part('cyl', 'ruby', [0, 0.12, 0], [0.89, 0.16, 0.89])).translateX(-0.22).translateY(0.98).rotateZ(0.16)] },
  // The front line. Horns hang from the mouth, so they rise with the head; grip says where each hand holds on, measured from the mouthpiece.
  trumpet: { ...CAST.bell, hold: () => [[], []], horn: { at: [1.02, 0.02, 0], tilt: -0.12, grip: [[0.62, -0.24, -0.06], [0.76, 0.2, 0.05]],
    tube: play.trumpet } },
  trombone: { ...CAST.conga, hold: () => [[], []], gear: () => [], horn: { at: [0.9, 0.08, 0], tilt: -0.3, grip: [[0.5, -0.06, -0.2], [1.02, -0.02, 0.1]],
    tube: play.trombone, slide: play.tromboneSlide } },
  clarinet: { ...CAST.clave, worn: true, hold: () => [[], []], gear: () => [part('cyl', 'walnut', [0, 0.3, 0], [1.1, 0.6, 1.1]), part('cyl', 'teal', [0, 0.56, 0], [1.3, 0.12, 1.3])], horn: { at: [0.76, 0.1, 0], tilt: -0.72, grip: [[0.72, 0.06, 0.02], [1.2, 0.06, 0.02]],
    tube: play.clarinet } },
});
export const PLAYERS = Object.keys(CAST);
/** A soft round smudge for smoke. */
let puffMap; function puff() {
  if (!puffMap) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 32, 0, 32, 32, 32); m.addColorStop(0, 'rgba(255,255,255,1)'); m.addColorStop(0.5, 'rgba(255,255,255,.45)'); m.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = m; g.fillRect(0, 0, 64, 64); puffMap = new THREE.CanvasTexture(c); }
  return puffMap;
}
/** The "z" that drifts up from a dozing player. */
let zMap; function zed() {
  if (!zMap) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96; g.font = '400 84px Chango, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#2b1430'; g.strokeText('z', 48, 44); g.fillStyle = '#fffaf0'; g.fillText('z', 48, 44); zMap = new THREE.CanvasTexture(c); zMap.colorSpace = THREE.SRGBColorSpace; }
  return zMap;
}
// Wake a dozing player and it does its creature's party piece, then nods off again. Times are seconds after the tap; audio.js gag() plays to the same ones.
const TRICK = { cajon: 'rimshot', kit: 'rimshot', quijada: 'spin', bass: 'spin', upright: 'spin', cajita: 'tongue', organ: 'tongue', board: 'tongue', bell: 'moo', guitar: 'moo', trumpet: 'moo', conga: 'stretch', trombone: 'stretch', clave: 'eyes', sax: 'eyes', clarinet: 'eyes' };
const TRICK_TIME = 2.6, span = (s, a, b) => Math.max(0, Math.min(1, (s - a) / (b - a))), smooth = (k) => k * k * (3 - 2 * k), hump = (s, a, b) => Math.sin(span(s, a, b) * Math.PI);
// ---- something to drink ----
/** Turned on a lathe from [radius, height] points. */
const spun = (mat, pts) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36), mat); m.castShadow = true; return m; };
const pane = {}, glass = (tone = '#dff6ff', opacity = 0.34) => (pane[tone] ??= new THREE.MeshStandardMaterial({ color: tone, transparent: true, opacity, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
const juice = (c) => (pane[`juice ${c}`] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.18, emissive: c, emissiveIntensity: 0.28 }));
const sip = (pts, stripe) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); return Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(c.getPointAt(i / 12), c.getPointAt((i + 1) / 12)), 1, 0.034, 9), toyMat(i % 2 ? stripe : 'cream')); m.castShadow = true; return m; }); }; // a striped straw
const DRINKS = {
  // A soda in a green bottle.
  vintage: () => [spun(glass('#7fcf9f', 0.5), [[0, 0.02], [0.2, 0.02], [0.215, 0.1], [0.19, 0.3], [0.215, 0.48], [0.16, 0.64], [0.085, 0.78], [0.08, 0.92], [0.1, 0.95]]), spun(juice('#7a2a14'), [[0, 0.04], [0.18, 0.04], [0.195, 0.1], [0.17, 0.3], [0.19, 0.46], [0.14, 0.6], [0, 0.6]]), spun(toyMat('tomato'), [[0.197, 0.24], [0.2, 0.3], [0.212, 0.42], [0.222, 0.43], [0.205, 0.3], [0.205, 0.24]]), ...sip([[0.02, 0.2, 0], [0.05, 0.9, 0], [0.1, 1.14, 0], [0.24, 1.22, 0]], 'tomato')],
  // A hurricane, as sold on every corner.
  jazz: () => [spun(glass(), [[0, 0.02], [0.22, 0.02], [0.2, 0.05], [0.05, 0.09], [0.05, 0.16], [0.16, 0.26], [0.21, 0.42], [0.15, 0.62], [0.16, 0.76], [0.23, 0.94]]), spun(juice('#e0243a'), [[0, 0.17], [0.05, 0.17], [0.14, 0.27], [0.19, 0.42], [0.132, 0.62], [0.14, 0.76], [0.175, 0.85], [0, 0.85]]), ...sip([[-0.02, 0.4, 0], [-0.06, 0.95, 0.03], [-0.12, 1.24, 0.06]], 'teal'),
    group(part('cyl', 'orange', [0, 0, 0], [0.3, 0.04, 0.3], [Math.PI / 2, 0, 0]), part('cyl', '#ffd98a', [0, 0, 0], [0.24, 0.05, 0.24], [Math.PI / 2, 0, 0])).translateX(0.18).translateY(1).translateZ(-0.05), part('ball', 'ruby', [0.05, 0.92, 0.1], 0.12)],
  // A martini with an olive.
  midcentury: () => [spun(glass(), [[0, 0.02], [0.22, 0.02], [0.2, 0.045], [0.03, 0.07], [0.025, 0.46], [0.36, 0.86]]), spun(juice('#e8efc0'), [[0, 0.5], [0.03, 0.5], [0.27, 0.78], [0, 0.78]]), part('cyl', 'gold', [0.02, 0.84, 0], [0.026, 0.72, 0.026], [0, 0, -0.95]), ...[-0.1, 0.06].map((x, i) => part('ball', '#7f9a34', [x, 0.75 + i * 0.12, 0], [0.14, 0.13, 0.13])), part('ball', 'tomato', [0.125, 0.915, 0], 0.055), part('ball', 'tomato', [0.31, 1.05, 0], 0.075)],
  // A coconut with an umbrella.
  organic: () => [spun(toyMat('#6b4426'), [[0, 0.02], [0.18, 0.04], [0.31, 0.18], [0.35, 0.36], [0.31, 0.53], [0.26, 0.6]]), spun(toyMat('#fffaf0'), [[0.27, 0.59], [0.24, 0.62], [0.2, 0.56], [0.2, 0.5]]), spun(juice('#ffe9b8'), [[0, 0.55], [0.22, 0.55]]), part('ring', 'gold', [0, 0.05, 0], [0.4, 0.4, 0.6], [Math.PI / 2, 0, 0]), ...sip([[-0.05, 0.4, 0.04], [-0.12, 0.9, 0.08], [-0.24, 1.0, 0.1]], 'coral'),
    group(part('cyl', 'pine', [0, 0, 0], [0.024, 0.62, 0.024]), ...Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.3, 0.14, 3, 1, false, (i * Math.PI) / 4, Math.PI / 4), toyMat(i % 2 ? 'magenta' : 'yellow')); m.position.y = 0.27; return m; })).translateX(0.12).translateY(0.86).rotateZ(-0.35)],
  // Palm wine in a carved calabash. It is not supposed to glow.
  cosmic: () => [spun(toyMat('#b5652a'), [[0, 0.02], [0.17, 0.02], [0.13, 0.1], [0.24, 0.2], [0.35, 0.38], [0.34, 0.56], [0.31, 0.62], [0.28, 0.6]]), ...[0.3, 0.52].map((y, i) => part('ring', i ? 'gold' : 'cream', [0, y, 0], [i ? 0.72 : 0.62, i ? 0.72 : 0.62, 0.55], [Math.PI / 2, 0, 0])), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return part('ball', ['#1f9f98', 'cream', 'tomato'][i % 3], [Math.cos(a) * 0.335, 0.41, Math.sin(a) * 0.335], 0.075); }), part('cyl', 'glow:#5cf7e2', [0, 0.57, 0], [0.58, 0.02, 0.58]), ...sip([[0, 0.5, 0], [-0.08, 0.9, 0.02], [-0.14, 1.1, 0.03], [-0.02, 1.22, 0.05]], 'orange'), ...[[0.1, 0.72], [0.02, 0.86], [0.14, 0.98]].map(([x, y], i) => part('ball', 'glow:#5cf7e2', [x, y, 0.06], 0.07 - i * 0.015))],
};
/** One player on a cart. userData.act({ lift, hit, awake, shock, cheer, time }) poses it. */
export function makePlayer(key, paint = 'tomato', style = '') {
  const c = CAST[key], hold = c.hold(), g = new THREE.Group(), rig = new THREE.Group(), head = new THREE.Group(), eyesAt = new THREE.Group(), [ex, ey] = c.eye;
  const axles = [-0.85, 0.85].map((z) => { const w = bake(group(...pair((d) => [part('cyl', 'yellow', [1.12 * d, 0, 0], [0.62, 0.18, 0.62], [0, 0, Math.PI / 2]), part('box', 'pine', [1.12 * d, 0.16, 0], [0.22, 0.14, 0.14])]))); w.position.set(0.25, 0.31, z); return w; });
  // Everything above the wheels stands on a painted riser, so the back row shows over Don Bongó.
  const deck = 0.86; rig.position.y = deck;
  g.add(bake(group(part('box', paint, [0.25, 0.72, 0], [2.2, 0.8, 2.4]), part('box', 'yellow', [0.25, 0.72, 0], [2.24, 0.16, 2.44]), part('box', 'cream', [0.25, 1.17, 0], [2.4, 0.14, 2.6]), group(...c.gear()).translateY(deck))), ...axles, rig);
  rig.add(bake(group(...c.body()))); head.position.set(...c.at); head.add(bake(group(...c.head()))); rig.add(head);
  eyesAt.position.set(ex, ey, 0); const look = eyesOf(c), lids = bake(group(...look.lids)), topLid = look.top && bake(group(look.top)); eyesAt.add(bake(group(...look.balls)), lids); if (topLid) { topLid.position.set(0.02, 0.2, 0); eyesAt.add(topLid); } head.add(eyesAt);
  const [at, big] = c.maw, maw = new THREE.Group(); maw.position.set(...at); maw.add(bake(group(...mouthOf(c)))); head.add(maw);
  const shoulderY = c.shoulder || c.at[1] - 0.55, arms = c.arms.map(([pitch, yaw, swing], i) => {
    const d = i ? 1 : -1, a = new THREE.Group(); a.rotation.order = 'YZX'; a.position.set(0.2, shoulderY, 0.78 * d); a.rotation.y = yaw * d;
    const pose = c.pose?.[i] || (hold[i].length || c.horn ? 'fist' : 'flat'); a.add(bake(c.reaches ? group(...c.reach(d)) : group(...armOf(c, d, pose, pose === 'flat' && !c.worn ? -pitch * 0.92 : 0), ...(hold[i].length ? [group(...hold[i]).translateX(1)] : [])))); rig.add(a); return { a, pitch, swing, z: 0.78 * d - Math.sin(yaw * d) * 1.02 };
  });
  // A cigarette in the corner of the mouth. Wisps leave the lit end, sway, spread and thin out.
  const wisps = []; let ember = null; if (c.smokes) {
    const cig = group(part('cyl', '#fffaf0', [0, 0.33, 0], [0.085, 0.46, 0.085]), part('cyl', 'orange', [0, 0.02, 0], [0.09, 0.18, 0.09]), part('cyl', 'ink', [0, 0.57, 0], [0.08, 0.04, 0.08])); ember = part('ball', 'glow:#ff7a2e', [0, 0.6, 0], 0.09); cig.add(ember);
    cig.position.set(1.22, 0.05, -0.3); cig.rotation.set(-0.95, 0, -1.05, 'YXZ'); cig.scale.setScalar(1.3); head.add(cig); cig.updateMatrix(); const tip = new THREE.Vector3(0, 0.62, 0).applyMatrix4(cig.matrix);
    for (let i = 0; i < 20; i++) { const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: '#f3ecf5', transparent: true, depthWrite: false })); w.userData.tip = tip; head.add(w); wisps.push(w); }
  }
  if (c.third) { const drink = bake(group(...(DRINKS[style] || DRINKS.organic)())); drink.position.set(1.12, 1.24, -0.98); drink.rotation.y = 0.5; drink.children.forEach((m) => { m.castShadow = !m.material.transparent; }); g.add(drink); } // three eyes on the band, none on the glass
  let lid = null; if (c.lid) { lid = new THREE.Group(); lid.position.set(0.8, 1.45 + deck, 0); lid.add(bake(group(part('box', 'tomato', [0.36, 0, 0], [0.78, 0.1, 1.02])))); g.add(lid); }
  // The bass drum's front head, which jumps when the foot pedal hits.
  let front = null; if (c.thump) { front = bake(group(...c.thump())); front.position.set(1.44, 0.82 + deck, 0); g.add(front); }
  // A horn at the lips, its slide if it has one, and hands that follow wherever it goes.
  let horn = null, slide = null; const grips = [], reachTo = new THREE.Vector3(), AHEAD = new THREE.Vector3(1, 0, 0); if (c.horn) {
    horn = group(bake(group(...c.horn.tube()))); horn.position.set(...c.horn.at); head.add(horn); if (c.horn.slide) { slide = bake(group(...c.horn.slide())); horn.add(slide); }
    c.horn.grip.forEach((p, i) => { const o = new THREE.Object3D(); o.position.set(...p); (i && slide ? slide : horn).add(o); grips.push(o); });
  }
  const zs = [0, 1, 2].map(() => { const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: zed(), transparent: true, depthWrite: false })); z.visible = false; g.add(z); return z; });
  // Props that only appear in a party piece: a frog's tongue and its fly, a crocodile's smoke ring.
  const trick = TRICK[key]; let tongue = null, fly = null, ring = null;
  if (trick === 'tongue') {
    tongue = new THREE.Group(); tongue.position.set(at[0], at[1], 0); const strap = bake(group(part('cyl', 'coral', [0.5, 0, 0], [0.2, 1, 0.3], [0, 0, Math.PI / 2]))), tip = bake(group(part('ball', 'coral', [0, 0, 0], [0.42, 0.34, 0.5]))); tongue.add(strap, tip); tongue.visible = false; head.add(tongue);
    tongue.userData = { strap, tip }; fly = bake(group(part('ball', 'ink', [0, 0, 0], [0.3, 0.24, 0.24]), ...pair((d) => [part('ball', '#dff2ff', [-0.04, 0.15, 0.13 * d], [0.2, 0.05, 0.28], [0.5 * d, 0, 0])]))); fly.visible = false; head.add(fly);
  }
  if (c.smokes) { ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 10, 36), new THREE.MeshBasicMaterial({ color: '#f3ecf5', transparent: true, depthWrite: false })); ring.rotation.y = Math.PI / 2; ring.visible = false; head.add(ring); }
  const seed = PLAYERS.indexOf(key), planted = !c.worn && c.gear().length > 0; let nap = 0, open = 0, gag = 9, nod = 0, peek = 0;
  /** Tapped: a dozing player starts its trick, one that is playing just beams. Says which, or nothing if it is busy. */
  const poke = () => { if (gag < TRICK_TIME + 0.4) return null; if (nap > 0.5) { gag = 0; return 'trick'; } nod = 1; return 'nod'; };
  g.userData = { key: c.plays || key, plays: key, axles, poke, hover: false, act({ lift, hit, foot = 0, blow = 0, slide: reach = 0, awake, shock, cheer, time, sway, dance, dt, hop }) {
    if (awake || shock || cheer) gag = 9; else gag += dt; const s = gag, on = s < TRICK_TIME; nod = Math.max(0, nod - dt * 1.4); peek += ((g.userData.hover ? 1 : 0) - peek) * (1 - Math.exp(-dt * 10));
    nap += ((awake || on ? 0 : 1) - nap) * (1 - Math.exp(-dt * (on ? 22 : awake ? 7 : 3))); const beat = Math.max(hit[0], hit[1]), t = time + seed * 1.7;
    const want = on ? (s < 0.45 ? 1 : trick === 'moo' && !horn ? hump(s, 0.5, 1.75) : trick === 'tongue' ? (s < 1.05 ? 0.7 : 0.05) : horn ? 0.1 : 0.5 * hump(s, 0.9, 2.5)) : nod > 0 && !horn ? 0.6 : shock ? 1 : cheer ? 0.55 + 0.45 * Math.sin(time * 9 + seed) : nap > 0.5 ? 0.16 + 0.12 * Math.sin(t * 1.6) : horn ? 0.1 : beat * 0.8; open += (want - open) * (1 - Math.exp(-dt * 24));
    maw.scale.set(1, 0.12 + open * 0.88, 0.75 + open * 0.25);
    const blink = (t * 0.31) % 1 < 0.035; const wide = on && s < 0.6 || nod > 0 || shock ? 1.25 : blink ? 0 : 1 - nap * (1 - peek * 0.4); eyesAt.scale.set(1, Math.max(1, wide), 1); lids.rotation.z = -0.95 + wide * 1.62; if (topLid) topLid.rotation.z = lids.rotation.z;
    const up = 1 - nap; // strokes move the arms and mouth; when there is a dance, the beat moves everything else
    head.rotation.z = -nap * 0.38 + (nap > 0.5 ? Math.sin(t * 1.6) * 0.05 : horn ? up * (blow * 0.2 - 0.06 - (dance?.nod || 0) * 0.07) : dance ? open * 0.08 - dance.nod * 0.2 : open * 0.2 - beat * 0.06); head.rotation.x = up * (dance ? dance.sway * -0.16 : sway * (seed % 2 ? 0.2 : -0.2)); head.rotation.y = (1 - nap) * Math.sin(t * 0.7) * 0.25;
    rig.position.y = deck + (cheer ? Math.abs(Math.sin(time * 6 + seed)) * 0.5 : dance ? dance.step * 0.13 * up : beat * -0.05 * up + hop * 0.16); rig.rotation.x = up * (dance ? dance.sway * 0.11 : sway * 0.06); rig.rotation.z = (c.lean || 0) * beat;
    // The party pieces. Everyone starts with a jump out of their skin.
    let raise = 0, pull = reach, kick = foot; const paws = [null, null]; rig.rotation.y = 0; rig.scale.set(1, 1, 1); head.scale.setScalar(1); eyesAt.rotation.x = 0;
    if (on) {
      rig.position.y += hump(s, 0, 0.42) * 0.95; const squash = hump(s, 0.4, 0.56) * 0.14; rig.scale.set(1 + squash, 1 - squash, 1 + squash); if (s < 0.45) { raise = 0.25; paws[0] = paws[1] = (c.reaches ? 1.8 : 1.2) + Math.sin(s * 60) * 0.15; }
      if (trick === 'rimshot') { [[0.66, 1.06], [0.84, 1.06]].forEach((blows, i) => { if (s < 0.45) return; const next = blows.find((b) => b > s); paws[i] = next ? arms[i].pitch + Math.min(1, (next - s) / 0.13) * Math.min(1, (s - 0.4) / 0.08) * arms[i].swing : arms[i].pitch + smooth(span(s, 1.3, 1.5) * (1 - span(s, 2.3, 2.6))) * 1.7; }); kick = Math.max(0, 1 - Math.abs(s - 1.09) / 0.18); head.rotation.z = 0.25 * smooth(span(s, 1.3, 1.5)) - 0.12 * hump(s, 1, 1.2); }
      if (trick === 'spin') { rig.rotation.y = smooth(span(s, 0.5, 1.45)) * Math.PI * 4; rig.rotation.z = hump(s, 1.45, 2.6) * 0.14; head.rotation.y = 0; }
      if (trick === 'tongue') { const nab = hump(s, 0.72, 1.06); tongue.visible = nab > 0.01; const long = 0.2 + nab * 2.6; tongue.userData.strap.scale.x = long; tongue.userData.tip.position.x = long; tongue.rotation.z = 0.28; head.rotation.y = 0; head.rotation.z = s > 0.5 ? 0 : head.rotation.z; const caught = s > 0.89, r = caught ? long : 2.8, buzz = caught ? 0 : 1 - span(s, 0.7, 0.86); fly.visible = s > 0.3 && s < 1.04; fly.position.set(at[0] + Math.cos(0.28) * r + Math.sin(s * 19) * 0.5 * buzz, at[1] + Math.sin(0.28) * r + Math.cos(s * 27) * 0.4 * buzz, Math.sin(s * 15 + 1) * 0.6 * buzz);
        const gulp = hump(s, 1.15, 1.5); rig.scale.set(1 + gulp * 0.16, 1 - gulp * 0.16, 1 + gulp * 0.16); if (s > 1.6) head.rotation.x = Math.sin((s - 1.6) * 16) * 0.12 * (1 - span(s, 2.1, 2.6)); }
      if (trick === 'moo') { const up2 = smooth(span(s, 0.45, 0.62)) * (1 - smooth(span(s, 1.75, 2.1))); head.rotation.z = up2 * 0.62; head.rotation.y = 0; raise = horn ? up2 * 0.35 : 0; rig.rotation.x = Math.sin(s * 52) * 0.025 * up2; rig.position.y += up2 * 0.12; }
      if (trick === 'stretch') { const notes = [0.55, 0.88, 1.21, 1.54], n = notes.filter((x) => s >= x).length, tall = smooth(span(s, 0.45, 0.62)); pull = n ? (n - 1 + smooth(span(s, notes[n - 1], notes[n - 1] + 0.08))) * 0.33 - 0.33 : 0; pull = Math.max(0, pull) + (n === 4 ? Math.sin(s * 34) * 0.05 * (1 - span(s, 2.1, 2.3)) : 0); rig.scale.y = 1 + (0.34 - n * 0.115 * smooth(span(s, notes[0], 1.7))) * tall * (1 - span(s, 2.2, 2.6)); head.rotation.z = 0.22 - n * 0.13 * (1 - span(s, 2.2, 2.6)); head.rotation.y = 0; if (!horn && s > 0.5 && s < 1.9) { paws[0] = arms[0].pitch + Math.max(0, Math.sin(s * 26)) * 0.6; paws[1] = arms[1].pitch + Math.max(0, -Math.sin(s * 26)) * 0.6; } }
      if (trick === 'eyes') { const roll = 1 - (1 - span(s, 0.5, 1.6)) ** 2.4; eyesAt.rotation.x = roll * Math.PI * 6; eyesAt.scale.setScalar(1 + 0.4 * smooth(span(s, 0.45, 0.6)) * (1 - smooth(span(s, 2, 2.4)))); const ding = Math.max(0, 1 - Math.abs(s - 1.72) / 0.14); head.scale.set(1 + ding * 0.1, 1 + ding * 0.16, 1 + ding * 0.1); head.rotation.z = 0.12; head.rotation.y = 0; raise = horn ? 0.3 * hump(s, 0.5, 1.7) : 0; }
    } else if (tongue) tongue.visible = fly.visible = false;
    if (ring) { const k = span(s, 1.55, 2.95); ring.visible = k > 0 && k < 1; ring.position.set(1.9 + k * 2.6, 0.05 + k * 0.7, 0); ring.scale.setScalar(0.35 + k * 1.5); ring.material.opacity = 0.6 * (1 - k) ** 1.2; }
    zs.forEach((z, i) => { const k = (time * 0.36 + i / 3 + seed * 0.21) % 1; z.visible = nap > 0.6; z.position.set(0.5 + k * 0.5, deck + c.at[1] + 1.15 + k * 1.5, 0.75 + Math.sin(k * 6 + i) * 0.22 + k * 0.4); z.scale.setScalar(0.3 + k * 0.5); z.material.opacity = Math.min(1, k * 6) * Math.min(1, (1 - k) * 3) * nap; });
    if (horn) { horn.rotation.z = (c.horn.tilt || 0) - nap * 0.5 + raise; if (slide) slide.position.x = pull * 0.75; }
    // Drums on the cart stay put while the body dances, so those hands give back whatever the dance lifts them by and still land on the skin.
    arms.forEach(({ a, pitch, swing, z }, i) => { const drift = planted && dance ? (rig.position.y - deck - z * Math.sin(rig.rotation.x)) / 1.02 : 0, to = paws[i] !== null ? paws[i] : shock || cheer ? (c.reaches ? 1.9 : 1.25) + Math.sin(time * 14 + i * 2) * 0.15 : pitch + lift[i] * swing - drift; a.rotation.z += (to - nap * (c.reaches ? -0.03 : 0.25) - a.rotation.z) * (shock || cheer ? 1 - Math.exp(-dt * 10) : on && s < 0.4 ? 1 - Math.exp(-dt * 24) : 1); });
    if (horn) { rig.updateMatrixWorld(true); arms.forEach(({ a }, i) => { rig.worldToLocal(grips[i].getWorldPosition(reachTo)).sub(a.position); a.scale.x = reachTo.length() / 1.02; a.quaternion.setFromUnitVectors(AHEAD, reachTo.normalize()); a.position.y = shoulderY - lift[i] * 0.05; }); }
    wisps.forEach((w, i) => { const k = (time * 0.3 + i / wisps.length) % 1, { tip } = w.userData, curl = k * k; w.position.set(tip.x + Math.sin(k * 7 + time * 0.8) * 0.2 * k, tip.y + k * 2, tip.z - curl * 0.3 + Math.cos(k * 6 + time * 0.6) * 0.16 * k); w.scale.setScalar(0.16 + k * 0.62); w.material.opacity = 0.42 * Math.min(1, k * 9) * (1 - k) ** 1.3; });
    if (ember) ember.scale.setScalar(0.085 + 0.03 * Math.max(0, Math.sin(time * 1.3)));
    if (front) { front.position.x = 1.44 + kick * 0.13; front.scale.set(1, 1 + kick * 0.1, 1 + kick * 0.1); }
    if (lid) lid.rotation.z = lift[0] * 0.8;
  } };
  return g;
}

// ---- scenery ----
const spin = (i, n) => (i / n) * Math.PI * 2;
const still = (geo, c, p, s, r) => part(geo, c, p, s, r, false); // scenery casts no shadows
const TOYS = ['coral', 'sky', 'yellow', 'mint', 'purple', 'orange', 'teal', 'tomato'];

/** Toy shop: a raw concrete hall, so the old painted toys are the only colour in the room. */
const RAW = 'concrete:#a3a6a8', SHADE = 'concrete:#7b7f82', DAY = 'glow:#f3f5f4';
const toy = (k, x, y, z, s = 1) => { const c = TOYS[(k * 3) % 8]; return [() => still('ball', c, [x, y + 0.95 * s, z], 1.9 * s), () => still('cone', c, [x, y + 1.2 * s, z], [1.8 * s, 2.4 * s, 1.8 * s]), () => group(still('box', c, [x, y + 0.75 * s, z], 1.5 * s, [0, 0.3, 0]), still('box', TOYS[(k * 3 + 2) % 8], [x + 0.1, y + 2.05 * s, z], 1.1 * s, [0, -0.2, 0])), () => still('taper', c, [x, y + 1.05 * s, z], [1.5 * s, 2.1 * s, 1.5 * s])][k % 4](); };
/** Deep square bays: a niche with toys on the ledge below, a light well above. */
const niche = (i) => group(still('slab', SHADE, [0, 9, -1.9], [10.4, 18, 0.4]), still('box', DAY, [0, 12, -1.66], [6.6, 4.8, 0.06]), ...pair((d) => [still('slab', RAW, [4.3 * d, 9, -0.6], [2, 18, 2.6])]), ...[[1.2, 2.4], [8.1, 2.2], [16.6, 3]].map(([y, h]) => still('slab', RAW, [0, y, -0.6], [7, h, 2.6])), toy(i, -1.7, 2.4, -0.5), toy(i + 5, 1.6, 2.4, -0.5, 0.85));
/** A blank wall with one enormous round opening. */
const porthole = () => group(still('slab', RAW, [0, 9, -1.2], [10.4, 18, 1.4]), still('cyl', SHADE, [0, 8.6, -0.46], [8, 0.1, 8], [Math.PI / 2, 0, 0]), still('cyl', DAY, [0, 8.6, -0.38], [6.9, 0.1, 6.9], [Math.PI / 2, 0, 0]), still('ring', RAW, [0, 8.6, -0.4], [8.1, 8.1, 7]));
/** Broad steps up to a slit of daylight, a toy left on each landing. */
const steps = (i) => group(still('slab', RAW, [0, 9, -1.6], [10.4, 18, 0.8]), ...[-1, 0, 1].map((k) => still('box', DAY, [k * 2.6, 12, -1.17], [0.7, 8, 0.06])), ...[0, 1, 2, 3].map((k) => still('slab', k % 2 ? SHADE : RAW, [k * 1.1, 0.8 + k * 0.8, -0.3], [9.4 - k * 2.2, 1.6 + k * 1.6, 3 - k * 0.3])), toy(i, -3.6, 1.6, 0.2, 0.75), toy(i + 1, 3.2, 6.4, -0.3, 0.9));
/** The old delivery truck, parked against the wall. */
const garage = () => { const t = truck(); t.position.z = 1.4; return group(still('slab', RAW, [0, 9, -2], [10.4, 18, 0.8]), ...[0, 1, 2].map((k) => still('slab', SHADE, [0, 9.5 + k * 2.6, -1.5], [10.4, 0.9, 1])), t); };
/** A red and yellow delivery truck. */
const truck = () => group(still('box', 'yellow', [0, 1.5, 0], [10, 0.5, 3.4]), still('box', 'tomato', [-2.4, 2.9, 0], [5, 2.2, 4]), still('box', 'yellow', [-2.4, 3.95, 0], [4.4, 0.3, 3.4]), still('box', 'tomato', [1.6, 3.6, 0], [2.6, 3.8, 3.6]), still('box', 'cream', [1.7, 4.4, 0], [1.6, 1.2, 3.75]), still('box', 'tomato', [4, 2.7, 0], [2.8, 1.9, 2.8]), still('box', 'cream', [5.4, 2.6, 0], [0.2, 1.5, 2]), ...[-3, 3.8].flatMap((x) => pair((d) => [still('cyl', 'ink', [x, 1.1, 1.8 * d], [2.2, 0.8, 2.2], [Math.PI / 2, 0, 0]), still('cyl', 'tomato', [x, 1.1, 1.85 * d], [1.3, 0.85, 1.3], [Math.PI / 2, 0, 0])])), ...[0, 1, 2].map((k) => still('box', TOYS[k + 1], [-3.8 + k * 1.4, 4.6, 0.3], 1.3)));
/** Lobby: fluted columns, stepped towers, brass fans. */
const column = () => group(still('box', 'gold', [0, 0.5, 0], [4, 1, 4]), still('cyl', 'cream', [0, 9, 0], [2.6, 17, 2.6]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => still('cyl', 'lacquer', [Math.cos(k * 0.785) * 1.25, 9, Math.sin(k * 0.785) * 1.25], [0.3, 16, 0.3])), ...[15, 16, 17].map((y, k) => still('cyl', 'gold', [0, y, 0], [3 + k * 0.7, 0.5, 3 + k * 0.7])));
const ziggurat = (i) => group(...[0, 1, 2, 3].map((k) => still('box', ['lacquer', 'emerald', 'sapphire', 'ruby'][i % 4], [0, 4 + k * 2.4, -k * 0.3], [7.5 - k * 1.7, 8 + k * 4.8, 3.4 - k * 0.5])), ...[-1, 0, 1].map((k) => still('box', 'gold', [k * 0.75, 9 - Math.abs(k) * 1.6, 1.9], [0.25, 18 - Math.abs(k) * 3, 0.3])), still('cone', 'gold', [0, 20, -0.9], [0.8, 4, 0.8]));
const fan = () => group(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const a = (k / 8) * Math.PI; return still('ball', k % 2 ? 'teal' : 'gold', [Math.cos(a) * 3, 2 + Math.sin(a) * 4, 0], [1.3, 6, 0.5], [0, 0, a - Math.PI / 2]); }), still('half', 'lacquer', [0, 1.6, 0.2], [4, 1, 4], [Math.PI / 2, Math.PI / 2, 0]));
/** Frenchmen Street after dark: galleries with iron lace, shotgun houses, a club with its doors open, gas lamps and strung bulbs. */
const WARM = 'glow:#ffc566', BULB = 'glow:#ffe2a0', HOUSES = [['#b2543a', 'emerald'], ['#d79a45', 'purple'], ['#3a8b84', 'tomato'], ['#c4657a', 'teal'], ['#7563a8', 'gold']];
/** Bent glass tube along [x, y] points. */
const neon = (color, pts, z, r = 0.13, closed = false) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, z)), closed, 'catmullrom', 0.35), pts.length * 7, r, 7, closed), toyMat(color)); return m; };
const hue = (name) => PAINT[name] || name;
/** A tall window or door: glass set back in a moulded frame, louvred shutters folded open. */
const opening = (x, y, h, paint, z, glass, sill = true) => [still('plane', `pane:${glass}`, [x, y, z + 0.02], [1.2, h, 1]), ...pair((d) => [still('slab', 'cream', [x + 0.65 * d, y, z + 0.07], [0.12, h + 0.1, 0.2]), still('slab', `shutter:${hue(paint)}`, [x + 1.04 * d, y, z + 0.1], [0.66, h, 0.1], [0, -0.16 * d, 0])]),
  still('slab', 'cream', [x, y + h / 2 + 0.12, z + 0.08], [1.5, 0.24, 0.24]), still('slab', 'cream', [x, y + h / 2 + 0.29, z + 0.12], [1.72, 0.1, 0.36]), ...(sill ? [still('slab', 'cream', [x, y - h / 2 - 0.08, z + 0.14], [1.5, 0.16, 0.36])] : [])];
/** A gallery: boards underfoot, cast-iron lace along the rail and hanging from the roof above. */
const gallery = (y, w, z, h) => [still('slab', '#5d8a78', [0, y - 0.12, z - 1], [w, 0.24, 2.3]), still('slab', '#3c5f54', [0, y - 0.28, z + 0.1], [w, 0.14, 0.14]), still('plane', 'iron:rail', [0, y + 0.76, z], [w, 1.5, 1]), ...pair((d) => [still('plane', 'iron:rail', [(w / 2) * d, y + 0.76, z - 1], [2.1, 1.5, 1], [0, Math.PI / 2, 0])]), still('plane', 'iron:frieze', [0, y + h - 0.72, z], [w, 1.3, 1]), ...[-0.5, -0.17, 0.17, 0.5].map((k) => still('cyl', 'ink', [k * (w - 0.2), y + h / 2, z], [0.14, h, 0.14]))];
const bulbs = (w, y, z, n = 9) => Array.from({ length: n }, (_, k) => { const u = k / (n - 1) * 2 - 1; return still('ball', BULB, [u * w / 2, y - (1 - u * u) * 0.8, z], 0.24); });
const fern = (x, y, z) => [still('cyl', 'ink', [x, y + 0.7, z], [0.04, 1, 0.04]), still('taper', 'rust', [x, y + 0.05, z], [0.62, 0.42, 0.62], [Math.PI, 0, 0]), ...Array.from({ length: 13 }, (_, k) => still('ball', k % 3 ? 'green' : 'lime', [x + Math.cos(k * 2.4) * (0.28 + (k % 3) * 0.14), y + 0.12 - (k % 4) * 0.13, z + Math.sin(k * 2.4) * (0.28 + (k % 3) * 0.14)], [0.16, 0.85, 0.3], [Math.sin(k * 2.4) * 0.8, 0, -Math.cos(k * 2.4) * 0.8]))];
const spill = (x, z, w, d, c = '#ffb04a') => still('plane', `spill:${c}`, [x, 0.24, z], [w, d, 1], [-Math.PI / 2, 0, 0]);
const LIT = ['lit-0', 'lit-1', 'dark-0', 'lit-2', 'lit-3', 'dark-2'];
const townhouse = (i) => { const [wall, trim] = HOUSES[i % 5]; return group(still('slab', `stucco:${wall}`, [0, 8, -2.2], [10, 16.6, 1.6]), ...[-3.2, 0, 3.2].flatMap((x, k) => [...opening(x, 2.75, 4.9, trim, -1.38, `door-${(k + i) % 4}`, false), ...opening(x, 8.6, 4.3, trim, -1.38, LIT[(k * 2 + i) % 6]), ...opening(x, 14, 2.4, trim, -1.38, LIT[(k + i * 2 + 1) % 6])]),
  ...gallery(6, 10, 0.5, 6), still('slab', `tin:#6d7f86`, [0, 12.15, -0.35], [10.5, 0.16, 2.7], [0.1, 0, 0]), still('slab', 'cream', [0, 16.3, -1.6], [10.5, 0.5, 1.9]), still('slab', 'cream', [0, 15.3, -1.36], [10.1, 0.2, 0.3]), ...Array.from({ length: 13 }, (_, k) => still('slab', 'cream', [-4.8 + k * 0.8, 15.75, -1.15], [0.28, 0.6, 0.62])),
  ...[-0.5, -0.17, 0.17, 0.5].map((k) => still('cyl', 'ink', [k * 9.8, 2.9, 0.5], [0.17, 6, 0.17])), still('plane', 'iron:frieze', [0, 5.2, 0.5], [10, 1.2, 1]), ...bulbs(9.6, 5.5, 0.66), ...fern(-3.2, 10.4, 0.3), ...fern(0, 10.4, 0.3), ...fern(3.2, 10.4, 0.3), still('box', 'brick:#8a4634', [3.6, 17.6, -2.4], [1.3, 2.4, 1]), spill(0, 1.6, 12, 6)); };
/** One long room behind the other, so narrow a shot would pass straight through. */
const shotgun = (i) => { const [wall, trim] = HOUSES[(i * 2 + 1) % 5], gable = new THREE.Shape(); [[-4.5, 0], [4.5, 0], [0, 3.6]].forEach(([x, y], k) => (k ? gable.lineTo(x, y) : gable.moveTo(x, y))); const front = new THREE.Mesh(new THREE.ShapeGeometry(gable), toyMat(`siding:${wall}`)), uv = front.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 9 + 0.5, uv.getY(k) / 9); front.position.set(0, 8.7, -0.58);
  return group(still('slab', `siding:${wall}`, [0, 4.6, -1.6], [8.4, 8, 2]), front, ...pair((d) => [still('slab', 'cream', [2.3 * d, 10.6, -0.5], [5.9, 0.28, 0.5], [0, 0, -0.675 * d]), still('slab', `tin:#75616a`, [2.32 * d, 10.78, -1.6], [6.1, 0.12, 2.8], [0, 0, -0.675 * d])]), still('slab', `tin:#75616a`, [0, 8.62, 0.4], [9.6, 0.16, 3.6], [0.09, 0, 0]), ...opening(-2.1, 4, 5, trim, -0.58, `door-${i % 4}`, false), ...opening(2.1, 4.2, 4.5, trim, -0.58, LIT[i % 6]),
    still('slab', 'pine', [0, 1.1, 0.4], [9, 0.3, 3.4]), ...Array.from({ length: 11 }, (_, k) => still('slab', 'walnut', [-4.4 + k * 0.88, 1.27, 0.4], [0.05, 0.02, 3.4])), still('slab', 'brick:#7d4a40', [0, 0.5, 0.3], [8.8, 0.95, 3]), ...[0, 1].map((k) => still('slab', 'brick:#8a5a50', [0, 0.72 - k * 0.4, 2.6 + k * 0.7], [2.6, 0.46, 0.9])), ...[-4.1, -1.4, 1.4, 4.1].flatMap((x) => [still('cyl', 'cream', [x, 4.9, 1.8], [0.22, 7.2, 0.22]), still('box', 'cream', [x, 1.75, 1.8], [0.44, 1, 0.44]), still('box', 'cream', [x, 8.15, 1.8], [0.46, 0.24, 0.46]), ...pair((d) => [still('arc', 'cream', [x + 0.42 * d, 7.72, 1.8], [0.8, 0.8, 0.8], [0, 0, d > 0 ? Math.PI / 2 : -Math.PI / 2]), still('ball', trim, [x + 0.3 * d, 7.86, 1.8], 0.2)])]),
    still('ring', trim, [0, 10, -0.5], [1.6, 1.6, 1.2]), still('cyl', 'pane:lit-0', [0, 10, -0.52], [1.4, 0.06, 1.4], [Math.PI / 2, 0, 0]), ...bulbs(8.2, 8.3, 2, 8), ...fern(-2.75, 6.7, 1.7), ...fern(2.75, 6.7, 1.7), spill(0, 3.4, 9, 5)); };
/** The club: painted brick, gold leaf on the big window, an upright piano wheeled out front and a neon horn overhead. */
const club = () => group(still('slab', 'brick:#4d3358', [0, 7.6, -2.2], [10.6, 15.4, 1.6]), still('slab', 'siding:#7d3326', [0, 2.9, -1.36], [10.2, 6, 0.1]), still('plane', 'pane:club', [-1.75, 3.3, -1.27], [5.9, 4.9, 1]), ...pair((d) => [still('slab', 'gold', [-1.75 + 3.05 * d, 3.3, -1.2], [0.2, 5.2, 0.22])]), ...[0.75, 5.85].map((y) => still('slab', 'gold', [-1.75, y, -1.2], [6.3, 0.2, 0.26])), ...opening(3.35, 2.95, 5.4, 'ruby', -1.3, 'door-1', false),
  still('box', 'lacquer', [-3.6, 1.7, 0.7], [2.7, 2.4, 0.9]), still('box', 'lacquer', [-3.6, 1.55, 1.25], [2.7, 0.36, 0.8]), still('slab', 'cream', [-3.6, 1.76, 1.33], [2.45, 0.06, 0.48]), ...Array.from({ length: 10 }, (_, k) => still('slab', 'ink', [-4.67 + k * 0.24, 1.82, 1.24], [0.11, 0.08, 0.28])), ...pair((d) => [still('box', 'lacquer', [-3.6 + 1.2 * d, 0.75, 1.45], [0.18, 1.3, 0.18])]), still('cyl', 'ruby', [-3.6, 0.95, 2.5], [0.95, 0.2, 0.95]), still('cyl', 'ink', [-3.6, 0.5, 2.5], [0.14, 0.9, 0.14]),
  still('slab', 'ruby', [0, 6.2, -0.5], [10.6, 0.5, 2.6]), ...Array.from({ length: 21 }, (_, k) => still('slab', k % 2 ? 'cream' : 'ruby', [-5 + k * 0.5, 5.72, 0.78], [0.5, 0.52, 0.06])), ...Array.from({ length: 15 }, (_, k) => still('ball', BULB, [-4.95 + k * 0.707, 6.2, 0.86], 0.27)), still('slab', 'cream', [0, 15.2, -1.6], [11, 0.5, 1.9]),
  neon('glow:#ffd05a', [[-1.4, 13.1], [-0.4, 13.3], [0, 12.5], [0.2, 10.4], [0.7, 8.9], [1.6, 8.5], [2.4, 9.2], [2.6, 10.6], [3.3, 11.4], [1.8, 11.2], [1.7, 10.2], [1.4, 9.7], [1.1, 10.8], [0.9, 12.8], [0.4, 14], [-0.6, 14.2], [-1.4, 13.6]], -1.2, 0.15, true), ...[0, 1, 2, 3].map((k) => neon('glow:#53f0ff', [[0.35 + k * 0.08, 12.2 - k * 0.72], [0.6 + k * 0.08, 12.3 - k * 0.72], [0.85 + k * 0.08, 12.2 - k * 0.72]], -1.05, 0.12)),
  neon('glow:#ff5d8f', [[-4.2, 8], [-4.6, 9.4], [-4.3, 11.6], [-3.9, 13.6], [-4.4, 14.4]], -1.2), neon('glow:#ff5d8f', [[4.2, 8], [4.6, 9.4], [4.3, 11.6], [3.9, 13.6], [4.4, 14.4]], -1.2), spill(0, 2, 13, 7, '#ff8a4a'));
/** A tall sign on a bracket: J, A, Z, Z in lights. */
const sign = () => { const at = (y, pts) => pts.map(([a, b]) => [a * 1.05, y + b * 1.1]), Z = [[-0.75, 1], [0.75, 1], [-0.75, -1], [0.75, -1]], line = (c, y, p) => [...p.slice(1).map((q, k) => neon(c, at(y, [p[k], q]), 0.62, 0.16)), ...at(y, p).map(([a, b]) => still('ball', c, [a, b, 0.62], 0.32))];
  return group(still('cyl', 'ink', [-2.4, 7, -0.3], [0.5, 14.6, 0.5]), still('box', '#241531', [0, 8.6, 0], [4, 13, 1]), still('box', 'gold', [0, 8.6, -0.06], [4.4, 13.4, 0.9]), neon('glow:#ff5d8f', at(13.1, [[0.1, 1], [0.7, 1], [0.7, -0.4], [0.2, -1], [-0.5, -0.8], [-0.7, -0.3]]), 0.62, 0.16), ...line('glow:#ffd05a', 10.1, [[-0.8, -1], [0, 1], [0.8, -1]]), ...line('glow:#ffd05a', 10.1, [[-0.45, -0.25], [0.45, -0.25]]), ...line('glow:#53f0ff', 7.1, Z), ...line('glow:#ff5d8f', 4.1, Z)); };
const gaslamp = () => group(still('cyl', 'ink', [0, 0.6, 0], [1.2, 1.2, 1.2]), still('cyl', 'ink', [0, 5, 0], [0.36, 10, 0.36]), still('cyl', 'ink', [0, 8.9, 0], [0.18, 2.8, 0.18], [0, 0, Math.PI / 2]), still('taper', WARM, [0, 11, 0], [1.6, 2, 1.6], [Math.PI, 0, 0]), spill(0, 0, 7, 7), ...[0, 1, 2, 3].map((k) => still('cyl', 'ink', [Math.cos(k * 1.571 + 0.785) * 0.76, 11, Math.sin(k * 1.571 + 0.785) * 0.76], [0.12, 2.1, 0.12])), still('cone', 'ink', [0, 12.6, 0], [2.1, 1.2, 2.1]), still('ball', 'gold', [0, 13.3, 0], 0.34), ...fern(-1.2, 8.2, 0), ...fern(1.2, 8.2, 0));
/** Club: totems of clashing solids, squiggles, striped arches. */
const totem = (i) => group(...[0, 1, 2, 3, 4].map((k) => { const c = ['pink', 'yellow', 'aqua', 'purple', 'tomato', 'mint'][(i + k * 2) % 6], y = 1.5 + k * 2.6; return [still('cyl', c, [0, y, 0], [4 - k * 0.5, 2.6, 4 - k * 0.5]), still('box', c, [0, y, 0], [4.4 - k * 0.6, 2.4, 4.4 - k * 0.6], [0, k * 0.4, 0]), still('ball', c, [0, y, 0], 3.2 - k * 0.2), still('cone', c, [0, y + 0.3, 0], [3.8 - k * 0.4, 3, 3.8 - k * 0.4])][(i + k) % 4]; }), still('cyl', 'ink', [0, 0.15, 0], [5, 0.3, 5]));
const squiggle = (c) => group(...[0, 1, 2, 3].map((k) => still('arc', c, [k % 2 ? -0.9 : 0.9, 3 + k * 3, 0], [3.2, 4, 5], [0, 0, k % 2 ? Math.PI / 2 : -Math.PI / 2])), still('cyl', 'ink', [0, 0.6, 0], [3.4, 1.2, 3.4]));
const arch = () => group(...[7.4, 5.6, 3.8].map((w, k) => still('arc', ['ink', 'yellow', 'pink'][k], [0, 3.4, 0], [w * 1.2, w * 1.35, 5])), ...pair((d) => [0, 1, 2, 3, 4].map((k) => still('cyl', k % 2 ? 'cream' : 'ink', [4.45 * d, 0.35 + k * 0.7, 0], [1.3, 0.7, 1.3]))));

const SCENES = {
  vintage: { n: 15, r: 23.4, step: 0, make: (i) => [niche, porthole, steps, garage, niche][i % 5](i) },
  deco: { n: 16, r: 24, step: 3, make: (i) => (i % 4 === 1 ? ziggurat(i >> 2) : i % 4 === 3 ? fan() : column()) },
  jazz: { n: 16, r: 26, step: 0, make: (i) => [townhouse, club, shotgun, () => { const s = sign(); s.scale.setScalar(0.78); return s; }, townhouse, gaslamp, shotgun][i % 7](i) },
  midcentury: { n: 14, r: 25.5, step: 0, make: desertProp },
  organic: { n: 14, r: 26, step: 0, make: meadowProp },
  memphis: { n: 16, r: 23, step: 3, make: (i) => (i % 4 === 1 ? arch() : i % 4 === 3 ? squiggle(['purple', 'tomato', 'yellow', 'aqua'][i >> 2]) : totem(i)) },
  cosmic: { n: 14, r: 25.5, step: 0, make: villageProp },
};
/** Bake a model into one mesh per colour, so a whole room stays cheap to draw. */
export function bake(model) {
  model.updateMatrixWorld(true); const by = new Map(), out = new THREE.Group();
  model.traverse((m) => { if (m.isMesh) { const g = m.geometry.clone().applyMatrix4(m.matrixWorld), flat = g.index ? g.toNonIndexed() : g; flat.clearGroups(); by.set(m.material, [...(by.get(m.material) || []), flat]); } });
  for (const [mat, list] of by) out.add(new THREE.Mesh(mergeGeometries(list), mat)); return out;
}
/** Built one prop at a time, so whoever is building can stop for breath between them. */
export function* makeScenery(level) {
  const s = SCENES[level.style], g = new THREE.Group(), props = [];
  for (let i = 0; i < s.n; i++) { const a = spin(i, s.n) + 0.2, m = bake(s.make(i)), r = s.r + (i % 3) * s.step; m.position.set(Math.cos(a) * r, -0.3, Math.sin(a) * r); m.rotation.y = -a - Math.PI / 2; props.push(m); yield; }
  if (level.style === 'organic') g.add(...downs()); yield;
  if (level.style === 'midcentury') g.add(...mountains(), ...outback());
  if (level.style === 'cosmic') g.add(...beyond());
  if (level.style === 'jazz') { g.add(still('ball', 'glow:#fff0cf', [-30, 27, -42], 6)); for (let i = 0; i < 46; i++) { const a = i * 2.4; g.add(still('ball', 'glow:#ffe9c4', [Math.cos(a) * 52, 20 + ((i * 37) % 40) * 0.6, Math.sin(a) * 52], 0.16 + (i % 3) * 0.07)); } }
  const all = bake(g); all.add(...props); all.userData.props = props; return all;
}
