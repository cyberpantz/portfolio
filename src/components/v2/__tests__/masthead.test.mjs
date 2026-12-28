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
const { testViteConfig } = await import('./vite-config.mjs');

const config = await testViteConfig();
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

await test('the sound button matches the theme button', async (page) => {
  const [sound, theme] = await page.evaluate(() => ['sound-btn', 'theme-btn'].map((id) => {
    const r = document.getElementById(id).getBoundingClientRect();
    return [r.width, r.height, r.top];
  }));
  assert.deepEqual(sound, theme, 'same size, same row');
});

await test('the header fits at every width, with all its buttons showing', async (page) => {
  for (const width of [320, 390, 768, 1024, 1100, 1199, 1200, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const right = await page.evaluate(() => Math.max(...['sound-btn', 'theme-btn'].map((id) => document.getElementById(id).getBoundingClientRect().right)));
    assert.ok(right <= width, `at ${width}px a button ends at ${Math.round(right)}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `at ${width}px the page is wider than the screen`);
  }
});

await test('the speaker button turns sound off and on, and says which it is', async (page) => {
  // setContent has no origin to store against, so this is the state the button carries.
  const look = () => page.evaluate(() => {
    const b = document.getElementById('sound-btn');
    const seen = (c) => getComputedStyle(b.querySelector(c)).display !== 'none';
    return [b.getAttribute('aria-label'), b.getAttribute('aria-pressed'), seen('.sound-on'), seen('.sound-off')];
  });
  assert.deepEqual(await look(), ['Sound', 'true', true, false]);
  await page.click('#sound-btn');
  assert.deepEqual(await look(), ['Sound', 'false', false, true]);
});

await browser.close();
if (failures.length) process.exit(1);
console.log('masthead ok');
