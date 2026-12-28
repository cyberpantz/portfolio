// Painted-wood surfaces drawn on canvas: stained grain, bare timber, chipped nursery paint.
import * as THREE from 'three';
import { PAINT } from './config.js';

export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const mix = (hex, to, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(to), k).getHexString();

/** Long grain: many fine wavering lines, a few heavier ones, and now and then a knot. */
function longGrain(g, w, h, dark, light, strength) {
  const knot = Math.random() < 0.35 ? { x: rnd(w * 0.2, w * 0.8), y: rnd(h * 0.25, h * 0.75), r: rnd(6, 13) } : null;
  const p1 = rnd(6), p2 = rnd(6), f1 = rnd(0.006, 0.014), f2 = rnd(0.02, 0.035);
  for (let i = 0; i < h * 0.95; i++) {
    const y0 = rnd(-6, h + 6), heavy = Math.random() < 0.13;
    g.strokeStyle = Math.random() < 0.68 ? dark : light;
    g.globalAlpha = strength * (heavy ? rnd(0.35, 0.6) : rnd(0.08, 0.3));
    g.lineWidth = heavy ? rnd(1, 2.4) : rnd(0.5, 1.3);
    const a = Math.random() < 0.5 ? 0 : rnd(w * 0.6), b = a ? a + rnd(w * 0.2, w) : w;
    g.beginPath();
    for (let x = a; x <= b; x += 8) {
      let y = y0 + Math.sin(x * f1 + p1 + y0 * 0.012) * 5 + Math.sin(x * f2 + p2) * 1.4;
      if (knot) { const dx = (x - knot.x) / (knot.r * 2.4), dy = y0 - knot.y; y += Math.sign(dy || 1) * knot.r * 1.5 * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / (knot.r * 2)); }
      x === a ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  if (knot) for (let r = knot.r; r > 1; r -= 2) { g.globalAlpha = strength * 0.4; g.strokeStyle = dark; g.lineWidth = 1.6; g.beginPath(); g.ellipse(knot.x, knot.y, r * 1.5, r * 0.8, 0, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
}
/** End grain: growth rings around a pith that sits somewhere off the block. */
function endGrain(g, w, h, dark, light, strength) {
  const cx = rnd(-w * 0.3, w * 1.3), cy = Math.random() < 0.5 ? rnd(-h, -h * 0.1) : rnd(h * 1.1, h * 2);
  for (let r = 8; r < w * 2.4; r += rnd(3, 9)) {
    g.strokeStyle = Math.random() < 0.75 ? dark : light; g.globalAlpha = strength * rnd(0.12, 0.45); g.lineWidth = rnd(0.8, 3);
    g.beginPath(); g.ellipse(cx, cy, r, r * 0.92, 0, 0, 7); g.stroke();
  }
  for (let i = 0; i < 260; i++) { g.globalAlpha = strength * rnd(0.1, 0.3); g.fillStyle = dark; g.fillRect(rnd(w), rnd(h), rnd(1, 2.5), 1); }
  g.globalAlpha = 1;
}
/** Paint rubbed off along the edges, as on a well-loved toy. */
function wear(g, w, h, amount) {
  for (let i = 0; i < amount; i++) {
    const side = Math.floor(rnd(4)), along = Math.random(), d = Math.abs(rnd(-1, 1) * rnd(-1, 1)) * h * 0.13;
    const x = side < 2 ? along * w : side === 2 ? d : w - d, y = side < 2 ? (side ? d : h - d) : along * h;
    g.globalAlpha = rnd(0.35, 0.9); g.fillStyle = Math.random() < 0.6 ? '#c79a63' : '#8f6236';
    g.beginPath(); g.ellipse(x, y, side < 2 ? rnd(2, 15) : rnd(1, 3), side < 2 ? rnd(0.8, 2.6) : rnd(2, 9), 0, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
/** Decades on a sunny shelf: colour drains out and turns chalky. */
function fade(hex) { const c = new THREE.Color(hex), l = c.getHSL({}, THREE.SRGBColorSpace); return '#' + c.setHSL(l.h, l.s * 0.7, l.l * 0.8 + 0.12, THREE.SRGBColorSpace).lerp(new THREE.Color('#cdb894'), 0.12).getHexString(); }
/** Paint that has cracked and flaked down to grey old timber, mostly near the edges, with grime rubbed into it. */
function weather(g, w, h, k = 1) {
  const spot = (edge) => { if (!edge) return [rnd(w), rnd(h)]; const d = rnd() * rnd() * 0.22 * Math.min(w, h), s = Math.floor(rnd(4)); return s < 2 ? [rnd(w), s ? d : h - d] : [s === 2 ? d : w - d, rnd(h)]; };
  const area = (w * h) / 40000;
  for (let i = 0; i < 5 * area * k; i++) { const [x, y] = spot(i % 2), r = rnd(18, 60), m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, i % 3 ? '#4a2f1a30' : '#f6ead03c'); m.addColorStop(1, '#4a2f1a00'); g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2); } // stains and bleached patches
  g.lineCap = 'round';
  for (let i = 0; i < 42 * area * k; i++) { let [x, y] = spot(i % 3 === 0), a = Math.random() < 0.75 ? rnd(-0.25, 0.25) : rnd(1.2, 1.9); g.globalAlpha = rnd(0.2, 0.55); g.strokeStyle = i % 4 ? '#3b2416' : '#efe2c6'; g.lineWidth = rnd(0.6, 1.5); g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 5; n++) { a += rnd(-0.5, 0.5); x += Math.cos(a) * rnd(4, 13); y += Math.sin(a) * rnd(4, 13); g.lineTo(x, y); } g.stroke(); } // crackle
  for (let i = 0; i < 26 * area * k; i++) { // flakes
    const [x, y] = spot(i % 5), big = Math.random() < 0.16, rx = big ? rnd(14, 34) : rnd(2, 10), ry = rx * rnd(0.28, 0.6), n = 9, at = Array.from({ length: n }, (_, j) => { const t = (j / n) * 6.283, q = rnd(0.6, 1.15); return [x + Math.cos(t) * rx * q, y + Math.sin(t) * ry * q]; });
    const blob = (o) => { g.beginPath(); at.forEach(([a, b]) => g.lineTo(a + o, b + o)); g.closePath(); };
    g.globalAlpha = 0.5; g.fillStyle = '#2b1a10'; blob(-1.4); g.fill(); g.globalAlpha = 1; g.fillStyle = ['#b59b78', '#a58a68', '#c4ac88', '#8f7558'][i % 4]; blob(0); g.fill();
    if (rx > 6) { g.save(); blob(0); g.clip(); g.strokeStyle = '#5d4329'; g.lineWidth = 0.9; for (let v = y - ry; v < y + ry; v += 3.2) { g.globalAlpha = rnd(0.2, 0.55); g.beginPath(); g.moveTo(x - rx * 1.2, v); g.lineTo(x + rx * 1.2, v + rnd(-1, 1)); g.stroke(); } g.restore(); }
  }
  g.globalAlpha = 1;
}
function base(w, h, name, old) {
  const c = canvas(w, h), g = c.getContext('2d'), col = old ? fade(PAINT[name]) : PAINT[name];
  const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, mix(col, '#ffffff', 0.07)); grad.addColorStop(1, mix(col, '#2a0d00', 0.08));
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  return { c, g, dark: mix(col, '#1a0800', 0.62), light: mix(col, '#fff3d8', 0.55), bare: ['pine', 'walnut', 'teak'].includes(name) };
}
const isDark = (name) => { const c = new THREE.Color(PAINT[name]).convertLinearToSRGB(); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 < 0.42; };

// Each era paints a motif on the wood. draw(g, w, h, colour name, i, isEnd) where i picks a variant.
// glow(g) strokes also light up in the dark (cosmic only).
const MOTIF = {
  vintage: null,
  deco(g, w, h, name, i, end) {
    const ink = name === 'gold' ? PAINT.lacquer : '#f0c257'; g.strokeStyle = g.fillStyle = ink; g.lineWidth = 4;
    g.strokeRect(11, 11, w - 22, h - 22);
    if (end) { for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; g.beginPath(); g.moveTo(w / 2, h - 14); g.lineTo(w / 2 + Math.cos(a) * w * 0.4, h - 14 + Math.sin(a) * h * 0.72); g.stroke(); } g.beginPath(); g.arc(w / 2, h - 14, 24, Math.PI, 0); g.fill(); return; }
    if (i % 3 === 0) for (let x = 60; x < w - 40; x += h * 0.9) for (const r of [0.2, 0.38, 0.56, 0.74]) { g.beginPath(); g.arc(x + 30, h - 13, h * r, Math.PI, 0); g.stroke(); }
    if (i % 3 === 1) for (const d of [0, 16, 32]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * (70 + d), 13); g.lineTo(w / 2 + s * (120 + d), h / 2); g.lineTo(w / 2 + s * (70 + d), h - 13); g.stroke(); }
    if (i % 3 === 2) { g.lineWidth = 3; for (const y of [0.3, 0.42, 0.58, 0.7]) { g.beginPath(); g.moveTo(11, h * y); g.lineTo(w - 11, h * y); g.stroke(); } g.beginPath(); g.moveTo(w / 2, 24); g.lineTo(w / 2 + 62, h / 2); g.lineTo(w / 2, h - 24); g.lineTo(w / 2 - 62, h / 2); g.fill(); }
  },
  jazz(g, w, h, name, i, end, glow) {
    const ink = name === 'gold' || name === 'cream' ? PAINT.purple : '#f3c65a'; g.strokeStyle = g.fillStyle = ink; g.lineWidth = 5; g.lineCap = 'round';
    const curl = (x, y, r, d) => { g.beginPath(); for (let k = 0; k <= 26; k++) { const t = (k / 26) * 8.2, q = r * (1 - k / 30); g.lineTo(x + Math.cos(t) * q * d, y - Math.sin(t) * q); } g.stroke(); };
    const lily = (x, y, s) => { g.beginPath(); g.moveTo(x, y - 34 * s); g.bezierCurveTo(x + 22 * s, y - 8 * s, x + 8 * s, y + 4 * s, x + 7 * s, y + 10 * s); g.lineTo(x - 7 * s, y + 10 * s); g.bezierCurveTo(x - 8 * s, y + 4 * s, x - 22 * s, y - 8 * s, x, y - 34 * s); g.fill(); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + 9 * s * d, y + 10 * s); g.bezierCurveTo(x + 10 * s * d, y - 20 * s, x + 40 * s * d, y - 26 * s, x + 36 * s * d, y - 1 * s); g.bezierCurveTo(x + 30 * s * d, y - 12 * s, x + 20 * s * d, y - 6 * s, x + 18 * s * d, y + 10 * s); g.fill(); } g.fillRect(x - 22 * s, y + 12 * s, 44 * s, 6 * s); g.beginPath(); g.moveTo(x - 9 * s, y + 21 * s); g.lineTo(x + 9 * s, y + 21 * s); g.lineTo(x, y + 37 * s); g.fill(); };
    const note = (x, y, s, two) => { for (const k of two ? [0, 34 * s] : [0]) { g.beginPath(); g.ellipse(x + k, y, 11 * s, 8 * s, -0.4, 0, 7); g.fill(); g.fillRect(x + k + 8 * s, y - 46 * s, 4 * s, 46 * s); } two ? g.fillRect(x + 8 * s, y - 50 * s, 38 * s, 9 * s) : (g.beginPath(), g.moveTo(x + 10 * s, y - 46 * s), g.quadraticCurveTo(x + 36 * s, y - 30 * s, x + 22 * s, y - 10 * s), g.stroke()); };
    if (name === 'lacquer') return glow((q) => { // neon, bent by hand
      const tube = (col, draw) => { q.strokeStyle = col; q.lineWidth = 7; q.lineCap = q.lineJoin = 'round'; q.beginPath(); draw(); q.stroke(); };
      if (end) { tube('#ff5d8f', () => q.arc(w / 2, h / 2, 52, 0, 6.29)); tube('#ffd05a', () => { q.ellipse(w / 2 - 11, h / 2 + 22, 11, 8, -0.4, 0, 6.29); q.moveTo(w / 2, h / 2 + 20); q.lineTo(w / 2, h / 2 - 32); q.quadraticCurveTo(w / 2 + 6, h / 2 - 14, w / 2 + 24, h / 2 - 8); }); return; }
      tube('#ff5d8f', () => { for (let x = 34; x <= w - 34; x += 6) q.lineTo(x, h / 2 + Math.sin(x * 0.027) * 40); }); tube('#ffd05a', () => { for (let x = 34; x <= w - 34; x += 6) q.lineTo(x, h / 2 - Math.sin(x * 0.027) * 40); });
    });
    if (end) { // records for half the blocks, a lily for the rest
      if (i % 2) return lily(w / 2, h / 2, 1.6);
      g.fillStyle = PAINT.lacquer; g.beginPath(); g.arc(w / 2, h / 2, 66, 0, 7); g.fill(); g.strokeStyle = '#5b5866'; g.lineWidth = 1.5; for (const r of [58, 51, 44, 37]) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); }
      g.fillStyle = name === 'gold' ? PAINT.ruby : PAINT.gold; g.beginPath(); g.arc(w / 2, h / 2, 26, 0, 7); g.fill(); g.fillStyle = PAINT.lacquer; g.beginPath(); g.arc(w / 2, h / 2, 5, 0, 7); g.fill(); return;
    }
    if (name === 'cream') { // piano keys
      g.fillStyle = PAINT.lacquer; g.fillRect(0, 0, w, 14); for (let k = 0; k * 48 < w; k++) { g.fillRect(k * 48 - 1.5, 0, 3, h); if (![2, 6].includes(k % 7)) { g.beginPath(); g.roundRect(k * 48 + 34, 0, 28, h * 0.62, [0, 0, 5, 5]); g.fill(); } } return;
    }
    if (name === 'emerald' || name === 'teal') { // louvred shutters, in pairs
      for (let k = 0; k < 4; k++) { const x = 18 + k * 186; g.fillStyle = 'rgba(4,26,24,.55)'; g.beginPath(); g.roundRect(x, 16, 174, h - 32, 6); g.fill(); for (let y = 25; y < h - 30; y += 15) { g.fillStyle = name === 'teal' ? '#4fb3a6' : '#4aa67d'; g.fillRect(x + 11, y, 152, 8); } g.fillStyle = '#f3c65a'; g.beginPath(); g.arc(x + (k % 2 ? 10 : 164), h / 2, 6, 0, 7); g.fill(); } return;
    }
    if (name === 'purple') { // iron-lace balcony rail
      g.fillRect(0, 17, w, 7); g.fillRect(0, h - 24, w, 7); for (let x = 64; x < w; x += 128) { curl(x - 30, h / 2 - 8, 27, 1); curl(x + 30, h / 2 - 8, 27, -1); g.beginPath(); g.moveTo(x - 30, h - 26); g.quadraticCurveTo(x, h / 2 + 12, x + 30, h - 26); g.stroke(); g.beginPath(); g.arc(x, h / 2 + 2, 6, 0, 7); g.fill(); g.fillRect(x - 66, 22, 5, h - 44); } return;
    }
    if (name === 'copper') { // carnival diamonds
      const c = [PAINT.purple, '#1f9a5e', PAINT.gold]; for (let k = -1; k < 13; k++) for (const r of [0, 1]) { const x = k * 64 + r * 32, y = h / 2 + (r ? 0 : 0); g.fillStyle = c[(k * 2 + r + 6) % 3]; g.beginPath(); g.moveTo(x, y - (r ? 34 : 62)); g.lineTo(x + (r ? 16 : 32), y); g.lineTo(x, y + (r ? 34 : 62)); g.lineTo(x - (r ? 16 : 32), y); g.fill(); } return;
    }
    if (name === 'gold') { for (let k = 0; k < 6; k++) lily(66 + k * 128, h / 2 - 2, k % 2 ? 0.95 : 1.4); return; }
    g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(14, 38 + k * 21); g.lineTo(w - 14, 38 + k * 21); g.stroke(); } // a few bars of a tune
    [[70, 101, 0], [170, 80, 1], [300, 122, 0], [390, 90, 1], [520, 101, 1], [650, 80, 0]].forEach(([x, y, two]) => note(x, y, 1.12, two));
  },
  midcentury(g, w, h, name, i, end) {
    if (['walnut', 'teak'].includes(name) && !end) return; // let good timber be
    const a = isDark(name) ? PAINT.cream : PAINT.walnut, b = name === 'mustard' ? PAINT.teal : PAINT.mustard;
    const star = (x, y, r) => { g.strokeStyle = a; g.lineWidth = 4; for (let k = 0; k < 8; k++) { const t = (k / 8) * 6.283, q = k % 2 ? r * 0.55 : r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); g.stroke(); g.fillStyle = b; g.beginPath(); g.arc(x + Math.cos(t) * q, y + Math.sin(t) * q, 5, 0, 7); g.fill(); } };
    if (end) return star(w / 2, h / 2, h * 0.36);
    if (i % 2) for (let x = 90; x < w; x += 195) star(x, h / 2, h * 0.33);
    else for (let x = 40, k = 0; x < w; x += 130, k++) { g.fillStyle = k % 2 ? a : b; g.beginPath(); g.moveTo(x, h * 0.75); g.quadraticCurveTo(x + 35, h * 0.05, x + 88, h * 0.72); g.quadraticCurveTo(x + 40, h * 0.42, x, h * 0.75); g.fill(); }
  },
  // Stained-glass pebbles set in plaster, and the painted stripes of a shell.
  organic(g, w, h, name, i, end) {
    const glass = ['#e8412c', '#f8a01c', '#f8d21c', '#46b535', '#1c8fe0', '#2456b8', '#8a4fc0', '#22b5a5', '#f0719a'];
    if (name === 'cream' || i % 3 === 0) {
      const plaster = name === 'cream' ? '#f4e6cb' : mix(PAINT[name], '#fff0d8', 0.72); g.fillStyle = plaster; g.fillRect(0, 0, w, h); const put = [];
      for (let k = 0; k < 900; k++) { const x = rnd(8, w - 8), y = rnd(8, h - 8), r = rnd(7, k < 90 ? 27 : 13); if (y < r || y > h - r || put.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 3)) continue; put.push([x, y, r]); g.save(); g.translate(x, y); g.rotate(rnd(3)); g.fillStyle = glass[Math.floor(rnd(9))]; g.beginPath(); g.ellipse(0, 0, r, r * rnd(0.72, 1), 0, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#00000038'; g.stroke(); g.fillStyle = '#ffffff70'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.35, r * 0.32, r * 0.16, -0.5, 0, 7); g.fill(); g.restore(); }
    } else if (i % 3 === 1) {
      g.strokeStyle = mix(PAINT[name], '#fff4dc', 0.75); g.lineCap = 'round';
      for (let x = end ? 30 : 40, k = 0; x < w; x += 62, k++) { g.lineWidth = 12 + (k % 3) * 9; g.beginPath(); g.moveTo(x, -10); g.bezierCurveTo(x + 46, h * 0.3, x - 40, h * 0.65, x + 18, h + 10); g.stroke(); }
    } else if (end) { g.strokeStyle = PAINT.cream; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); for (let a = 0; a < 15; a += 0.15) g.lineTo(w / 2 + Math.cos(a) * a * 4.6, h / 2 + Math.sin(a) * a * 3.9); g.stroke(); }
    else for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? mix(PAINT[name], '#ffffff', 0.55) : mix(PAINT[name], '#30100a', 0.35); g.lineWidth = 9; g.beginPath(); for (let x = -5; x < w + 10; x += 8) g.lineTo(x, h * (0.14 + k * 0.18) + Math.sin(x * 0.017 + k * 0.7) * 13); g.stroke(); }
  },
  memphis(g, w, h, name, i, end) {
    const line = isDark(name) ? PAINT.cream : PAINT.ink, pal = ['pink', 'aqua', 'yellow', 'tomato', 'purple'].filter((c) => c !== name).map((c) => PAINT[c]);
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = line; const n = end ? 1 : 3;
    if (i % 4 === 0) for (let k = 0; k < 14 * n; k++) { const x = rnd(w), y = rnd(h); g.lineWidth = 6; g.save(); g.translate(x, y); g.rotate(rnd(6)); g.beginPath(); g.moveTo(-18, 0); g.lineTo(-7, -9); g.lineTo(5, 7); g.lineTo(17, -3); g.stroke(); g.restore(); }
    if (i % 4 === 1) for (let k = 0; k < 24 * n; k++) { g.fillStyle = [...pal, line][k % (pal.length + 1)]; g.save(); g.translate(rnd(w), rnd(h)); g.rotate(rnd(6)); g.beginPath(); g.moveTo(-12, -6); g.lineTo(6, -12); g.lineTo(13, 5); g.lineTo(-3, 11); g.fill(); g.restore(); }
    if (i % 4 === 2) { g.lineWidth = 3; for (let x = 0; x < w; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = pal[0]; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(w * (k + 0.5) / n, h / 2, 38, 0, 7); g.fill(); } }
    if (i % 4 === 3) { g.lineWidth = 13; g.strokeStyle = pal[1]; g.beginPath(); for (let x = -10; x < w + 20; x += 6) g.lineTo(x, h / 2 + Math.asin(Math.sin(x * 0.06)) * 24); g.stroke(); g.fillStyle = line; for (let k = 0; k < 6 * n; k++) { g.beginPath(); g.arc((k + 0.5) * (w / (6 * n)), k % 2 ? 22 : h - 22, 7, 0, 7); g.fill(); } }
  },
  cosmic(g, w, h, name, i, end, glow) {
    const c = { indigo: '#53f0ff', gold: '#fff0a8', magenta: '#ffd35c', copper: '#8ff7e4', emerald: '#ffe27a', lacquer: '#ff6ac1', purple: '#6ff5ff', aqua: '#fff2b0' }[name];
    glow((q) => {
      q.strokeStyle = q.fillStyle = c; q.lineWidth = 6; q.lineJoin = 'miter';
      if (end) { for (const r of [0.42, 0.27]) { q.beginPath(); q.moveTo(w / 2, h / 2 - h * r); q.lineTo(w / 2 + w * r * 0.8, h / 2); q.lineTo(w / 2, h / 2 + h * r); q.lineTo(w / 2 - w * r * 0.8, h / 2); q.closePath(); q.stroke(); } q.beginPath(); q.arc(w / 2, h / 2, 11, 0, 7); q.fill(); return; }
      if (i % 3 === 0) for (const o of [0.34, 0.5, 0.66]) { q.beginPath(); for (let x = -20, k = 0; x < w + 60; x += 38, k++) q.lineTo(x, h * o + (k % 2 ? 24 : -24)); q.stroke(); }
      if (i % 3 === 1) for (let x = 48; x < w; x += 96) { for (const r of [34, 19]) { q.beginPath(); q.moveTo(x, h / 2 - r * 1.5); q.lineTo(x + r, h / 2); q.lineTo(x, h / 2 + r * 1.5); q.lineTo(x - r, h / 2); q.closePath(); q.stroke(); } q.beginPath(); q.arc(x + 48, h / 2, 7, 0, 7); q.fill(); }
      if (i % 3 === 2) for (let x = 0, k = 0; x < w; x += 64, k++) { if (k % 2) for (const y of [0.22, 0.4, 0.6, 0.78]) q.fillRect(x + 8, h * y - 5, 48, 10); else { q.beginPath(); q.moveTo(x + 32, h * 0.18); q.lineTo(x + 56, h * 0.82); q.lineTo(x + 8, h * 0.82); q.closePath(); q.stroke(); } }
    });
  },
};
const FINISH = { vintage: { grain: 0.95, rough: 0.9 }, deco: { grain: 0.34, rough: 0.24 }, jazz: { grain: 0.42, rough: 0.36 }, midcentury: { grain: 0.7, rough: 0.5 }, organic: { grain: 0.5, rough: 0.28 }, memphis: { grain: 0.5, rough: 0.34 }, cosmic: { grain: 0.45, rough: 0.3 } };

