// Lev as a toy: the state rules that steering, jumping, the floor's edges and
// his basket add, stepped the way the frame loop steps them.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({
  entryPoints: [join(here, '../lev/lev-state.ts'), join(here, '../lev/gate.ts')],
  bundle: true, write: false, format: 'esm', outdir: '/x', logLevel: 'silent',
});
const load = (name) => import('data:text/javascript;base64,' + Buffer.from(out.outputFiles.find((f) => f.path.endsWith(name)).text).toString('base64'));
const L = await load('lev-state.js');
const G = await load('gate.js');

const failures = [];
const test = (name, fn) => {
  try { fn(); console.log(`  ok  ${name}`); }
  catch (e) { failures.push(name); console.log(`  FAIL  ${name}\n${String(e.stack || e).replace(/^/gm, '        ')}`); }
};
const rng = () => 0.5;
const run = (s, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) L.stepLev(s, 1 / 60, rng); };
const settle = (s) => { for (let i = 0; i < 600 && s.hop.phase !== 'rest'; i++) L.stepLev(s, 1 / 60, rng); };
const fresh = () => { const s = L.createLevState(0); run(s, 0.1); return s; };

test('each arrow hops him one step that way', () => {
  for (const [dir, axis, sign] of [[{ x: 1, z: 0 }, 'x', 1], [{ x: -1, z: 0 }, 'x', -1], [{ x: 0, z: 1 }, 'z', 1], [{ x: 0, z: -1 }, 'z', -1]]) {
    const s = fresh();
    const from = s.hop[axis];
    L.steered(s, dir);
    settle(s);
    // His landing rebound carries him a little past the step.
    assert.ok(Math.abs(s.hop[axis] - (from + sign * L.STEP)) < 0.06, `${axis} ${sign}: ${s.hop[axis]}`);
  }
});

test('he looks where he is going', () => {
  const s = fresh();
  L.steered(s, { x: 1, z: 0 });
  run(s, 0.4);
  assert.ok(s.gaze.x > 0.3, `gaze ${s.gaze.x}`);
});

test('while steered he does not wander off on his own', () => {
  const s = fresh();
  L.steered(s, { x: 1, z: 0 });
  settle(s);
  const at = s.hop.x;
  run(s, 3);
  assert.equal(s.hop.x, at);
});

test('the floor has edges, and running into one squashes him', () => {
  const s = fresh();
  for (let i = 0; i < 20; i++) { L.steered(s, { x: -1, z: 0 }); settle(s); }
  assert.ok(Math.abs(s.hop.x - L.TOY_FLOOR.x[0]) < 0.02, `x ${s.hop.x}`);
  const before = s.squashV;
  L.steered(s, { x: -1, z: 0 });
  assert.ok(s.squashV > before, 'squashed against the edge');
});

test('three bumps in a row annoy him', () => {
  const s = fresh();
  for (let i = 0; i < 20; i++) { L.steered(s, { x: 1, z: 0 }); settle(s); if (s.mood === 'annoyed') break; }
  assert.equal(s.mood, 'annoyed');
});

test('on his own floor there is no basket: left alone, he dozes where he stands, and a key wakes him', () => {
  const s = L.createLevState(0, { toy: true });
  run(s, 0.1);
  L.steered(s, { x: -1, z: 1 });
  for (let i = 0; i < 60 * 20 && s.mood !== 'sleepy'; i++) L.stepLev(s, 1 / 60, rng);
  assert.equal(s.mood, 'sleepy');
  settle(s);
  const x = s.hop.x, z = s.hop.z;
  run(s, 6);
  assert.ok(!s.inBasket, 'not in a basket');
  assert.ok(Math.abs(s.hop.x - x) < 1e-6 && Math.abs(s.hop.z - z) < 1e-6, 'asleep where he stood');
  L.steered(s, { x: 1, z: 0 });
  assert.equal(s.mood, 'surprised');
});

