// The bench's grid: uniform, clear of the title, and drawn upright through the middle by the scroll.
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
const VIEWS = { desktop: [{ w: 1280, h: 800 }, 1, 250], wide: [{ w: 1700, h: 800 }, 1.1, 240], phone: [{ w: 780, h: 1574 }, 0.5, 330] };
const each = (fn) => { for (const [name, [view, k, top]] of Object.entries(VIEWS)) for (const n of [8, 9, 10, 11]) fn(L.gridFor(n, view, k, top), n, `${name}, ${n} prints`, view, top); };

test('nothing overlaps, and every print lies within the stage’s sides', () => {
  each((g, n, what, view) => {
    const at = Array.from({ length: n }, (_, i) => L.poseAt(g, i, 0));
    for (let i = 0; i < n; i++) {
      assert.ok(at[i].x >= 640 - view.w / 2 && at[i].x + g.w <= 640 + view.w / 2, `${what}: ${i} hangs off the side`);
      for (let j = i + 1; j < n; j++) assert.ok(Math.abs(at[i].x - at[j].x) >= g.w || Math.abs(at[i].y - at[j].y) >= g.h, `${what}: ${i} and ${j} overlap`);
    }
  });
});

test('the first row starts below the title, upright', () => {
  each((g, _, what, __, top) => {
    const p = L.poseAt(g, 0, 0);
    assert.ok(p.y >= top - 1e-6, `${what}: at ${p.y}, title ends at ${top}`);
    assert.ok(Math.abs(p.rx) < 8, `${what}: tipped ${p.rx}`);
  });
});

test('scrolling brings every row upright to the middle, and curves the rest away', () => {
  each((g, n, what) => {
    for (let i = 0; i < n; i++) {
      const p = L.poseAt(g, i, L.scrollTo(g, i));
      assert.ok(Math.abs(p.rx) < 12 && p.lit > 0.85, `${what}: print ${i} never comes upright: ${JSON.stringify(p)}`);
    }
    const passed = L.poseAt(g, 0, g.travel);
    assert.ok(passed.rx > 10 && passed.z < 0, `${what}: the first row does not curve away: ${JSON.stringify(passed)}`);
  });
});

test('a last row that is not full is centred', () => {
  const g = L.gridFor(10, ...VIEWS.desktop), p = L.poseAt(g, 9, 0);
  assert.ok(Math.abs(p.x + g.w / 2 - 640) < 1e-6, `${p.x + g.w / 2}`);
});

if (failures.length) process.exit(1);
console.log('bench layout ok');
