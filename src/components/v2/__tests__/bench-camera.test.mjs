// The bench's camera: where it sits to fill the frame with a print, zooming
// about the pointer, and how prints read at a distance.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({ entryPoints: [join(here, '../../exp/bench/camera.ts')], bundle: true, write: false, format: 'esm', logLevel: 'silent' });
const C = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

const failures = [];
const test = (name, fn) => {
  try { fn(); console.log(`  ok  ${name}`); } catch (e) { failures.push(name); console.log(`  FAIL  ${name}\n        ${e.message}`); }
};
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) < tol, `${what}: ${a} vs ${b}`);

const spots = [
  { x: 560, y: 360, w: 380, r: -2.5, z: 0 },
  { x: 1380, y: 400, w: 250, r: -4, z: -160 },
  { x: 1130, y: 690, w: 420, r: -1, z: -560 },
  { x: 320, y: 760, w: 270, r: -3, z: 220 },
];

test('the shot puts a print’s picture edge to edge across the frame, centred', () => {
  for (const s of spots) {
    const cam = C.shot(s);
    const pic = C.picture(s);
    const [l, t] = C.project(pic.x, pic.y, s.z, cam);
    const [r, b] = C.project(pic.x + pic.w, pic.y + pic.h, s.z, cam);
    near(l, 0, 0.01, 'left'); near(r, C.FRAME.w, 0.01, 'right');
    near((t + b) / 2, C.FRAME.h / 2, 0.01, 'middle');
    assert.ok(b - t >= C.FRAME.h, 'covers the height too');
  }
});

test('on a tall screen the shot covers the whole view, not just the frame’s width', () => {
  const view = { w: 700, h: 1100 };
  for (const s of spots) {
    const cam = C.shot(s, view), pic = C.picture(s);
    const [l, t] = C.project(pic.x, pic.y, s.z, cam);
    const [r, b] = C.project(pic.x + pic.w, pic.y + pic.h, s.z, cam);
    const vx = (C.FRAME.w - view.w) / 2, vy = (C.FRAME.h - view.h) / 2;
    assert.ok(l <= vx + 0.01 && r >= vx + view.w - 0.01, 'covers the width');
    near(t, vy, 0.01, 'top edge'); near(b, vy + view.h, 0.01, 'bottom edge');
  }
});

test('zooming about a point leaves that point where it was, at any depth', () => {
  const cam = { px: -330, py: -120, cz: 0 };
  for (const z of [-560, 0, 220]) {
    const at = [900, 300];
    // The world point currently under `at`, at depth z.
    const k = C.P / (C.P - (z + cam.cz));
    const X = C.ORIGIN.x + (at[0] - C.ORIGIN.x) / k - cam.px, Y = C.ORIGIN.y + (at[1] - C.ORIGIN.y) / k - cam.py;
    const next = C.zoomAbout(cam, cam.cz + 300, { x: at[0], y: at[1] }, { clamp: false });
    const [sx, sy] = C.project(X, Y, z, next);
    near(sx, at[0], 1e-6, 'x'); near(sy, at[1], 1e-6, 'y');
  }
});

test('the camera cannot be dragged off the bench or pushed through the floor', () => {
  const c = C.clamp({ px: -99999, py: 99999, cz: 99999 });
  assert.ok(c.px > -99999 && c.py < 99999 && c.cz < 99999);
  assert.deepEqual(C.clamp({ px: -330, py: -120, cz: 0 }), { px: -330, py: -120, cz: 0 });
});

test('far prints go soft and dim; one the camera is about to pass fades out', () => {
  const far = C.look(-900), mid = C.look(0), close = C.look(850);
  assert.ok(far.blur > 1 && far.dim < 0.8, 'far is soft and dim');
  assert.equal(mid.blur, 0); assert.equal(mid.fade, 1);
  assert.ok(close.fade < 0.3, 'about to be passed');
  assert.equal(C.look(1000).fade, 0);
});

test('the flight starts gently and brakes hard', () => {
  assert.equal(C.ease(0), 0); assert.equal(C.ease(1), 1);
  assert.ok(C.ease(0.2) < 0.05, 'slow start');
  assert.ok(C.ease(0.8) > 0.95, 'mostly there before the end');
});

if (failures.length) process.exit(1);
console.log('bench camera ok');
