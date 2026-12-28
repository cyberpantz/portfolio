// Frenchmen Street after dark, painted: peeling clapboard, stucco worn through to brick, lamplit glass, iron lace, brick sidewalks and patched asphalt.
import * as THREE from 'three';
import { PAINTERS, canvas, rnd, mix } from './textures.js';

const sheet = (w, h, draw, repeat) => { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; };
const matte = (map, roughness = 0.88) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness });
/** Draw at every wrapped position, so a tile has no visible edge. */
const wrap = (S, x, y, r, draw) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) draw(x + a, y + b); };
const smudge = (g, x, y, r, rgb, a) => { const m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, `rgba(${rgb},${a})`); m.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2); };
/** A ragged outline, as a flake of paint or plaster leaves behind. */
const ragged = (g, x, y, rx, ry, n = 16) => { g.beginPath(); for (let i = 0; i < n; i++) { const t = (i / n) * 6.283, q = rnd(0.62, 1.12); g.lineTo(x + Math.cos(t) * rx * q, y + Math.sin(t) * ry * q); } g.closePath(); };
const drips = (g, w, h, n, rgb = '30,18,12') => { for (let i = 0; i < n; i++) { const x = rnd(w), y = rnd(-h * 0.1, h * 0.75), l = rnd(h * 0.08, h * 0.35), m = g.createLinearGradient(0, y, 0, y + l); m.addColorStop(0, `rgba(${rgb},${rnd(0.08, 0.24)})`); m.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = m; g.fillRect(x, y, rnd(2, 12), l); } };
const courses = (g, x, y, w, h, bh, tones, mortar) => { g.fillStyle = mortar; g.fillRect(x, y, w, h); const bw = bh * 2.3; for (let r = 0; r * bh < h; r++) for (let k = -1; k * bw < w; k++) { g.fillStyle = tones[Math.floor(rnd(tones.length))]; g.fillRect(x + k * bw + (r % 2) * bw * 0.5 + 1.2, y + r * bh + 1.2, bw - 2.4, bh - 2.4); } };

