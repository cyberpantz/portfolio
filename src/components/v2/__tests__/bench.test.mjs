// The bench at /explorations, rendered by Astro's container API with its own
// stylesheet and the real script, driven in chromium.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer as createHttp } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
process.chdir(root);
const fromAstro = createRequire(realpathSync(join(root, 'node_modules/astro/dist/index.js')));
const { createServer } = await import(pathToFileURL(fromAstro.resolve('vite')).href);
const { getViteConfig } = await import('astro/config');

const config = await getViteConfig({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })({
  mode: 'development',
  command: 'serve',
});
const vite = await createServer(config);
let markup, css;
try {
  const { experimental_AstroContainer } = await vite.ssrLoadModule('astro/container');
  const container = await experimental_AstroContainer.create();
  markup = await container.renderToString((await vite.ssrLoadModule('/src/components/exp/Bench.astro')).default);
  css = (await vite.ssrLoadModule('/src/styles/bench.css?inline')).default;
} finally {
  await vite.close();
}
// The component's module script points at the dev server; the test serves the bundle instead.
// The inline one stays: it hides the prints until the module lays them out.
markup = markup.replace(/<script type="module"[\s\S]*?<\/script>/g, '');
assert.match(markup, /data-arming/, 'the inline arming script is in the page');

const js = (await build({
  stdin: { contents: `import { initBench } from './bench';
    // ?stay records where a print would go instead of going, so the landed frame can be measured.
    const q = new URLSearchParams(location.search);
    const opts = {};
    if (q.has('stay')) opts.go = (h) => { window.__went = h; };
    if (q.has('seed')) opts.seed = Number(q.get('seed'));
    if (!q.has('nomodule')) window.bench = initBench(document.querySelector('[data-bench]'), opts);`, resolveDir: join(root, 'src/components/exp/bench'), loader: 'ts' },
  bundle: true, format: 'esm', write: false, logLevel: 'silent',
})).outputFiles[0].text;

const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>:root{--exp-chrome-h:56px}body{margin:0}${css}</style></head>
<body><header style="height:57px"></header><main>${markup}</main><script type="module" src="/bench.js"></script></body></html>`;

const server = createHttp((req, res) => {
  const u = new URL(req.url, 'http://x/');
  if (u.pathname === '/bench.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(js); }
  if (u.pathname === '/explorations') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page); }
  if (u.pathname.startsWith('/explorations/')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(`<!DOCTYPE html><title>${u.pathname}</title><a id="back" href="/explorations">back</a>`); }
  res.writeHead(404); res.end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const failures = [];
// A fixed scatter, so a failure can be replayed; tests pick prints by where they lie.
const SEED = 1;
async function test(name, fn, { path = `/explorations?seed=${SEED}`, landed = true, ...opts } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 857 }, reducedMotion: 'no-preference', ...opts });
  const p = await context.newPage();
  try {
    await p.goto(base + path);
    if (landed) await ready(p);
    await fn(p, context);
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`);
  } finally {
    await context.close();
  }
}

const rectOf = (p, id) => p.evaluate((id) => {
  const r = document.querySelector(`[data-id="${id}"] img`).getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
}, id);
const centre = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const cam = (p) => p.evaluate(() => window.bench.cam());
const settle = (p, ms = 1400) => p.waitForTimeout(ms);
/** Until the camera stops: a glide runs longer than any fixed wait when the machine is busy. */
async function still(p, timeout = 5000) {
  const end = Date.now() + timeout;
  let last = await cam(p);
  for (;;) {
    await p.waitForTimeout(120);
    const now = await cam(p);
    if (['px', 'py', 'cz'].every((k) => Math.abs(now[k] - last[k]) < 0.05)) return now;
    if (Date.now() > end) throw new Error('the camera never came to rest');
    last = now;
  }
}
const ready = (p) => p.waitForFunction(() => window.bench && !window.bench.dropping(), null, { timeout: 6000 });
/** Prints whose picture lies wholly inside the stage, nearest the middle first. */
const onStage = (p) => p.evaluate(() => {
  const s = document.querySelector('[data-bench]').getBoundingClientRect();
  return [...document.querySelectorAll('[data-print]')]
    .map((a) => [a.dataset.id, a.querySelector('img').getBoundingClientRect()])
    .filter(([, r]) => r.left > s.left + 4 && r.right < s.right - 4 && r.top > s.top + 4 && r.bottom < s.bottom - 4)
    .sort(([, a], [, b]) => Math.hypot(a.x + a.width / 2 - s.width / 2, a.y + a.height / 2 - s.height / 2) - Math.hypot(b.x + b.width / 2 - s.width / 2, b.y + b.height / 2 - s.height / 2))
    .map(([id]) => id);
});
const spots = (p) => p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => [a.style.left, a.style.top, a.style.width]));

