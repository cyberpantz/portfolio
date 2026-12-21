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
// The component's own script tag points at the dev server; the test serves the bundle instead.
markup = markup.replace(/<script[\s\S]*?<\/script>/g, '');

const js = (await build({
  stdin: { contents: `import { initBench } from './bench';
    // ?stay records where a print would go instead of going, so the landed frame can be measured.
    const stay = location.search.includes('stay');
    window.bench = initBench(document.querySelector('[data-bench]'), stay ? { go: (h) => { window.__went = h; } } : {});`, resolveDir: join(root, 'src/components/exp/bench'), loader: 'ts' },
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
async function test(name, fn, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 857 }, reducedMotion: 'no-preference', ...opts });
  const p = await context.newPage();
  try {
    await p.goto(base + '/explorations');
    await p.waitForFunction(() => window.bench);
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

await test('without the script every print is still a link to its page', async (p) => {
  const links = await p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => [a.dataset.id, a.getAttribute('href')]));
  assert.ok(links.length >= 8, `${links.length} prints`);
  for (const [id, href] of links) assert.match(href, /^\/explorations\/[a-z-]+$/, id);
});

await test('scrolling zooms toward the pointer: the print under it stays put while others move', async (p) => {
  const [x, y] = centre(await rectOf(p, 'clickwheel'));
  await p.mouse.move(x, y);
  await settle(p, 900); // the hover lift moves the picture; measure once it has settled
  const a = await rectOf(p, 'clickwheel'), other = await rectOf(p, 'lazers');
  for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(40); }
  await settle(p);
  const b = await rectOf(p, 'clickwheel'), moved = await rectOf(p, 'lazers');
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
  const start = await rectOf(p, 'chatbots');
  const [x, y] = centre(start);
  const t0 = Date.now();
  await p.mouse.click(x, y);
  await p.waitForTimeout(500);
  const mid = await rectOf(p, 'chatbots');
  assert.ok(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying')));
  await p.waitForURL('**/explorations/chatbots', { timeout: 4000 });
  const took = Date.now() - t0;
  assert.ok(took > 800 && took < 2500, `navigated after the flight: ${took}ms`);
  assert.ok(mid.w > start.w * 1.1, `already growing mid-flight: ${start.w} → ${mid.w}`);
});

await test('the flight ends with the picture covering the stage', async (p) => {
  await p.goto(base + '/explorations?stay');
  await p.waitForFunction(() => window.bench);
  const [x, y] = centre(await rectOf(p, 'weather-vibe'));
  await p.mouse.click(x, y);
  await p.waitForFunction(() => window.__went, null, { timeout: 4000 });
  const landed = await p.evaluate(() => {
    const r = document.querySelector('[data-id="weather-vibe"] img').getBoundingClientRect();
    const s = document.querySelector('[data-bench]').getBoundingClientRect();
    return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.right, b: r.bottom - s.bottom };
  });
  assert.match(await p.evaluate(() => window.__went), /\/explorations\/weather-vibe$/);
  assert.ok(landed.l <= 1 && landed.t <= 1 && landed.r >= -1 && landed.b >= -1, JSON.stringify(landed));
});

await test('a drag that ends on a print does not open it', async (p) => {
  const [x, y] = centre(await rectOf(p, 'lazers'));
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x - 120, y - 40, { steps: 8 });
  await p.mouse.up();
  await settle(p, 600);
  assert.match(p.url(), /\/explorations$/);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('a modifier click is left to the browser', async (p) => {
  const [x, y] = centre(await rectOf(p, 'lazers'));
  await p.keyboard.down('Meta');
  await p.mouse.click(x, y);
  await p.keyboard.up('Meta');
  await p.waitForTimeout(200);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('coming back from a piece flies out of it to where the camera was', async (p) => {
  await p.mouse.move(800, 400);
  await p.mouse.wheel(0, -240);
  await settle(p);
  const before = await cam(p);
  const [x, y] = centre(await rectOf(p, 'clickwheel'));
  await p.mouse.click(x, y);
  await p.waitForURL('**/explorations/clickwheel');
  await p.click('#back');
  await p.waitForFunction(() => window.bench);
  const start = await cam(p);
  assert.ok(start.cz > before.cz + 200, 'starts in close');
  await settle(p, 1500);
  const end = await cam(p);
  for (const k of ['px', 'py', 'cz']) assert.ok(Math.abs(end[k] - before[k]) < 1, `${k}: ${end[k]} vs ${before[k]}`);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('a fresh visit starts at home even after an earlier flight', async (p) => {
  const [x, y] = centre(await rectOf(p, 'lazers'));
  await p.mouse.click(x, y);
  await p.waitForURL('**/explorations/lazers');
  await p.goto(base + '/explorations');
  await p.waitForFunction(() => window.bench);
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
  const [x, y] = centre(await rectOf(p, 'lazers'));
  const t0 = Date.now();
  await p.mouse.click(x, y);
  await p.waitForURL('**/explorations/lazers', { timeout: 2000 });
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
  const [x, y] = centre(await rectOf(p, 'lazers'));
  await p.touchscreen.tap(x, y);
  await p.waitForURL('**/explorations/lazers', { timeout: 4000 });
}, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('bench ok');