/** Overlapping boards, painted many times and flaking where the weather gets in. */
PAINTERS.siding = (hex) => matte(sheet(1024, 1024, (g, w, h) => {
  const n = 25, b = h / n;
  for (let i = 0; i < n; i++) {
    const y = i * b, m = g.createLinearGradient(0, y, 0, y + b), c = mix(hex, i % 2 ? '#ffffff' : '#20101c', rnd(0.02, 0.1)); m.addColorStop(0, mix(c, '#000000', 0.42)); m.addColorStop(0.16, c); m.addColorStop(0.86, mix(c, '#fff0d8', 0.13)); m.addColorStop(1, mix(c, '#fff6e6', 0.3)); g.fillStyle = m; g.fillRect(0, y, w, b + 1);
    g.fillStyle = 'rgba(8,4,10,.62)'; g.fillRect(0, y, w, 3.4); for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(10,6,10,.5)'; g.fillRect(rnd(w), y + 3, 2, b - 3); }
    for (let k = 0; k < 16; k++) { g.strokeStyle = k % 2 ? 'rgba(0,0,0,.09)' : 'rgba(255,240,220,.1)'; g.lineWidth = 1; g.beginPath(); const q = y + rnd(4, b), x = rnd(w); g.moveTo(x, q); g.lineTo(x + rnd(60, 320), q + rnd(-1, 1)); g.stroke(); }
    for (let k = 0; k < (Math.random() < 0.72 ? 3 : 9); k++) { const x = rnd(w), rx = rnd(5, 46), ry = rnd(2, b * 0.36), q = y + (Math.random() < 0.7 ? b - ry * 0.7 : rnd(6, b - 4)); g.fillStyle = 'rgba(12,6,8,.5)'; ragged(g, x - 1.5, q - 1.5, rx, ry); g.fill(); g.fillStyle = ['#a08e78', '#8c7a68', mix(hex, '#efe6d2', 0.62), '#b6a48a'][k % 4]; ragged(g, x, q, rx * 0.95, ry * 0.9); g.fill(); }
  }
  drips(g, w, h, 26); for (let i = 0; i < 10; i++) smudge(g, rnd(w), h - rnd(120), rnd(80, 240), '24,30,20', 0.28);
}));
/** Lime plaster over soft red brick. The plaster has let go in places, mostly low down where the damp climbs. */
PAINTERS.stucco = (hex) => matte(sheet(1024, 1024, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) smudge(g, rnd(w), rnd(h), rnd(40, 200), i % 2 ? '255,238,214' : '30,14,24', 0.13); for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(255,245,230,.11)' : 'rgba(10,4,10,.12)'; g.fillRect(rnd(w), rnd(h), rnd(1, 3), rnd(1, 3)); }
  for (let i = 0; i < 15; i++) { const low = i < 9, x = rnd(w), y = low ? h - rnd(0, 230) : rnd(h * 0.75), rx = rnd(26, low ? 120 : 62), ry = rnd(16, low ? 82 : 40); g.fillStyle = 'rgba(8,2,6,.55)'; ragged(g, x - 4, y - 5, rx, ry, 22); g.fill(); g.save(); ragged(g, x, y, rx * 0.96, ry * 0.94, 22); g.clip(); courses(g, x - rx * 1.2, y - ry * 1.2, rx * 2.5, ry * 2.5, 15, ['#9a4a36', '#a9573e', '#87402f', '#b4664a'], '#7d6a5c'); g.restore(); }
  g.lineCap = 'round'; for (let i = 0; i < 20; i++) { let x = rnd(w), y = rnd(h), a = rnd(6); g.strokeStyle = 'rgba(14,6,12,.55)'; g.lineWidth = rnd(1, 2.4); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += rnd(-0.6, 0.6); x += Math.cos(a) * 17; y += Math.sin(a) * 17; g.lineTo(x, y); } g.stroke(); }
  drips(g, w, h, 40);
}));
/** Painted brick, the paint thin on the faces. */
PAINTERS.brick = (hex) => matte(sheet(1024, 1024, (g, w, h) => { courses(g, 0, 0, w, h, 24, [hex, mix(hex, '#ffffff', 0.07), mix(hex, '#000000', 0.16), mix(hex, '#b4664a', 0.16)], mix(hex, '#000000', 0.5)); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(176,96,70,.38)'; ragged(g, rnd(w), rnd(h), rnd(4, 26), rnd(3, 9)); g.fill(); } for (let i = 0; i < 40; i++) smudge(g, rnd(w), rnd(h), rnd(50, 190), '6,2,10', 0.22); drips(g, w, h, 30, '220,200,190'); }));
/** Louvred shutter with rails, a ring pull and iron straps. */
PAINTERS.shutter = (hex) => matte(sheet(128, 512, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h);
  for (const [a, b] of [[0.045, 0.47], [0.53, 0.955]]) { g.fillStyle = mix(hex, '#000000', 0.72); g.fillRect(17, h * a, w - 34, h * (b - a)); for (let y = h * a + 2; y < h * b - 6; y += 13) { const m = g.createLinearGradient(0, y, 0, y + 10); m.addColorStop(0, mix(hex, '#fff2d6', 0.34)); m.addColorStop(1, mix(hex, '#000000', 0.2)); g.fillStyle = m; g.fillRect(18, y, w - 36, 9); } g.fillStyle = mix(hex, '#ffffff', 0.14); g.fillRect(w / 2 - 3, h * a, 6, h * (b - a)); }
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); g.fillStyle = '#15121a'; for (const y of [0.12, 0.88]) { g.fillRect(0, h * y - 5, w * 0.6, 9); }
  for (let i = 0; i < 34; i++) { g.fillStyle = i % 2 ? '#b3a083' : mix(hex, '#f4ead4', 0.5); const e = Math.random() < 0.6; ragged(g, e ? (Math.random() < 0.5 ? rnd(12) : w - rnd(12)) : rnd(w), rnd(h), rnd(2, 6), rnd(2, 9), 9); g.fill(); }
}));
/** Standing-seam tin, rusting at the laps. */
PAINTERS.tin = (hex) => matte(sheet(512, 256, (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 3, 0, 2, h); } for (let i = 0; i < 46; i++) smudge(g, rnd(w), rnd(h), rnd(8, 50), i % 3 ? '150,74,34' : '10,10,20', 0.3); }), 0.6);

