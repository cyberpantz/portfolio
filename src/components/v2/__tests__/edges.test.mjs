// Figures are drawn at scale 1.1 (`.fw img` in v2.css), which trims about 5% off
// every side. That band must be plain background, or the page cuts into text.
// MealTrip only: the other projects' figures bleed off the edge by design.
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const source = readFileSync(join(root, 'src/data/projectsV2.ts'), 'utf8');
const files = Object.fromEntries(
  [...source.matchAll(/^import\s+(\w+)\s+from\s+['"]\.\.\/assets\/projects\/([\w.-]+\.(?:jpe?g|png))['"];?$/gm)].map((m) => [m[1], m[2]]),
);
const layered = new Set([...source.matchAll(/src:\s*(\w+),\s*\n(?:[^\n]*\n){2,3}\s*layers:/g)].map((m) => m[1]));
const shots = [...source.matchAll(/^\s+src:\s*(\w+),$/gm)]
  .map((m) => m[1])
  .filter((n) => !layered.has(n) && files[n]?.startsWith('mealtrip-'));

const BAND = 0.055;
const MAX = 1.0;

// The busiest single row or column in each band: text or a button edge scores high, a flat or gradient ground near 0.
async function edgeScores(path) {
  const { data, info } = await sharp(path).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  const at = (x, y) => data[(y * w + x) * c];
  const row = (y) => { let s = 0; for (let x = 1; x < w; x++) s += Math.abs(at(x, y) - at(x - 1, y)); return s / (w - 1); };
  const col = (x) => { let s = 0; for (let y = 1; y < h; y++) s += Math.abs(at(x, y) - at(x, y - 1)); return s / (h - 1); };
  const span = (a, b, f) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, f(i)); return m; };
  const bw = Math.round(w * BAND), bh = Math.round(h * BAND);
  return { top: span(0, bh, row), bottom: span(h - bh, h, row), left: span(0, bw, col), right: span(w - bw, w, col) };
}

const failures = [];
if (shots.length < 5) failures.push(`expected at least 5 MealTrip figures, found ${shots.length}`);
for (const name of shots) {
  for (const [side, v] of Object.entries(await edgeScores(join(root, 'src/assets/projects', files[name])))) {
    if (v > MAX) failures.push(`${files[name]}: ${side} edge has detail (${v.toFixed(2)}) that the 1.1 scale crops`);
  }
}
// The case study lifts the MealTrip headline by its declared box, so the box must be the image's.
{
  const src = readFileSync(join(root, 'src/data/projectsV2.ts'), 'utf8');
  const box = JSON.parse(src.match(/coverBox: (\[[^\]]+\])/)[1]);
  const ground = src.match(/coverGround: '#([0-9a-f]{6})'/)[1].match(/../g).map((x) => parseInt(x, 16));
  const { data, info } = await sharp(join(root, 'src/assets/projects/mealtrip-cover.jpg')).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  const off = (i) => Math.abs(data[i] - ground[0]) + Math.abs(data[i + 1] - ground[1]) + Math.abs(data[i + 2] - ground[2]);
  if (off(0) > 6) failures.push(`coverGround is not mealtrip-cover.jpg's ground (${data[0]}, ${data[1]}, ${data[2]})`);
  let l = w, t = h, r = 0, b = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (off((y * w + x) * c) <= 40) continue;
    l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
  }
  const got = [l / w, t / h, r / w, b / h];
  if (got.some((v, i) => Math.abs(v - box[i]) > 0.01)) failures.push(`coverBox ${box} is not the headline's box ${got.map((v) => v.toFixed(3))}`);
}

// A pile's cards rest where the CSS puts them, on a stage the shape of the still; none may run off it.
{
  const pile = source.match(/src: (\w+),\n(?:[^\n]*\n){2}\s*deal: 'pile',\n\s*layers: \[\n([\s\S]*?)\n\s*\],/);
  const still = await sharp(join(root, 'src/assets/projects', files[pile[1]])).metadata();
  for (const m of pile[2].matchAll(/src: (\w+), x: '([\d.]+)%', y: '([\d.]+)%', w: '([\d.]+)%'/g)) {
    const [, name, x, y, w] = m;
    const card = await sharp(join(root, 'src/assets/projects', files[name])).metadata();
    const bottom = Number(y) + Number(w) * (card.height / card.width) * (still.width / still.height);
    if (Number(x) + Number(w) > 100) failures.push(`${files[name]} runs off the right of the pile`);
    if (bottom > 100) failures.push(`${files[name]} runs off the bottom of the pile (${bottom.toFixed(1)}%)`);
  }
}

for (const f of failures) console.log(`  FAIL  ${f}`);
if (failures.length) process.exit(1);
console.log(`  ok  ${shots.length} MealTrip figures keep their edges clear`);
