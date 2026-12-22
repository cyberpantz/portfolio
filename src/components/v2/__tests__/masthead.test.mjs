// The masthead's theme toggle, rendered with the site stylesheet in chromium.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { realpathSync } from 'node:fs';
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
  markup = await container.renderToString((await vite.ssrLoadModule('/src/components/v2/Masthead.astro')).default);
  css = (await vite.ssrLoadModule('/src/styles/v2.css?inline')).default;
} finally {
  await vite.close();
}

const browser = await chromium.launch();
const failures = [];
async function test(name, fn) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.setContent(`<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><style>${css}</style></head><body>${markup}</body></html>`);
    await fn(page);
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`);
  } finally {
    await page.close();
  }
}

const state = (page) => page.evaluate(() => {
  const b = document.getElementById('theme-btn');
  const r = b.getBoundingClientRect();
  const shown = [...b.querySelectorAll('svg')].filter((s) => getComputedStyle(s).display !== 'none');
  const inside = [...b.children].every((c) => {
    const k = c.getBoundingClientRect();
    return getComputedStyle(c).display === 'none' || (k.left >= r.left && k.right <= r.right && k.top >= r.top && k.bottom <= r.bottom);
  });
  return { w: r.width, h: r.height, text: b.textContent.trim(), label: b.getAttribute('aria-label'), shown: shown.map((s) => s.classList[1]), inside };
});

await test('the theme toggle is a square icon whose contents sit inside its border', async (page) => {
  const s = await state(page);
  assert.equal(s.w, s.h, `square: ${s.w}x${s.h}`);
  assert.ok(s.w >= 44, 'at least a 44px target');
  assert.equal(s.text, '', 'no visible text to squash');
  assert.ok(s.inside, 'nothing spills past the border');
});

await test('it shows a moon on the light page and a sun on the dark, and says where it goes', async (page) => {
  let s = await state(page);
  assert.deepEqual(s.shown, ['theme-moon']);
  assert.equal(s.label, 'Switch to dark theme');
  await page.click('#theme-btn');
  s = await state(page);
  assert.deepEqual(s.shown, ['theme-sun']);
  assert.equal(s.label, 'Switch to light theme');
  assert.ok(s.inside, 'still inside the border in dark');
});

await test('the sky button stays hidden on a page without a sky', async (page) => {
  const b = await page.evaluate(() => {
    const el = document.getElementById('sky-btn');
    return el && { hidden: el.hidden, shown: getComputedStyle(el).display !== 'none' };
  });
  assert.deepEqual(b, { hidden: true, shown: false });
});

await test('the sky button matches the theme button', async (page) => {
  await page.evaluate(() => { document.getElementById('sky-btn').hidden = false; });
  const [sky, theme] = await page.evaluate(() => ['sky-btn', 'theme-btn'].map((id) => {
    const r = document.getElementById(id).getBoundingClientRect();
    return [r.width, r.height, r.top];
  }));
  assert.deepEqual(sky, theme, 'same size, same row');
});

await browser.close();
if (failures.length) process.exit(1);
console.log('masthead ok');
