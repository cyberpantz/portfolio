// The homepage sky and its toggle, in chromium.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({
  stdin: { contents: `import { startSky } from './sky';\nwindow.go = () => startSky(document.getElementById('sky'), document.getElementById('sky-btn'));`, resolveDir: join(here, '../sky'), loader: 'ts' },
  bundle: true, write: false, format: 'iife', logLevel: 'silent',
});
const script = out.outputFiles[0].text;

// rAF is wrapped so a test can see whether the sky is still asking for frames.
const page0 = (opts = {}) => `<!DOCTYPE html><html data-theme="dark"><head><style>
  :root { --ink: #f4f2ec; --accent: #6fd0c2; --paper: #131311 }
  body { margin: 0; height: 3000px; background: var(--paper) }
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none }
</style><script>
  window.frames_ = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => { window.frames_++; return raf(f); };
  ${opts.blockStorage ? "Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });" : ''}
</script></head><body><main><h1>Title</h1></main>
<canvas id="sky"></canvas><button id="sky-btn" hidden></button>
<script>${script}</script></body></html>`;

const browser = await chromium.launch();
const failures = [];
async function test(name, fn, { page: pageOpts = {}, ...ctxOpts } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, ...ctxOpts });
  const page = await ctx.newPage();
  await page.route('http://sky.test/', (r) => r.fulfill({ contentType: 'text/html', body: page0(pageOpts) }));
  try {
    await fn(page);
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`);
  } finally {
    await ctx.close();
  }
}

const open = async (page) => {
  await page.goto('http://sky.test/');
  await page.evaluate(() => window.go());
  await page.waitForTimeout(300);
};
const painted = (page) => page.evaluate(() => {
  const c = document.getElementById('sky');
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
  return n;
});
const framesIn = async (page, ms) => {
  const a = await page.evaluate(() => window.frames_);
  await page.waitForTimeout(ms);
  return (await page.evaluate(() => window.frames_)) - a;
};
const btn = (page) => page.evaluate(() => {
  const b = document.getElementById('sky-btn');
  return { hidden: b.hidden, label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed') };
});

await test('the toggle hides the sky and remembers it', async (page) => {
  await open(page);
  assert.deepEqual(await btn(page), { hidden: false, label: 'Hide the night sky', pressed: 'true' });
  assert.ok((await painted(page)) > 50, 'stars are drawn');
  assert.ok((await framesIn(page, 300)) > 5, 'animating');

  await page.click('#sky-btn');
  await page.waitForTimeout(100);
  assert.equal(await painted(page), 0, 'canvas cleared');
  assert.equal(await framesIn(page, 300), 0, 'no frames while off');
  assert.deepEqual(await btn(page), { hidden: false, label: 'Show the night sky', pressed: 'false' });
  assert.equal(await page.evaluate(() => localStorage.getItem('fy-sky')), 'off');

  // A theme change or resize while off must not paint.
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.setViewportSize({ width: 900, height: 600 });
  await page.waitForTimeout(200);
  assert.equal(await painted(page), 0, 'still blank after theme change and resize');

  await open(page);
  assert.equal(await painted(page), 0, 'remembered across visits');
  assert.equal(await framesIn(page, 300), 0);

  await page.click('#sky-btn');
  await page.waitForTimeout(100);
  assert.ok((await painted(page)) > 50, 'back on');
  assert.equal(await page.evaluate(() => localStorage.getItem('fy-sky')), 'on');
});

await test('a hidden tab stops the sky, and showing it again runs one loop', async (page) => {
  await open(page);
  const base = await framesIn(page, 500);
  const setHidden = (h) => page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, h);
  await setHidden(true);
  await page.waitForTimeout(50);
  assert.equal(await framesIn(page, 300), 0, 'stopped while hidden');
  await setHidden(false);
  await setHidden(false);
  const after = await framesIn(page, 500);
  assert.ok(after <= base * 1.3, `one loop after showing again: ${after} vs ${base}`);
});

await test('reduced motion draws one still sky', async (page) => {
  await open(page);
  assert.ok((await painted(page)) > 50, 'stars drawn');
  assert.equal(await framesIn(page, 400), 0, 'no animation');
  await page.click('#sky-btn');
  assert.equal(await painted(page), 0, 'off clears');
  await page.click('#sky-btn');
  assert.ok((await painted(page)) > 50, 'on draws the still sky again');
  assert.equal(await framesIn(page, 300), 0, 'still no animation');
}, { reducedMotion: 'reduce' });

await test('with storage blocked the toggle still works', async (page) => {
  await open(page);
  await page.click('#sky-btn');
  await page.waitForTimeout(100);
  assert.equal(await painted(page), 0);
  // Animated, so turning it back on paints from the next frame.
  await page.click('#sky-btn');
  await page.waitForTimeout(100);
  assert.ok((await painted(page)) > 50);
}, { page: { blockStorage: true } });

await browser.close();
if (failures.length) process.exit(1);
console.log('sky ok');