// ---- glass ----
const LEADS = ['#d8324a', '#f2b63c', '#2f9b6c', '#3f7fd0', '#8a4fc0', '#ffdf8a'];
/** Leaded, painted glass: a sunburst in a row of coloured lozenges. */
const leaded = (g, x, y, w, h, k = 0) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineWidth = Math.max(2, h * 0.035); g.strokeStyle = '#171019'; const cx = x + w / 2, cy = y + h * 1.02, n = 9;
  for (let r = 3; r > 0; r--) for (let i = 0; i < n; i++) { const a = Math.PI + (i / n) * Math.PI, b = Math.PI + ((i + 1) / n) * Math.PI, R = r * h * 0.42 * Math.max(1, w / h / 2.1); g.fillStyle = LEADS[(i * (r === 2 ? 2 : 1) + r + k) % 6]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a, b); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(cx, cy, h * 0.2, Math.PI, 0); g.fill(); g.stroke(); const s = g.createLinearGradient(x, y, x + w, y + h); s.addColorStop(0, 'rgba(255,255,255,.4)'); s.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x, y, w, h); g.restore();
};
/** Lamplight through old glass, with whoever is home. */
const room = (g, x, y, w, h) => { const m = g.createLinearGradient(0, y, 0, y + h); m.addColorStop(0, '#c9742c'); m.addColorStop(0.3, '#ffc25a'); m.addColorStop(0.62, '#f29a3c'); m.addColorStop(1, '#7a3a24'); g.fillStyle = m; g.fillRect(x, y, w, h); };
const drape = (g, x, y, w, h, hex) => { for (const d of [0, 1]) { for (let k = 0; k < 6; k++) { g.fillStyle = mix(hex, k % 2 ? '#ffffff' : '#4a1420', k % 2 ? 0.18 : 0.26); g.globalAlpha = 0.86; const a = d ? x + w - (k + 1) * w * 0.05 : x + k * w * 0.05; g.beginPath(); g.moveTo(a, y); g.lineTo(a + w * 0.052, y); g.quadraticCurveTo(a + (d ? w * 0.09 : -w * 0.02), y + h * 0.55, a + (d ? w * 0.05 : 0) + w * 0.01, y + h); g.lineTo(a - (d ? 0 : w * 0.03), y + h); g.closePath(); g.fill(); } } g.globalAlpha = 1; };
const sheen = (g, x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'screen'; for (const [o, t, a] of [[0.1, 0.2, 0.2], [0.42, 0.08, 0.15], [0.9, 0.26, 0.1]]) { g.fillStyle = `rgba(190,215,255,${a})`; g.beginPath(); g.moveTo(x + w * o, y); g.lineTo(x + w * (o + t), y); g.lineTo(x + w * (o + t) - h * 0.45, y + h); g.lineTo(x + w * o - h * 0.45, y + h); g.fill(); } g.restore(); };
const shade = '#3a1526';
const someone = (g, cx, base, s, hat) => { g.fillStyle = shade; g.beginPath(); g.ellipse(cx, base, s * 0.62, s * 0.75, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(cx, base - s * 0.92, s * 0.25, s * 0.31, 0, 0, 7); g.fill(); g.fillRect(cx - s * 0.09, base - s * 0.8, s * 0.18, s * 0.3); if (hat) { g.fillRect(cx - s * 0.42, base - s * 1.13, s * 0.84, s * 0.08); g.fillRect(cx - s * 0.24, base - s * 1.4, s * 0.48, s * 0.3); } };
const muntins = (g, x, y, w, h, cols, rows, hex = '#f3e7cf') => { const bar = (a, b, c, d) => { g.fillStyle = 'rgba(40,14,20,.5)'; g.fillRect(a + 2, b + 2, c, d); g.fillStyle = hex; g.fillRect(a, b, c, d); }; for (let i = 0; i <= cols; i++) bar(x + (i / cols) * w - 3.5, y, 7, h); for (let i = 0; i <= rows; i++) bar(x, y + (i / rows) * h - 3, w, 6); };
/** 'pane:lit-2', 'pane:dark-1', 'pane:door-0', 'pane:club'. */
PAINTERS.pane = (spec) => { const [kind, n = 0] = spec.split('-'), k = +n;
  if (kind === 'club') return new THREE.MeshBasicMaterial({ map: sheet(1024, 880, (g, w, h) => {
    room(g, 0, 0, w, h); for (const x of [0.16, 0.5, 0.84]) { g.strokeStyle = '#4a2020'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * x, h * 0.2); g.stroke(); smudge(g, w * x, h * 0.27, 190, '255,236,170', 0.85); g.fillStyle = '#7a1f34'; g.beginPath(); g.moveTo(w * x - 58, h * 0.27); g.quadraticCurveTo(w * x, h * 0.13, w * x + 58, h * 0.27); g.fill(); }
    for (const y of [0.4, 0.53]) { g.fillStyle = '#6b3422'; g.fillRect(w * 0.6, h * y, w * 0.36, 9); for (let i = 0; i < 13; i++) { const b = w * 0.61 + i * 27, t = 34 + ((i * 7) % 4) * 9; g.fillStyle = ['#4b8a52', '#b3402f', '#e8c15a', '#3b6fa8', '#7a3a78'][(i * 3 + (y > 0.45 ? 2 : 0)) % 5]; g.fillRect(b, h * y - t, 17, t); g.fillRect(b + 5, h * y - t - 13, 7, 14); } }
    someone(g, w * 0.13, h, 190, true); someone(g, w * 0.36, h, 165); someone(g, w * 0.58, h, 205, true); someone(g, w * 0.8, h, 175); someone(g, w * 0.96, h, 160, true);
    drape(g, 0, 0, w, h, '#8f2440'); g.textAlign = 'center'; const gold = g.createLinearGradient(0, h * 0.08, 0, h * 0.5); gold.addColorStop(0, '#fff3bf'); gold.addColorStop(0.5, '#f0b32e'); gold.addColorStop(1, '#a8650f');
    const arc = (text, cy, R, size, spread) => { g.font = `${size}px Chango, Georgia, serif`; [...text].forEach((ch, i, all) => { const a = (i - (all.length - 1) / 2) * spread; g.save(); g.translate(w / 2 + Math.sin(a) * R, cy - Math.cos(a) * R); g.rotate(a); g.lineWidth = size * 0.16; g.lineJoin = 'round'; g.strokeStyle = '#2c0f1c'; g.strokeText(ch, 0, 0); g.fillStyle = gold; g.fillText(ch, 0, 0); g.restore(); }); }; // gold leaf on the window
    arc('LIVE JAZZ', h * 1.18, h * 0.94, 118, 0.128); arc('EVERY NIGHT', h * 1.18, h * 0.77, 58, 0.078); muntins(g, 0, 0, w, h, 3, 1, '#2a1420'); sheen(g, 0, 0, w, h);
  }) });
  return new THREE.MeshBasicMaterial({ map: sheet(192, 640, (g, w, h) => {
    const top = kind === 'door' ? h * 0.2 : 0;
    if (kind === 'dark') { const m = g.createLinearGradient(0, 0, w, h); m.addColorStop(0, '#4f6796'); m.addColorStop(0.35, '#1d2745'); m.addColorStop(1, '#141426'); g.fillStyle = m; g.fillRect(0, 0, w, h); smudge(g, w * 0.7, h * (0.2 + k * 0.1), 60, '250,240,205', 0.5); smudge(g, w * 0.3, h * 0.86, 90, '255,150,70', 0.35); drape(g, 0, 0, w, h, '#4a5578'); } // moon and street caught in a dark pane
    else { room(g, 0, top, w, h - top); smudge(g, w * 0.5, h * 0.36, 120, '255,240,180', 0.75);
      if (k === 1) someone(g, w * 0.55, h * 0.98, 84, true); if (k === 2) { g.fillStyle = shade; g.fillRect(w * 0.34, h * 0.8, w * 0.32, h * 0.14); for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + i * 0.095); g.beginPath(); g.ellipse(w * 0.5 + Math.cos(a) * 34, h * 0.78 + Math.sin(a) * 62, 11, 52, a + Math.PI / 2, 0, 7); g.fill(); } }
      if (k === 3) { someone(g, w * 0.32, h * 0.98, 66); someone(g, w * 0.7, h * 0.99, 74); }
      drape(g, 0, top, w, h - top, ['#f0dcc0', '#b8405a', '#d9e0c8', '#7a4a9a'][k]); }
    if (top) leaded(g, 0, 0, w, top, k); if (top) { g.fillStyle = '#efe2c8'; g.fillRect(0, top - 6, w, 14); } muntins(g, 0, top, w, h - top, 2, kind === 'door' ? 4 : 5); sheen(g, 0, top, w, h - top);
  }) }); };