test('hopping toward where the basket would be does not put him to bed', () => {
  const s = L.createLevState(0, { toy: true });
  run(s, 0.1);
  // From the middle, one diagonal hop lands where the case study's basket sits.
  L.steered(s, { x: 1, z: -1 });
  settle(s);
  assert.ok(Math.hypot(s.hop.x - L.BASKET.x, s.hop.z - L.BASKET.z) > 0.3, `went to bed at ${s.hop.x}, ${s.hop.z}`);
  assert.ok(!s.inBasket);
  assert.notEqual(s.mood, 'sleepy');
});

test('holding Space crouches him, and a longer hold jumps higher', () => {
  const peak = (hold) => {
    const s = fresh();
    L.chargeJump(s);
    run(s, hold);
    const crouch = s.charge;
    L.releaseJump(s);
    let top = 0;
    for (let i = 0; i < 300; i++) { L.stepLev(s, 1 / 60, rng); top = Math.max(top, s.hop.y); }
    return { top, crouch };
  };
  const tap = peak(0.05), held = peak(1);
  assert.ok(held.crouch > tap.crouch, 'deeper crouch');
  assert.ok(held.top > tap.top * 2, `tap ${tap.top} held ${held.top}`);
  assert.ok(tap.top > 0.1, 'a tap still hops');
});

test('a jump lands where it took off', () => {
  const s = fresh();
  const x = s.hop.x, z = s.hop.z;
  L.chargeJump(s); run(s, 0.5); L.releaseJump(s); settle(s);
  assert.ok(Math.abs(s.hop.x - x) < 1e-6 && Math.abs(s.hop.z - z) < 1e-6);
});

test('a tap on the floor hops him toward it, no further than the floor', () => {
  const s = fresh();
  L.steerTo(s, { x: 9, z: 0 });
  settle(s);
  assert.ok(s.hop.x > 0.3 && s.hop.x <= L.TOY_FLOOR.x[1] + 1e-6, `x ${s.hop.x}`);
});

test('the toy runs on touch screens and small ones; reduced motion still gets the picture', () => {
  const env = { wide: false, fine: false, reduced: false, webgl2: true };
  assert.equal(G.levMode(env), 'still', 'the case study figure is unchanged');
  assert.equal(G.levMode(env, { toy: true }), '3d');
  assert.equal(G.levMode({ ...env, reduced: true }, { toy: true }), 'still');
  assert.equal(G.levMode({ ...env, webgl2: false }, { toy: true }), 'still');
});

const { readFileSync } = await import('node:fs');
test('his page is listed, takes the keyboard, and says which keys', () => {
  const page = readFileSync(join(here, '../../../pages/explorations/lev.astro'), 'utf8');
  assert.match(page, /data-lev-toy[\s\S]*tabindex="0"/);
  assert.match(page, /startToy\(/);
  assert.match(page, /Arrow keys or WASD to hop · hold Space to jump/);
  assert.doesNotMatch(page, /from 'three'|lev\/mount/, 'three loads only behind the gate');
  const data = readFileSync(join(here, '../../../data/explorations.ts'), 'utf8');
  assert.match(data, /id: 'lev',[\s\S]*?type: 'Toy',[\s\S]*?url: '\/explorations\/lev'/);
});

test('focusing him on arrival does not draw the keyboard ring round the page', () => {
  const page = readFileSync(join(here, '../../../pages/explorations/lev.astro'), 'utf8');
  const toy = readFileSync(join(here, '../../v2/lev/toy.ts'), 'utf8');
  assert.match(toy, /dataset\.autoFocus = ''[\s\S]*host\.focus\(/, 'the arrival focus is marked before it happens');
  assert.match(toy, /'blur'[\s\S]*delete host\.dataset\.autoFocus/, 'the mark goes once focus leaves');
  assert.match(page, /\.lev-stage:focus-visible:not\(\[data-auto-focus\]\)/, 'the ring skips the marked focus');
  assert.doesNotMatch(page, /\.lev-stage:focus-visible \{/, 'no unconditional ring');
});

if (failures.length) process.exit(1);
console.log('lev toy ok');