/** Returns { c, glow } canvases for one face. */
function face(style, name, i, end) {
  const [w, h] = end ? [256, 156] : [768, 160], old = style === 'vintage', t = base(w, h, name, old), f = FINISH[style];
  (end ? endGrain : longGrain)(t.g, w, h, t.dark, t.light, t.bare ? 1 : f.grain);
  let lit = null;
  const glow = (fn) => { fn(t.g); lit = canvas(w, h); const q = lit.getContext('2d'); q.fillRect(0, 0, w, h); q.filter = 'blur(5px)'; fn(q); q.filter = 'none'; fn(q); };
  t.g.globalAlpha = 0.93; MOTIF[style]?.(t.g, w, h, name, i, end, glow); t.g.globalAlpha = 1;
  if (old) { wear(t.g, w, h, end ? 90 : 200); weather(t.g, w, h, t.bare ? 0.5 : i % 2 ? 1.25 : 0.8); }
  else if (MOTIF[style] && !lit) longGrain(t.g, w, h, t.dark, t.light, f.grain * 0.4); // grain shows through the paint
  t.g.strokeStyle = t.dark; t.g.globalAlpha = 0.3; t.g.lineWidth = 7; t.g.strokeRect(0, 0, w, h); // so neighbours read apart
  return { c: t.c, glow: lit };
}
/** A nursery picture block: bare timber, a painted frame and a picture or letter in it. */
function pictureFace(name, worn, draw) {
  const [w, h] = [256, 156], t = base(w, h, 'pine', worn), g = t.g, paint = worn ? fade(PAINT[name]) : PAINT[name];
  endGrain(g, w, h, t.dark, t.light, 0.7);
  g.lineWidth = 13; g.strokeStyle = paint; g.beginPath(); g.roundRect(17, 15, w - 34, h - 30, 16); g.stroke();
  if (worn) g.filter = 'saturate(.72) brightness(1.04)'; draw(g, w, h); g.filter = 'none'; if (worn) { wear(g, w, h, 80); weather(g, w, h, 0.55); } return { c: t.c };
}

