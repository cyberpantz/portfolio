// Sculpting tools for the band. A form starts as a handful of soft lumps that melt into each other, gets shrink-wrapped
// with a mesh, and is then painted point by point, so a face is one carved piece and not a stack of balls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isAged, worn, tinted } from './textures.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise, 0 to 1. */
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
/** Distance to the nearest of a scatter of points, and to the second nearest: cells, spots, scales and curls. */
export function cells(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9;
  for (let l = -1; l < 2; l++) for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const p = i + l, q = j + m, r = k + n, d = Math.hypot(p + 0.15 + hash(p, q, r) * 0.7 - x, q + 0.15 + hash(q, r, p + 7) * 0.7 - y, r + 0.15 + hash(r, p + 3, q) * 0.7 - z); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return [a, b];
}
/** A colour as [r, g, b] from 0 to 1, for painters. */
const inks = [{}, {}]; export const ink = (name) => (inks[+isAged()][name] ??= (() => { const n = parseInt(worn(name).slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; })());
export const blend = (a, b, k) => { k = clamp(k); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };

// ---- lumps ----
/** One lump: centre, radii, and how softly it joins (k). `turn` tilts it, `cut` presses it in instead of adding it. */
export const lump = (x, y, z, rx, ry = rx, rz = rx, { k = 0.16, turn, cut = false } = {}) => ({ x, y, z, rx, ry, rz, k, cut, m: turn ? new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn))).transpose().elements : null });
export const twin = (x, y, z, rx, ry, rz, o = {}) => [1, -1].map((d) => lump(x, y, z * d, rx, ry, rz, o.turn ? { ...o, turn: [o.turn[0] * d, o.turn[1] * d, o.turn[2]] } : o));
function depth(lumps, px, py, pz) {
  let d = 9;
  for (const l of lumps) {
    let x = px - l.x, y = py - l.y, z = pz - l.z; if (l.m) { const e = l.m, a = x, b = y, c = z; x = e[0] * a + e[3] * b + e[6] * c; y = e[1] * a + e[4] * b + e[7] * c; z = e[2] * a + e[5] * b + e[8] * c; }
    x /= l.rx; y /= l.ry; z /= l.rz; const q = Math.sqrt(x * x + y * y + z * z), g = Math.hypot(x / l.rx, y / l.ry, z / l.rz), s = g > 1e-6 ? (q * (q - 1)) / g : -Math.min(l.rx, l.ry, l.rz);
    if (d === 9 && !l.cut) { d = s; continue; }
    if (l.cut) { const h = clamp(0.5 - (0.5 * (d + s)) / l.k); d = d + (-s - d) * h + l.k * h * (1 - h); } else { const h = clamp(0.5 + (0.5 * (s - d)) / l.k); d = s + (d - s) * h - l.k * h * (1 - h); }
  }
  return d;
}
const forms = {}, coats = {}; // shapes are kept between levels, and so is each coat of paint
/**
 * Shrink-wraps lumps with a mesh and paints it. The mesh's poles lie at the ends of the line from `from` to `to`.
 * relief(x, y, z) raises the surface a little; paint(x, y, z, nx, ny, nz, relief) gives the colour there.
 */
