// The bench's scatter: a new arrangement per seed, nothing on top of
// anything at the opening view, and depths spread across the bench.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({ entryPoints: [join(here, '../../exp/bench/layout.ts')], bundle: true, write: false, format: 'esm', logLevel: 'silent' });
const L = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

const failures = [];
const test = (name, fn) => {
  try { fn(); console.log(`  ok  ${name}`); } catch (e) { failures.push(name); console.log(`  FAIL  ${name}\n        ${e.message}`); }
};
const N = 9;
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const cross = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

test('the same seed gives the same scatter, another seed another', () => {
  assert.deepEqual(L.scatter(N, 42), L.scatter(N, 42));
  const a = L.scatter(N, 42), b = L.scatter(N, 43);
  const same = a.filter((s, i) => Math.abs(s.x - b[i].x) < 40 && Math.abs(s.y - b[i].y) < 40).length;
  assert.ok(same < 3, `${same} of ${N} prints in nearly the same place`);
});

test('seen from home, no print covers another or the title', () => {
  for (const seed of SEEDS) {
    const boxes = L.scatter(N, seed).map((s) => L.footprint(s));
    for (let i = 0; i < N; i++) {
      assert.equal(cross(boxes[i], L.STILL_ROOM.clear[0]), 0, `seed ${seed}: print ${i} under the title`);
      for (let j = i + 1; j < N; j++) assert.equal(cross(boxes[i], boxes[j]), 0, `seed ${seed}: prints ${i} and ${j} overlap`);
    }
  }
});

test('every print shows at least in part, and most lie wholly on screen', () => {
  for (const seed of SEEDS) {
    const boxes = L.scatter(N, seed).map((s) => L.footprint(s));
        const seen = boxes.filter((b) => b.x0 >= 0 && b.y0 >= 0 && b.x1 <= 1280 && b.y1 <= 800).length;
    assert.ok(seen >= 7, `seed ${seed}: only ${seen} of ${N} wholly on screen`);
    for (const b of boxes) {
      const shown = (Math.min(b.x1, 1280) - b.x0) * (Math.min(b.y1, 800) - b.y0) / ((b.x1 - b.x0) * (b.y1 - b.y0));
      assert.ok(shown > 0.2, `seed ${seed}: a print shows only ${(shown * 100).toFixed(0)}% of itself`);
    }
  }
});

test('depths and sizes span the bench every time', () => {
  for (const seed of SEEDS) {
    const s = L.scatter(N, seed);
    const z = s.map((p) => p.z), w = s.map((p) => p.w), r = s.map((p) => p.r);
    assert.ok(Math.max(...z) - Math.min(...z) > 500, `seed ${seed}: depths ${z}`);
    assert.ok(Math.max(...w) - Math.min(...w) > 70, `seed ${seed}: widths ${w}`);
    assert.ok(r.every((x) => Math.abs(x) <= 4), `seed ${seed}: turns ${r}`);
  }
});

test('a wider, shorter stage with a bigger title and a hint: the scatter keeps to the room it is given', () => {
  const room = {
    screen: { x0: -130, y0: 0, x1: 1410, y1: 800 },
    clear: [{ x0: -90, y0: 20, x1: 640, y1: 400 }, { x0: 650, y0: 740, x1: 1410, y1: 800 }],
  };
  for (const seed of SEEDS) {
    const boxes = L.scatter(N, seed, room).map((s) => L.footprint(s));
    for (const [i, b] of boxes.entries()) for (const c of room.clear) assert.equal(cross(b, c), 0, `seed ${seed}: print ${i} under ${JSON.stringify(c)}`);
    const seen = boxes.filter((b) => b.x0 >= room.screen.x0 && b.y0 >= room.screen.y0 && b.x1 <= room.screen.x1 && b.y1 <= room.screen.y1).length;
    assert.ok(seen >= 7, `seed ${seed}: only ${seen} wholly on screen`);
    for (const b of boxes) assert.ok(b.x1 > room.screen.x0 && b.x0 < room.screen.x1 && b.y0 < room.screen.y1, `seed ${seed}: a print entirely off screen`);
  }
});

test('prominent prints lie nearest, widest and wholly on the opening screen', () => {
  const pick = [3, 7];
  for (const seed of SEEDS) {
    const s = L.scatter(N, seed, undefined, pick);
    const others = s.filter((_, i) => !pick.includes(i));
    for (const i of pick) {
      assert.ok(others.every((o) => o.z < s[i].z && o.w < s[i].w), `seed ${seed}: print ${i} is not nearest and widest`);
      const f = L.footprint(s[i]);
      assert.ok(f.x1 <= L.STILL_ROOM.screen.x1 && f.y1 <= L.STILL_ROOM.screen.y1, `seed ${seed}: print ${i} hangs off screen`);
    }
  }
});

if (failures.length) process.exit(1);
console.log('bench layout ok');