/** Material pairs [ends, sides] for every kind of block in a level. */
export function makeBlockMaterials(level, renderer, foodIcons) {
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const style = level.style, vintage = style === 'vintage';
  const mat = ({ c, glow }) => {
    const map = tex(c), m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: FINISH[style].rough });
    if (glow) { m.emissiveMap = tex(glow); m.emissive.set('#ffffff'); m.emissiveIntensity = 1.1; } return m;
  };
  const plain = [], frames = level.paints.filter((n) => !['pine', 'walnut', 'cream', 'teak', 'yellow'].includes(n));
  level.paints.forEach((color, i) => { for (const v of vintage ? [0, 1] : [i]) plain.push({ color, mats: [mat(face(style, color, v, true)), mat(face(style, color, v, false))] }); });
  const side = (n) => plain.find((p) => p.color === n).mats[1];
  const letters = !vintage ? [] : [...'TIMBASLR'].map((ch, i) => { const n = frames[i % frames.length]; return { color: n, mats: [mat(pictureFace(n, true, (g, w, h) => {
    g.fillStyle = fade(PAINT[n]); g.font = '104px Chango, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 6);
  })), side(n)] }; });
  const food = Object.fromEntries(Object.entries(foodIcons).map(([f, img], i) => { const n = frames[(i + 1) % frames.length]; return [f, { color: n, food: f, mats: [mat(pictureFace(n, vintage, (g, w, h) => g.drawImage(img, w / 2 - 60, h / 2 - 60, 120, 120))), side(n)] }]; }));
  return { plain, letters, food };
}