export function sculpt(key, { from = [0, 0, 0], to = [0, 0.01, 0], lumps, seg = [72, 52], relief, paint, size = [320, 200], grain = 1, rough = 0.55 }) {
  const form = (forms[key] ??= wrap(from, to, lumps, seg, relief)), name = key + (isAged() ? ' old' : ''), mat = (coats[name] ??= new THREE.MeshStandardMaterial({ map: coat(form, seg, size, paint, grain), roughness: isAged() ? 0.92 : rough }));
  const m = new THREE.Mesh(form.geo, mat); m.castShadow = true;
  /** Where a line from a point inside meets the surface, and which way the surface faces there. */
  m.userData.hit = (o, dir) => { const v = new THREE.Vector3(...dir).normalize(), t = reach(lumps, o[0], o[1], o[2], v.x, v.y, v.z), p = new THREE.Vector3(...o).addScaledVector(v, t); return { p, n: facing(lumps, p.x, p.y, p.z) }; };
  /** n points spread evenly over the surface, those that keep(p, n) likes. */
  m.userData.scatter = (n, keep = () => true) => { const out = [], [U, V] = seg; for (let i = 0; i < n; i++) { const c = 1 - (2 * (i + 0.5)) / n, a = (i * 2.399963) % (Math.PI * 2), r = Math.round((Math.acos(c) / Math.PI) * V) * (U + 1) + Math.round((a / (Math.PI * 2)) * U), p = new THREE.Vector3().fromArray(form.P, r * 3), q = new THREE.Vector3().fromArray(form.N, r * 3); if (keep(p, q, i)) out.push({ p, n: q, i }); } return out; };
  return m;
}
function reach(lumps, ox, oy, oz, x, y, z) { let t = 3.2; for (let i = 0; i < 60; i++) { const d = depth(lumps, ox + x * t, oy + y * t, oz + z * t); if (d < 0.0015) break; t -= Math.min(0.4, d * 0.9); if (t < 0.01) return 0.01; } return t; }
function facing(lumps, x, y, z) { const e = 0.012; return new THREE.Vector3(depth(lumps, x + e, y, z) - depth(lumps, x - e, y, z), depth(lumps, x, y + e, z) - depth(lumps, x, y - e, z), depth(lumps, x, y, z + e) - depth(lumps, x, y, z - e)).normalize(); }
function wrap(from, to, lumps, [U, V], relief) {
  const F = new THREE.Vector3(...from), T = new THREE.Vector3(...to), A = T.clone().sub(F).normalize(), E = Math.abs(A.y) > 0.7 ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, -1, 0), row = U + 1, n = row * (V + 1);
  E.addScaledVector(A, -E.dot(A)).normalize(); const C = new THREE.Vector3().crossVectors(A, E), P = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), shade = new Float32Array(n), bump = new Float32Array(n), v = new THREE.Vector3(), o = new THREE.Vector3(), idx = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const th = (j / V) * Math.PI, a = ((i % U) / U) * Math.PI * 2, s = Math.sin(th), q = (j * row + i) * 3;
    v.copy(A).multiplyScalar(-Math.cos(th)).addScaledVector(E, s * Math.cos(a)).addScaledVector(C, s * Math.sin(a)); o.lerpVectors(F, T, (1 - Math.cos(th)) / 2);
    const t = reach(lumps, o.x, o.y, o.z, v.x, v.y, v.z); o.addScaledVector(v, t); const g = facing(lumps, o.x, o.y, o.z), hollow = depth(lumps, o.x + g.x * 0.15, o.y + g.y * 0.15, o.z + g.z * 0.15) / 0.15, h = relief ? relief(o.x, o.y, o.z, g.x, g.y, g.z) : 0;
    bump[q / 3] = h; shade[q / 3] = clamp(0.45 + 0.55 * hollow + h * 3, 0.4, 1.08); o.addScaledVector(g, h); P.set([o.x, o.y, o.z], q); N.set([g.x, g.y, g.z], q); uv.set([i / U, j / V], (q / 3) * 2);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * row + i, b = a + row; if (j < V - 1) idx.push(a, b + 1, b); if (j) idx.push(a, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N.slice(), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  if (relief) { geo.computeVertexNormals(); const M = geo.attributes.normal; for (let j = 0; j <= V; j++) { const a = j * row, b = a + U; v.fromBufferAttribute(M, a); o.fromBufferAttribute(M, b); v.add(o).normalize(); M.setXYZ(a, v.x, v.y, v.z); M.setXYZ(b, v.x, v.y, v.z); } }
  return { geo, P, N, shade, bump };
}
function coat({ P, N, shade, bump }, [U, V], [w, h], paint, grain) {
  const data = new Uint8Array(w * h * 4), row = U + 1, old = isAged(), timber = [0.66, 0.57, 0.44];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fj = (y / (h - 1)) * V, fi = ((x + 0.5) / w) * U, j = Math.min(V - 1, Math.floor(fj)), i = Math.min(U - 1, Math.floor(fi)), v = fj - j, u = fi - i, a = j * row + i, b = a + 1, c = a + row, d = c + 1, A = (1 - u) * (1 - v), B = u * (1 - v), C = (1 - u) * v, D = u * v;
    const g = (F, k, n) => F[a * n + k] * A + F[b * n + k] * B + F[c * n + k] * C + F[d * n + k] * D, px = g(P, 0, 3), py = g(P, 1, 3), pz = g(P, 2, 3);
    let col = paint(px, py, pz, g(N, 0, 3), g(N, 1, 3), g(N, 2, 3), g(bump, 0, 1)); const s = g(shade, 0, 1), rings = noise(px * 11, py * 1.6, pz * 11), fine = noise(px * 38, py * 5, pz * 38); // the grain runs upright, as if carved from one log
    let lit = 1 + grain * ((rings - 0.5) * 0.11 + (fine - 0.5) * 0.1); if (old) { const chip = noise(px * 5 + 9, py * 5, pz * 5) * 0.7 + noise(px * 17, py * 13, pz * 17) * 0.3; if (chip > 0.655) col = blend(col, timber, soft(0.655, 0.668, chip)); else if (chip > 0.635) lit *= 0.72; lit *= 0.92 + 0.1 * noise(px * 3, py * 3, pz * 3); }
    const q = ((h - 1 - y) * 0 + y) * w + x, dark = 1 - Math.min(1, s); // creases go warm and dark, not grey
    data[q * 4] = clamp(col[0] * lit * (1 - dark * 0.62) * (s > 1 ? s : 1)) * 255; data[q * 4 + 1] = clamp(col[1] * lit * (1 - dark * 0.86) * (s > 1 ? s : 1)) * 255; data[q * 4 + 2] = clamp(col[2] * lit * (1 - dark * 0.74) * (s > 1 ? s : 1)) * 255; data[q * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, w, h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- small pieces, coloured on their vertices so they all share one material ----
const lin = {}; const hue = (c) => (c.isColor ? c : (lin[c + isAged()] ??= new THREE.Color(worn(c))));
/** Colours a geometry: one colour, or a function of the vertex position. */
function dye(geo, color) { const p = geo.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const c = typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i), i) : hue(color); a.set([c.r, c.g, c.b], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
export const tint = (geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) => { const m = new THREE.Mesh(dye(geo, color), tinted()); m.position.set(...p); m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); m.rotation.set(...r); m.castShadow = true; return m; };
const ROUND = { orb: () => new THREE.SphereGeometry(0.5, 16, 12), pip: () => new THREE.SphereGeometry(0.5, 10, 8), cone: () => new THREE.ConeGeometry(0.5, 1, 14), rod: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 18), hoop: () => new THREE.TorusGeometry(0.5, 0.06, 8, 28), slab: () => new THREE.BoxGeometry(1, 1, 1) };
export const bit = (shape, color, p, s, r) => tint(ROUND[shape](), color, p, s, r);
/** Two colours mixed, for shading by hand. */
export const between = (a, b, k) => hue(a).clone().lerp(hue(b), clamp(k));
/** A limb: a tube through points whose radius changes on the way, rounded at both ends. color is one colour, or color(t, angle). */
export function limb(pts, radii, color, { sides = 14, steps = 18, ends = [1, 1], flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), length = curve.getLength(), at = (t) => { const x = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(x)), f = x - i, g = f * f * (3 - 2 * f); return radii[i] + (radii[i + 1] - radii[i]) * g; };
  // Rows bunch up at the ends, where the tip rounds over.
  const cap0 = ends[0] * radii[0], cap1 = ends[1] * radii.at(-1), rows = []; for (let i = 0; i < 5 && cap0; i++) rows.push((cap0 * (1 - Math.cos((i / 5) * Math.PI / 2))) / length); for (let i = 0; i <= steps; i++) rows.push((cap0 + (length - cap0 - cap1) * (i / steps)) / length); for (let i = 1; i <= 5 && cap1; i++) rows.push(1 - (cap1 * (1 - Math.sin((i / 5) * Math.PI / 2))) / length);
  const P = [], N = [], uv = [], C = [], idx = [], c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), last = new THREE.Vector3(); const row = sides + 1;
  curve.getTangentAt(0, t); last.set(0, 1, 0); if (Math.abs(t.y) > 0.9) last.set(0, 0, 1);
  rows.forEach((r, i) => {
    curve.getPointAt(clamp(r), c); curve.getTangentAt(clamp(r), t); n.copy(last).addScaledVector(t, -last.dot(t)).normalize(); last.copy(n); b.crossVectors(t, n);
    let rad = at(r); const d0 = r * length, d1 = (1 - r) * length; if (cap0 && d0 < cap0) rad *= Math.sqrt(Math.max(0.0004, 1 - (1 - d0 / cap0) ** 2)); if (cap1 && d1 < cap1) rad *= Math.sqrt(Math.max(0.0004, 1 - (1 - d1 / cap1) ** 2));
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, x = Math.cos(a) * flat, y = Math.sin(a); P.push(c.x + (n.x * x + b.x * y) * rad, c.y + (n.y * x + b.y * y) * rad, c.z + (n.z * x + b.z * y) * rad); N.push(0, 0, 0); uv.push(k / sides, r * length * 0.5); const q = typeof color === 'function' ? color(r, a) : hue(color); C.push(q.r, q.g, q.b); }
    if (i) for (let k = 0; k < sides; k++) { const e = (i - 1) * row + k, f = e + row; idx.push(e, e + 1, f, f, e + 1, f + 1); }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const M = geo.attributes.normal; for (let i = 0; i < rows.length; i++) { const e = i * row, f = e + sides; c.fromBufferAttribute(M, e); t.fromBufferAttribute(M, f); c.add(t).normalize(); M.setXYZ(e, c.x, c.y, c.z); M.setXYZ(f, c.x, c.y, c.z); }
  const m = new THREE.Mesh(geo, tinted()); m.castShadow = true; return m;
}
/** Many curved, pointed locks of fur in one mesh: [{ p, dir, down, len, wide, from, to }]. Each grows along dir and bends toward down. */
export function locks(list, bend = 0.35) {
  const ROWS = 5, S = 6, geos = list.map(({ p, dir, down = new THREE.Vector3(0, -1, 0), len, wide, from, to, thick = 0.55 }) => {
    const P = [], uv = [], C = [], idx = [], d = dir.clone().normalize(), g = down.clone().addScaledVector(d, -down.dot(d)); if (g.lengthSq() < 0.001) g.set(1, 0, 0); g.normalize(); const side = new THREE.Vector3().crossVectors(d, g), a = hue(from), b = hue(to);
    for (let i = 0; i <= ROWS; i++) { const t = i / ROWS, w = wide * Math.sin(Math.PI * (0.22 + 0.78 * t) ** 0.85) ** 0.9 * 0.5 + 0.002, q = t * t * bend * len; for (let k = 0; k <= S; k++) { const e = (k / S) * Math.PI * 2, x = Math.cos(e) * w, y = Math.sin(e) * w * thick; P.push(p.x + d.x * t * len + g.x * (q + y) + side.x * x, p.y + d.y * t * len + g.y * (q + y) + side.y * x, p.z + d.z * t * len + g.z * (q + y) + side.z * x); uv.push(k / S * 0.3, t * 0.4); const m = t ** 1.3, sh = 0.62 + 0.38 * Math.min(1, t * 2.4); C.push((a.r + (b.r - a.r) * m) * sh, (a.g + (b.g - a.g) * m) * sh, (a.b + (b.b - a.b) * m) * sh); if (i && k < S) { const u = (i - 1) * (S + 1) + k, v = u + S + 1; idx.push(u, u + 1, v, v, u + 1, v + 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  });
  const m = new THREE.Mesh(mergeGeometries(geos), tinted()); m.castShadow = true; return m;
}