// ---- iron ----
/** 'iron:rail' and 'iron:frieze': cast lace, cut out of a painted sheet. */
PAINTERS.iron = (kind) => { const map = sheet(1024, 160, (g, w, h) => {
  g.strokeStyle = g.fillStyle = '#17151f'; g.lineCap = 'round'; const curl = (x, y, r, d, s) => { g.beginPath(); for (let i = 0; i <= 30; i++) { const t = (i / 30) * 7.6, q = r * (1 - i / 34); g.lineTo(x + Math.cos(t) * q * d, y + Math.sin(t) * q * s); } g.stroke(); };
  if (kind === 'rail') { g.fillRect(0, 2, w, 13); g.fillRect(0, 24, w, 6); g.fillRect(0, h - 12, w, 10); for (let x = 0; x < w; x += 64) { g.lineWidth = 6.5; g.fillRect(x - 3, 10, 7, h); curl(x + 18, 56, 15, 1, 1); curl(x + 46, 56, 15, -1, 1); curl(x + 18, 116, 15, 1, -1); curl(x + 46, 116, 15, -1, -1); g.beginPath(); g.ellipse(x + 32, 86, 7, 13, 0, 0, 7); g.fill(); for (const y of [40, 134]) { g.beginPath(); g.arc(x + 32, y, 5.5, 0, 7); g.fill(); } } }
  else { g.fillRect(0, 0, w, 13); for (let x = 0; x < w; x += 128) { g.lineWidth = 7; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 10, 46, x + 64, 40); g.quadraticCurveTo(x + 118, 46, x + 128, h); g.stroke(); curl(x + 26, 40, 20, 1, 1); curl(x + 102, 40, 20, -1, 1); curl(x + 16, 92, 14, 1, 1); curl(x + 112, 92, 14, -1, 1); g.beginPath(); g.ellipse(x + 64, 60, 7, 15, 0, 0, 7); g.fill(); g.fillRect(x - 3, 0, 7, h); } }
}); return new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }); };
/** Light spilling out of a doorway onto the bricks. */
PAINTERS.spill = (hex) => { const rgb = new THREE.Color(hex).convertLinearToSRGB().toArray().map((v) => Math.round(v * 255)).join(); return new THREE.MeshBasicMaterial({ map: sheet(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); smudge(g, 64, 64, 64, rgb, 0.62); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); };

// ---- underfoot ----
const S = 1024;
const bricks = () => sheet(S, S, (g) => { // herringbone, sixteen cells to the tile
  g.fillStyle = '#3d3432'; g.fillRect(0, 0, S, S); const u = S / 16, tones = ['#94503f', '#a35b46', '#824434', '#8d5a50', '#a96a50', '#75423a'], hash = (x, y) => Math.abs(Math.sin(((x + 16) % 16) * 12.9 + ((y + 16) % 16) * 78.2) * 43758) % 1;
  for (let y = -1; y < 16; y++) for (let x = -1; x < 16; x++) { const v = (((x - y) % 4) + 4) % 4; if (v !== 0 && v !== 3) continue; const [w, h] = v ? [1, 2] : [2, 1], k = hash(x, y), X = x * u + 3, Y = y * u + 3, W = w * u - 6, H = h * u - 6, c = tones[Math.floor(k * 6)];
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.roundRect(X + 2, Y + 3, W, H, 7); g.fill(); const m = g.createLinearGradient(X, Y, X, Y + H); m.addColorStop(0, mix(c, '#ffe6d0', 0.16)); m.addColorStop(1, mix(c, '#1c0c10', 0.14)); g.fillStyle = m; g.beginPath(); g.roundRect(X, Y, W, H, 7); g.fill(); if (k > 0.86) { g.fillStyle = 'rgba(30,18,20,.5)'; g.fill(); } }
  for (let i = 0; i < 5200; i++) { g.fillStyle = i % 3 ? 'rgba(20,8,8,.25)' : 'rgba(255,220,195,.2)'; g.beginPath(); g.arc(rnd(S), rnd(S), rnd(0.6, 2.4), 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const r = rnd(40, 150); wrap(S, rnd(S), rnd(S), r, (x, y) => smudge(g, x, y, r, i % 3 ? '18,12,20' : '70,96,48', i % 3 ? 0.28 : 0.3)); } // damp, and moss in the joints
}, [1, 1]);
const asphalt = () => { const S = 2048; return sheet(S, S, (g) => {
  g.fillStyle = '#4b4e5c'; g.fillRect(0, 0, S, S); for (let i = 0; i < 110; i++) { const r = rnd(80, 330); wrap(S, rnd(S), rnd(S), r, (x, y) => smudge(g, x, y, r, i % 2 ? '16,18,34' : '150,150,168', 0.13)); }
  for (let i = 0; i < 60000; i++) { g.fillStyle = ['rgba(14,14,24,.5)', 'rgba(190,188,200,.34)', 'rgba(120,112,110,.4)'][i % 3]; const r = rnd(0.7, i % 60 ? 1.9 : 4); g.beginPath(); g.arc(rnd(S), rnd(S), r, 0, 7); g.fill(); }
  for (const [x, y, w, h] of [[240, 330, 300, 190], [1380, 1180, 210, 420]]) { g.fillStyle = 'rgba(28,29,42,.72)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(10,10,18,.8)'; g.lineWidth = 9; g.strokeRect(x, y, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(150,150,168,.3)' : 'rgba(5,5,12,.4)'; g.fillRect(x + rnd(w), y + rnd(h), 2, 2); } } // utility patches
  const hole = (x, y, rx, ry) => { g.fillStyle = '#16161f'; ragged(g, x, y, rx + 8, ry + 8, 26); g.fill(); g.save(); ragged(g, x, y, rx, ry, 26); g.clip(); for (let r = -4; r < 5; r++) for (let k = -5; k < 6; k++) { g.fillStyle = ['#767685', '#686776', '#858392'][(r * r + k * 3 + 30) % 3]; g.beginPath(); g.roundRect(x + k * 40 + (r % 2) * 20, y + r * 27, 35, 22, 7); g.fill(); } g.restore(); }; hole(1420, 420, 190, 84); hole(420, 1420, 110, 150); hole(980, 1780, 90, 60); // old granite setts showing through
  g.lineCap = 'round'; for (let i = 0; i < 15; i++) { let x = rnd(150, S - 150), y = rnd(150, S - 150), a = rnd(6); g.strokeStyle = 'rgba(8,8,16,.75)'; g.lineWidth = rnd(1.6, 4); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * 20; y += Math.sin(a) * 20; g.lineTo(x, y); } g.stroke(); }
}, [1, 1]); };
/** The water meter lid of New Orleans in spirit: a crescent moon and stars, in cast iron. */
const lid = () => sheet(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#2b2c36'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#6d6e7c'; g.lineWidth = 7; for (const r of [116, 92]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.fillStyle = '#7d7e8c'; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; g.beginPath(); g.arc(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104, 5, 0, 7); g.fill(); } g.beginPath(); g.arc(120, 128, 60, 0, 7); g.fill(); g.fillStyle = '#2b2c36'; g.beginPath(); g.arc(142, 116, 52, 0, 7); g.fill(); g.fillStyle = '#7d7e8c'; for (const [x, y] of [[150, 96], [176, 124], [148, 138]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.57, r = k % 2 ? 6 : 14; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } });

/** Street, granite curb and brick sidewalk, as rings around the stage. */
export function streetGround() {
  const g = new THREE.Group(), R = 19.4, flat = (geo, tile, mat, y) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; g.add(m); };
  flat(new THREE.CircleGeometry(R + 0.1, 72), 23, matte(asphalt(), 0.7), 0); flat(new THREE.RingGeometry(R + 0.5, 90, 72, 1), 5.4, matte(bricks(), 0.82), 0.2);
  const granite = sheet(512, 128, (c, w, h) => { c.fillStyle = '#8b8c9a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(30,30,44,.35)' : 'rgba(240,238,248,.3)'; c.fillRect(rnd(w), rnd(h), rnd(1, 3), rnd(1, 3)); } c.fillStyle = 'rgba(14,14,24,.85)'; c.fillRect(0, 0, 5, h); for (let i = 0; i < 8; i++) smudge(c, rnd(w), rnd(h), rnd(20, 70), '20,20,30', 0.3); }, [44, 1]);
  const curb = new THREE.Mesh(new THREE.LatheGeometry([[R, 0], [R, 0.17], [R + 0.05, 0.22], [R + 0.55, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)), 132), new THREE.MeshStandardMaterial({ map: granite, roughness: 0.8, side: THREE.DoubleSide })); curb.receiveShadow = true; g.add(curb);
  const iron = new THREE.MeshStandardMaterial({ map: lid(), alphaTest: 0.5, roughness: 0.5, metalness: 0.4 }); for (const [a, r] of [[0.5, 21.2], [2.7, 21.4], [4.6, 21.1], [1.7, 12.4], [5.4, 11.2]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r > R ? 0.6 : 1, 28).rotateX(-Math.PI / 2), iron); m.position.set(Math.cos(a) * r, r > R ? 0.215 : 0.015, Math.sin(a) * r); m.rotation.y = a * 2; m.receiveShadow = true; g.add(m); }
  return g;
}