const OLD = () => Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, fade(v)]));
/** The round floor under the tower: a rug, an inlaid lobby floor, a plank stage. */
export function floorMaterial(level) {
  const S = 1024, c = canvas(S, S), g = c.getContext('2d'), P = level.paints.map((n) => PAINT[n]), R = S / 2;
  g.fillStyle = PAINT[level.trim]; g.fillRect(0, 0, S, S);
  const wedge = (q, n, r0, r1, col, skip = 1) => { for (let k = 0; k < n; k += skip) { q.fillStyle = col(k); q.beginPath(); q.arc(0, 0, r1, (k / n) * 6.2832, ((k + 1) / n) * 6.2832); q.arc(0, 0, r0, ((k + 1) / n) * 6.2832, (k / n) * 6.2832, true); q.fill(); } };
  const ring = (q, r, w, col) => { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); };
  g.save(); g.translate(R, R);
  if (level.style === 'vintage') { const PAINT = OLD(); g.fillStyle = PAINT.pine; g.fillRect(-R, -R, S, S); wedge(g, 24, 430, 500, (k) => fade(P[k % 9])); ring(g, 420, 12, PAINT.tomato); wedge(g, 12, 0, 300, (k) => (k % 2 ? PAINT.yellow : PAINT.coral)); ring(g, 306, 14, PAINT.blue); }
  if (level.style === 'deco') { g.fillStyle = PAINT.cream; g.fillRect(-R, -R, S, S); wedge(g, 32, 0, 490, () => PAINT.lacquer, 2); ring(g, 480, 26, PAINT.gold); ring(g, 330, 16, PAINT.gold); wedge(g, 16, 0, 320, (k) => (k % 2 ? PAINT.emerald : PAINT.teal)); for (const r of [240, 160]) ring(g, r, 7, PAINT.gold); }
  if (level.style === 'jazz') { // the little hexagon tiles of an old bar room, a flower every so often
    const s = 17, dx = s * 1.732, dy = s * 1.5; g.fillStyle = '#4b423c'; g.fillRect(-R, -R, S, S);
    for (let r = -24; r <= 24; r++) for (let q = -20; q <= 20; q++) {
      const x = (q + (r & 1) / 2) * dx, y = r * dy, far = Math.hypot(x, y); if (far > R + s) continue;
      // Axial coordinates on a lattice of seven: one tile in seven is a flower's heart.
      const a = q - (r - (r & 1)) / 2, heart = (((a + 3 * r) % 7) + 7) % 7 === 0; g.fillStyle = far > 452 ? PAINT.lacquer : far > 418 ? PAINT.gold : far > 384 ? PAINT.purple : heart ? '#2c2733' : ['#eadfca', '#e2d5bd', '#f0e7d5'][(q * q + r * 3 + 90) % 3];
      g.beginPath(); for (let k = 0; k < 6; k++) { const t = (k + 0.5) * 1.0472; g.lineTo(x + Math.cos(t) * (s - 1.6), y + Math.sin(t) * (s - 1.6)); } g.fill();
    }
  }
  if (level.style === 'midcentury') { g.fillStyle = PAINT.cream; g.fillRect(-R, -R, S, S); ring(g, 440, 100, PAINT.mustard); ring(g, 345, 70, PAINT.rust); ring(g, 275, 50, PAINT.teal); wedge(g, 16, 60, 230, () => PAINT.olive, 2); }
  if (level.style === 'organic') { g.fillStyle = '#efe0c2'; g.fillRect(-R, -R, S, S); for (let k = 0; k < 620; k++) { const a = k * 2.39996, r = Math.sqrt(k / 620) * 488; g.fillStyle = ['#e8412c', '#f8a01c', '#f8d21c', '#46b535', '#1c8fe0', '#8a4fc0', '#22b5a5', '#f0719a'][Math.floor((a / 0.7854 + r / 90) % 8)]; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 9 + r / 90, 7 + r / 110, a, 0, 7); g.fill(); } }
  if (level.style === 'memphis') { g.fillStyle = PAINT.cream; g.fillRect(-R, -R, S, S); for (let k = 0; k < 190; k++) { const a = rnd(6.28), r = Math.sqrt(Math.random()) * 440; g.save(); g.rotate(a); g.translate(r, 0); g.rotate(rnd(6)); g.fillStyle = g.strokeStyle = [PAINT.ink, PAINT.pink, PAINT.aqua, PAINT.yellow, PAINT.purple][k % 5]; if (k % 3) { g.beginPath(); g.moveTo(-14, -7); g.lineTo(9, -14); g.lineTo(15, 8); g.lineTo(-5, 13); g.fill(); } else { g.lineWidth = 7; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-8, -11); g.lineTo(6, 9); g.lineTo(20, -4); g.stroke(); } g.restore(); } wedge(g, 40, 455, 512, (k) => (k % 2 ? PAINT.ink : PAINT.yellow)); }
  if (level.style === 'cosmic') { // a plain plank stage, scuffed by dancing feet
    const wood = ['#a8683a', '#9c5e33', '#b27343', '#935630']; for (let k = 0; k < 11; k++) {
      const y = -R + k * 94, cut = rnd(-260, 260); g.fillStyle = wood[(k * 3) % 4]; g.fillRect(-R, y, R + cut, 94); g.fillStyle = wood[(k * 3 + 1) % 4]; g.fillRect(cut, y, R - cut, 94);
      g.fillStyle = 'rgba(35,14,4,.6)'; g.fillRect(-R, y, S, 5); g.fillRect(cut - 2, y, 4, 94); for (const x of [cut - 16, cut + 16]) for (const n of [24, 72]) { g.beginPath(); g.arc(x, y + n, 4.5, 0, 7); g.fill(); }
    }
    const worn = g.createRadialGradient(0, 0, 120, 0, 0, 470); worn.addColorStop(0, 'rgba(255,226,180,.2)'); worn.addColorStop(1, 'rgba(255,226,180,0)'); g.fillStyle = worn; g.fillRect(-R, -R, S, S); ring(g, 498, 28, '#5e3018');
  }
  g.translate(-R, -R); longGrain(g, S, S, '#2a0f00', '#fff3d8', ['deco', 'jazz'].includes(level.style) ? 0.12 : 0.3); if (level.style === 'vintage') weather(g, S, S, 0.5); g.restore();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: level.style === 'cosmic' ? 0.85 : 0.55 });
}