await test('without the script every print is still a link to its page', async (p) => {
  const links = await p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => [a.dataset.id, a.getAttribute('href')]));
  assert.ok(links.length >= 8, `${links.length} prints`);
  for (const [id, href] of links) assert.match(href, /^\/explorations\/[a-z-]+$/, id);
});

await test('scrolling zooms toward the pointer: the print under it stays put while others move', async (p) => {
  const [one, two] = await onStage(p);
  const [x, y] = centre(await rectOf(p, one));
  await p.mouse.move(x, y);
  await settle(p, 900); // the hover lift moves the picture; measure once it has settled
  const a = await rectOf(p, one), other = await rectOf(p, two);
  for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(40); }
  await settle(p);
  const b = await rectOf(p, one), moved = await rectOf(p, two);
  assert.ok(b.w > a.w * 1.1, `it grew: ${a.w} → ${b.w}`);
  // The same spot of the picture is under the pointer before and after.
  const at = (r) => [(x - r.x) / r.w, (y - r.y) / r.h];
  const [u0, v0] = at(a), [u1, v1] = at(b);
  assert.ok(Math.abs(u1 - u0) < 0.01 && Math.abs(v1 - v0) < 0.01, `pointer at ${u0},${v0} of the picture, then ${u1},${v1}`);
  assert.ok(Math.hypot(moved.x - other.x, moved.y - other.y) > 40, 'a print elsewhere moved away');
});

await test('wheel over the bench never scrolls the page', async (p) => {
  await p.mouse.move(640, 400);
  await p.mouse.wheel(0, 400);
  await settle(p, 300);
  assert.equal(await p.evaluate(() => scrollY), 0);
});

await test('holding an arrow key pans, and the bench coasts to a stop after', async (p) => {
  await p.focus('[data-bench]');
  const c0 = await cam(p);
  await p.keyboard.down('ArrowRight');
  await p.waitForTimeout(500);
  const held = await cam(p);
  await p.keyboard.up('ArrowRight');
  await p.waitForTimeout(80);
  const released = await cam(p);
  await settle(p, 900);
  const rest = await cam(p);
  assert.ok(held.px < c0.px - 60, `panned: ${c0.px} → ${held.px}`);
  assert.ok(rest.px < released.px - 5, 'kept going a little after release');
  assert.ok(Math.abs((await cam(p)).px - rest.px) < 0.5, 'and stopped');
  assert.equal(await p.evaluate(() => scrollY), 0, 'the page did not scroll');
});

await test('clicking a print flies the camera in until it fills the stage, then opens its page', async (p) => {
  const [id] = await onStage(p);
  const start = await rectOf(p, id);
  const [x, y] = centre(start);
  const t0 = Date.now();
  await p.mouse.click(x, y);
  await p.waitForTimeout(500);
  const mid = await rectOf(p, id);
  assert.ok(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying')));
  await p.waitForURL(`**/explorations/${id}`, { timeout: 4000 });
  const took = Date.now() - t0;
  assert.ok(took > 800 && took < 2500, `navigated after the flight: ${took}ms`);
  assert.ok(mid.w > start.w * 1.1, `already growing mid-flight: ${start.w} → ${mid.w}`);
});

await test('the flight ends with the picture covering the stage', async (p) => {
  await p.goto(base + `/explorations?stay&seed=${SEED}`);
  await ready(p);
  const id = (await onStage(p)).at(-1);
  const [x, y] = centre(await rectOf(p, id));
  await p.mouse.click(x, y);
  await p.waitForFunction(() => window.__went, null, { timeout: 4000 });
  const landed = await p.evaluate((id) => {
    const r = document.querySelector(`[data-id="${id}"] img`).getBoundingClientRect();
    const s = document.querySelector('[data-bench]').getBoundingClientRect();
    return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.right, b: r.bottom - s.bottom };
  }, id);
  assert.ok((await p.evaluate(() => window.__went)).endsWith(`/explorations/${id}`));
  assert.ok(landed.l <= 1 && landed.t <= 1 && landed.r >= -1 && landed.b >= -1, JSON.stringify(landed));
});

await test('a drag that ends on a print does not open it', async (p) => {
  const [x, y] = centre(await rectOf(p, (await onStage(p))[0]));
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x - 120, y - 40, { steps: 8 });
  await p.mouse.up();
  await settle(p, 600);
  assert.match(p.url(), /\/explorations(\?[^/]*)?$/);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('a modifier click is left to the browser', async (p) => {
  const [x, y] = centre(await rectOf(p, (await onStage(p))[0]));
  await p.keyboard.down('Meta');
  await p.mouse.click(x, y);
  await p.keyboard.up('Meta');
  await p.waitForTimeout(200);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('coming back from a piece flies out of it to where the camera was', async (p) => {
  await p.mouse.move(800, 400);
  await p.mouse.wheel(0, -240);
  const before = await still(p), laid = await spots(p);
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  // Onto it first, as a hand would: the print hovered before may still lie open over it.
  await p.mouse.move(x, y);
  await settle(p, 700);
  await p.mouse.click(x, y);
  await p.waitForURL(`**/explorations/${id}`);
  await p.click('#back');
  await p.waitForFunction(() => window.bench);
  const start = await cam(p);
  assert.ok(start.cz > before.cz + 200, 'starts in close');
  assert.ok(!(await p.evaluate(() => window.bench.dropping())), 'nothing drops on the way back');
  assert.deepEqual(await spots(p), laid, 'the prints lie where they were left');
  // The close shot holds still before the flight, so wait out the flight, not a pause.
  await p.waitForFunction(() => !document.querySelector('[data-bench]').classList.contains('is-flying'), null, { timeout: 5000 });
  const end = await still(p);
  for (const k of ['px', 'py', 'cz']) assert.ok(Math.abs(end[k] - before[k]) < 1, `${k}: ${end[k]} vs ${before[k]}`);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('coming back holds the close shot while the page cross-fades, then flies', async (p) => {
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  await p.mouse.move(x, y);
  await settle(p, 700);
  await p.mouse.click(x, y);
  await p.waitForURL(`**/explorations/${id}`);
  await p.click('#back');
  await p.waitForFunction(() => window.bench);
  const start = await cam(p);
  await p.waitForTimeout(150);
  const held = await cam(p);
  for (const k of ['px', 'py', 'cz']) assert.equal(held[k], start[k], `${k} moved during the cross-fade`);
  await p.waitForTimeout(500);
  assert.ok((await cam(p)).cz < start.cz - 1, 'and then it flies out');
});

await test('a fresh visit starts at home even after an earlier flight', async (p) => {
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  await p.mouse.click(x, y);
  await p.waitForURL(`**/explorations/${id}`);
  await p.goto(base + '/explorations');
  await p.waitForFunction(() => window.bench);
  assert.ok(await p.evaluate(() => window.bench.dropping()), 'a fresh visit drops the prints in');
  const c = await cam(p);
  assert.deepEqual([c.px, c.py, c.cz], [-330, -120, 0]);
});

await test('Tab to a print off screen glides it into view', async (p) => {
  const id = await p.evaluate(() => {
    const s = document.querySelector('[data-bench]').getBoundingClientRect();
    const off = [...document.querySelectorAll('[data-print]')].find((a) => {
      const r = a.getBoundingClientRect();
      return r.right > s.right || r.bottom > s.bottom || r.left < s.left;
    });
    off.focus();
    return off.dataset.id;
  });
  await settle(p);
  const r = await rectOf(p, id);
  const s = await p.evaluate(() => { const b = document.querySelector('[data-bench]').getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; });
  const [cx, cy] = centre(r);
  assert.ok(cx > s.l && cx < s.r && cy > s.t && cy < s.b, `${id} centre ${cx},${cy} inside the stage`);
});

await test('with reduced motion a print opens at once, with no flight', async (p) => {
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  const t0 = Date.now();
  await p.mouse.click(x, y);
  await p.waitForURL(`**/explorations/${id}`, { timeout: 2000 });
  assert.ok(Date.now() - t0 < 600, `${Date.now() - t0}ms`);
}, { reducedMotion: 'reduce' });

await test('on a phone, a drag pans and a tap opens', async (p) => {
  const c0 = await cam(p);
  const cdp = await p.context().newCDPSession(p);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 200, 400);
  for (let i = 1; i <= 8; i++) await touch('touchMove', 200 - i * 15, 400 - i * 5);
  await touch('touchEnd');
  await settle(p, 800);
  const c1 = await cam(p);
  assert.ok(c1.px < c0.px - 50, `dragged: ${c0.px} → ${c1.px}`);
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  await p.touchscreen.tap(x, y);
  await p.waitForURL(`**/explorations/${id}`, { timeout: 4000 });
}, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

const drawer = (p, id) => p.evaluate((id) => {
  const pic = document.querySelector(`[data-id="${id}"] img`).getBoundingClientRect();
  const box = document.querySelector(`[data-id="${id}"] .print-desc`);
  const words = box.firstElementChild;
  const r = box.getBoundingClientRect();
  const all = words.offsetHeight <= box.clientHeight + 1;
  return {
    text: words.textContent.trim(),
    // Open: below the picture, tall enough for every line, and opaque.
    shown: r.top >= pic.bottom - 1 && r.height > 20 && all && Number(getComputedStyle(words).opacity) > 0.9,
    px: parseFloat(getComputedStyle(words).fontSize) * (r.width / box.offsetWidth),
  };
}, id);

await test('hovering a print near enough to read opens its whole description under the picture', async (p) => {
  const [id] = await onStage(p);
  assert.equal((await drawer(p, id)).shown, false, 'hidden at rest');
  // Close in on it first, so its words are a readable size.
  const [x, y] = centre(await rectOf(p, id));
  await p.mouse.move(x, y);
  for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, -150); await p.waitForTimeout(40); }
  await settle(p);
  const [x2, y2] = centre(await rectOf(p, id));
  await p.mouse.move(x2 + 1, y2 + 1);
  await settle(p, 900);
  const d = await drawer(p, id);
  assert.ok(d.text.length > 20, `it says something: “${d.text}”`);
  assert.ok(d.shown, 'opened under the picture, every line of it showing');
  assert.ok(d.px >= 11, `readable: ${d.px.toFixed(1)}px on screen`);
  await p.mouse.move(5, 845);
  await settle(p, 900);
  assert.equal((await drawer(p, id)).shown, false, 'and away again when the pointer leaves');
});

await test('an open description never blocks the print beneath it', async (p) => {
  // Open every readable print's drawer in turn; the point under each drawer must still reach what lies there.
  const ids = await onStage(p);
  for (const id of ids) {
    const [x, y] = centre(await rectOf(p, id));
    await p.mouse.move(x, y);
    await settle(p, 600);
    const hit = await p.evaluate((id) => {
      const box = document.querySelector(`[data-id="${id}"] .print-desc`).getBoundingClientRect();
      if (box.height < 20) return null;
      const el = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return el?.closest('[data-print]')?.dataset.id ?? 'bench';
    }, id);
    if (hit) assert.notEqual(hit, id, `${id}'s open description takes the pointer`);
  }
});

await test('a print too far off to read keeps its description down', async (p) => {
  await p.mouse.move(640, 400);
  for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 300); await p.waitForTimeout(40); }
  await settle(p);
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  await p.mouse.move(x, y);
  await settle(p, 900);
  assert.equal((await drawer(p, id)).shown, false);
});

await test('a fresh visit drops the prints from above the screen over two to three seconds', async (p) => {
  // Not just the bench: it holds the prints hidden on their spots while the fonts load.
  await p.waitForFunction(() => document.querySelector('[data-bench]').classList.contains('is-dropping'));
  const t0 = Date.now();
  const sample = () => p.evaluate(() => {
    const s = document.querySelector('[data-bench]').getBoundingClientRect();
    return { at: performance.now(), prints: [...document.querySelectorAll('[data-print]')].map((a) => {
      // The print, not its face: the face also rocks in 3D, which jiggles its box.
      const r = a.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, bottom: r.bottom - s.top };
    }) };
  });
  const first = await sample();
  assert.ok(first.prints.every((q) => q.bottom < 40), `every print starts above the screen: ${first.prints.map((q) => q.bottom.toFixed(0))}`);
  const frames = [first];
  while (await p.evaluate(() => window.bench.dropping())) {
    frames.push(await sample());
    await p.waitForTimeout(50);
  }
  const took = Date.now() - t0;
  assert.ok(took > 2000 && took < 3600, `the fall took ${took}ms`);
  const swings = [];
  for (let i = 0; i < first.prints.length; i++) {
    const path = frames.map((f) => ({ at: f.at, ...f.prints[i] }));
    for (let j = 1; j < path.length; j++) assert.ok(path[j].y >= path[j - 1].y - 2, `print ${i} rose on the way down`);
    const dx = path.slice(1).map((q, j) => q.x - path[j].x).filter((d) => Math.abs(d) > 0.5);
    swings.push(dx.filter((d, j) => j && Math.sign(d) !== Math.sign(dx[j - 1])).length);
  }
  // The draft: light prints swing across their fall, heavy ones barely, so not all alike.
  assert.ok(swings.filter((n) => n >= 1).length >= 3, `swings per print: ${swings}`);
  assert.ok(new Set(swings).size >= 2, `every print swung the same: ${swings}`);
  // Eased in and out, steady between: drag holds it to one speed, and it settles softly.
  const i = first.prints.findIndex((_, n) => frames.filter((f, j) => j && f.prints[n].y - frames[j - 1].prints[n].y > 1).length > 24);
  assert.ok(i >= 0, 'a print is seen falling for long enough to measure');
  // Speed over three samples at a time: one sample's timing alone is too noisy.
  const moving = frames.slice(3).map((f, j) => [f.at, (f.prints[i].y - frames[j].prints[i].y) / (f.at - frames[j].at)]);
  const from = moving.findIndex(([, v]) => v > 0.02), to = moving.length - [...moving].reverse().findIndex(([, v]) => v > 0.02);
  const v = moving.slice(from, to).map(([, x]) => x);
  const part = (a, b) => v.slice(Math.floor(v.length * a), Math.ceil(v.length * b));
  const mean = (xs) => xs.reduce((x, y) => x + y, 0) / xs.length;
  const mid = part(0.4, 0.6), head = part(0, 0.1), tail = part(0.9, 1);
  const fmt = (xs) => xs.map((x) => x.toFixed(2)).join(',');
  assert.ok(Math.max(...mid) < Math.min(...mid) * 1.6, `steady in the middle, px/ms: ${fmt(mid)}`);
  assert.ok(mean(head) < mean(mid) * 0.75, `eases in: ${fmt(head)} vs ${fmt(mid)}`);
  assert.ok(mean(tail) < mean(mid) * 0.75, `eases out onto the bench: ${fmt(tail)} vs ${fmt(mid)}`);
  const settled = await p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => a.style.transform));
  assert.ok(settled.every((t) => /^translateZ\(-?\d+px\)$/.test(t)), `every print rests on its spot: ${settled}`);
  assert.ok((await onStage(p)).length >= 6, 'most of them land in view');
}, { landed: false });

await test('two fresh visits lay the bench out differently', async (p) => {
  await p.waitForFunction(() => window.bench);
  const a = await spots(p);
  await p.reload();
  await p.waitForFunction(() => window.bench);
  assert.notDeepEqual(await spots(p), a);
}, { path: '/explorations', landed: false });

await test('with reduced motion nothing falls: the prints are simply there', async (p) => {
  const t0 = Date.now();
  await ready(p);
  assert.ok(Date.now() - t0 < 1000, `settled in ${Date.now() - t0}ms`);
  assert.equal(await p.evaluate(() => document.querySelector('[data-bench]').hasAttribute('data-arming')), false);
  const rest = await p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => a.style.transform));
  assert.ok(rest.every((t) => /^translateZ\(-?\d+px\)$/.test(t)), 'every print is on its spot');
  assert.ok((await onStage(p)).length >= 4);
}, { landed: false, reducedMotion: 'reduce' });

await test('if the bench script never runs, the prints still show', async (p) => {
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('[data-print]')).visibility), 'hidden', 'hidden while it may yet run');
  await p.waitForTimeout(2700);
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('[data-print]')).visibility), 'visible');
}, { path: '/explorations?nomodule', landed: false });

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('bench ok');