/** Board-marked concrete: plank lines, tie holes, water stains and pitting. */
function concreteMap(shade, slab) {
  const S = 512, c = canvas(S, S), g = c.getContext('2d'); g.fillStyle = shade; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = rnd(S), y = rnd(S), r = rnd(30, 130), m = g.createRadialGradient(x, y, 0, x, y, r), k = i % 2 ? '255,252,244' : '70,68,64'; m.addColorStop(0, `rgba(${k},.10)`); m.addColorStop(1, `rgba(${k},0)`); g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (!slab) for (let y = 0; y < S; y += 32) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,252,244' : '60,58,54'},${rnd(0.02, 0.09)})`; g.fillRect(0, y, S, 32); g.fillStyle = 'rgba(50,48,44,.26)'; g.fillRect(0, y, S, 1.6); }
  if (!slab) for (let i = 0; i < 16; i++) { const x = rnd(S), w = rnd(4, 26), h = rnd(80, 380), m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(62,58,50,.2)'); m.addColorStop(1, 'rgba(62,58,50,0)'); g.fillStyle = m; g.fillRect(x, 0, w, h); }
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? `rgba(45,43,40,${rnd(0.08, 0.35)})` : 'rgba(255,253,246,.2)'; g.beginPath(); g.arc(rnd(S), rnd(S), rnd(0.5, i % 40 ? 1.5 : 3.6), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(45,43,40,.55)'; if (!slab) for (const x of [128, 384]) for (const y of [112, 368]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  if (slab) { g.strokeStyle = 'rgba(50,48,44,.5)'; g.lineWidth = 4; g.strokeRect(0, 0, S, S); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** A poured concrete floor in square slabs, for the big ground disc. */
export function concreteGround(shade) { const map = concreteMap(shade, true); map.repeat.set(20, 20); return new THREE.MeshStandardMaterial({ map, roughness: 0.95 }); }

/** One material per colour for animals, scenery and props, sharing a single pale grain. 'glow:#hex' gives a light, 'gloss:#hex' a lacquer. */
let grainMap, aged = false; const toyCache = {};
/** Toys made while this is on come out faded and flaking. Set per level, before its props are built. */
export const ageToys = (on) => { aged = on; };
export const isAged = () => aged;
/** A named or hex colour as it looks on this level's toys. */
export const worn = (name) => (aged ? fade(PAINT[name] || name) : PAINT[name] || name);
/** One material for any number of colours, which ride on the vertices. */
export const tinted = () => { const m = toyMat('#ffffff'); return (toyCache[aged ? 'tint old' : 'tint'] ??= new THREE.MeshStandardMaterial({ map: aged ? toyMat('#fefefe').map : m.map, roughness: aged ? 0.92 : 0.58, vertexColors: true })); };
/** Extra surfaces by prefix, such as 'siding:#a2492f'. street.js fills this in. */
export const PAINTERS = {};
export function toyMat(color) {
  const [kind, spec] = color.split(':'); if (PAINTERS[kind]) return (toyCache[color] ??= PAINTERS[kind](spec));
  if (!grainMap) {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); longGrain(g, 256, 256, '#7a5a40', '#ffffff', 0.5);
    grainMap = new THREE.CanvasTexture(c); grainMap.colorSpace = THREE.SRGBColorSpace; grainMap.wrapS = grainMap.wrapT = THREE.RepeatWrapping;
  }
  if (color.startsWith('glow:')) return (toyCache[color] ??= new THREE.MeshBasicMaterial({ color: color.slice(5) }));
  if (color.startsWith('enamel:')) return (toyCache[color] ??= new THREE.MeshStandardMaterial({ color: color.slice(7), roughness: 0.22 })); // wet eyes and noses
  if (color.startsWith('gloss:')) return (toyCache[color] ??= new THREE.MeshStandardMaterial({ color: color.slice(6), roughness: 0.08, metalness: 0.25 })); // lacquer, for sunglasses
  if (color.startsWith('concrete:')) return (toyCache[color] ??= new THREE.MeshStandardMaterial({ map: concreteMap(color.slice(9)), roughness: 0.95 }));
  const hex = PAINT[color] || color;
  if (aged) return (toyCache[`old ${hex}`] ??= (() => {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = fade(hex); g.fillRect(0, 0, 256, 256); longGrain(g, 256, 256, mix(fade(hex), '#1a0800', 0.6), '#fff3d8', 0.55); if (!['#1c1210', '#fffaf0'].includes(hex)) weather(g, 256, 256, 0.62);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map, roughness: 0.92 });
  })());
  return (toyCache[hex] ??= new THREE.MeshStandardMaterial({ color: hex, map: grainMap, roughness: 0.6 }));
}
