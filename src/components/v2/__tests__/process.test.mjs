// The process section, rendered by Astro's container API with the site's
// compiled CSS and its real script, driven in chromium.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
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

const vite = await createServer(await testViteConfig());
let html, plain, css, data;
try {
  const { experimental_AstroContainer } = await vite.ssrLoadModule('astro/container');
  const container = await experimental_AstroContainer.create();
  const { default: Process } = await vite.ssrLoadModule('/src/components/v2/process/Process.astro');
  html = await container.renderToString(Process, { props: { panels: true } });
  plain = await container.renderToString(Process, { props: { panels: false } });
  css = (await vite.ssrLoadModule('/src/styles/v2.css?inline')).default;
  data = await vite.ssrLoadModule('/src/data/process.ts');
} finally {
  await vite.close();
}
const js = (await build({ entryPoints: [join(root, 'src/components/v2/process/process.ts')], bundle: true, format: 'iife', globalName: 'P', write: false, logLevel: 'silent' })).outputFiles[0].text;
const docOf = (html) => `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${css}</style></head>
<body><main style="padding:600px 40px 1600px">${html}</main><script>${js};P.initProcess();</script></body></html>`;
const doc = docOf(html);

const browser = await chromium.launch();
const failures = [];
async function test(name, fn, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.setContent(doc);
    await fn(page);
    assert.deepEqual(errors, []);
    console.log(`ok   ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`FAIL ${name}\n     ${e.message}`);
  }
  await context.close();
}
const step = (page, i) => page.locator('.processStep h4 button').nth(i);
const open = (page) => page.evaluate(() => document.querySelector('.processStep [aria-expanded="true"] .processTitle')?.textContent ?? null);
const focused = (page) => page.evaluate(() => (document.activeElement.querySelector('.processTitle') ?? document.activeElement).textContent.trim());
const shown = (page) => page.evaluate(() => [...document.querySelectorAll('.pf-view')].filter((v) => getComputedStyle(v).visibility === 'visible').map((v) => v.dataset.view));

await test('every need has all five stages, and all panels are one height', async (page) => {
  const heights = new Set();
  for (const [k, need] of data.NEEDS.entries()) {
    await page.locator('[data-pick]').nth(k).click();
    assert.equal((await page.locator('.processFlow h3').innerText()).trim(), need.headline);
    for (const [i, name] of data.STAGES.entries()) {
      await step(page, i).click();
      assert.equal(await page.locator('.pf-pane.pf-on h5').innerText(), data.stageFor(need, name).title);
      heights.add(await page.evaluate(() => document.querySelector('.pf-panes').offsetHeight));
    }
  }
  assert.equal(heights.size, 1, `heights ${[...heights]}`);
});

await test('hover opens; crossing other stages on the way down does not', async (page) => {
  await step(page, 0).scrollIntoViewIfNeeded();
  const a = await step(page, 0).boundingBox();
  await page.mouse.move(a.x + 20, a.y + 20);
  await page.mouse.move(a.x + 24, a.y + 24, { steps: 3 });
  await page.waitForTimeout(900);
  assert.equal(await open(page), 'Frame');
  const b = await page.locator('.pf-pane.pf-on .pf-examples button').nth(1).boundingBox();
  const s = await step(page, 0).boundingBox();
  for (let k = 1; k <= 50; k++) {
    await page.mouse.move(s.x + 24 + ((b.x + 10 - s.x - 24) * k) / 50, s.y + 24 + ((b.y + 8 - s.y - 24) * k) / 50);
    await page.waitForTimeout(12);
  }
  assert.equal(await open(page), 'Frame');
});

await test('scrolling the page under a still pointer opens nothing', async (page) => {
  await page.mouse.move(120, 450);
  for (let y = 0; y < 1200; y += 60) { await page.mouse.wheel(0, 60); await page.waitForTimeout(40); }
  assert.equal(await open(page), null);
});

await test('Tab goes stage, its examples, next stage; Escape closes', async (page) => {
  await page.locator('[data-pick]').last().focus();
  const seen = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); seen.push(await focused(page)); }
  assert.deepEqual(seen, ['Frame', 'On any project', 'On Sizer', 'Define']);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focused(page), 'Frame');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  assert.equal(await open(page), null);
  assert.equal(await focused(page), 'Frame');
});

await test('a chosen example carries over, and gives way where there is none', async (page) => {
  await step(page, 0).click();
  await page.locator('.pf-pane.pf-on .pf-examples button').nth(1).click();
  await step(page, 3).click();
  assert.deepEqual(await shown(page), ['Sizer']);
  await page.locator('[data-pick]').nth(1).click();
  await page.waitForTimeout(250);
  assert.deepEqual(await shown(page), ['']);
});

await test('on a phone the panel opens under its stage and nothing overflows', async (page) => {
  for (const i of [0, 1, 2, 3, 4]) {
    await step(page, i).tap();
    assert.ok(await page.evaluate((n) => document.querySelectorAll('.processStep')[n].contains(document.querySelector('.pf-panel')), i));
    await page.locator('.pf-pane.pf-on .pf-examples button').nth(1).tap();
    // The panel is inside the stage here, so the stage button's layout must not reach these.
    assert.notEqual(await page.locator('.pf-pane.pf-on .pf-examples button').nth(1).evaluate((b) => getComputedStyle(b).display), 'grid');
    const wide = await page.evaluate(() => [...document.querySelectorAll('.pf-view.pf-on *')].filter((n) => !n.closest('svg, .pf-trip') && n.getBoundingClientRect().right > innerWidth).length);
    assert.equal(wide, 0, `stage ${i}`);
  }
  await step(page, 4).tap();
  assert.equal(await open(page), null);
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const words = (page, i) => page.evaluate((n) => [...document.querySelectorAll(`.pf-pane[data-need="product"][data-stage="${n}"] .pf-word > span`)].map((w) => new DOMMatrix(getComputedStyle(w).transform).m42), i);
for (const [where, opts] of [['on a desktop', {}], ['on a phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
  await test(`${where} the panel's text moves in and settles`, async (page) => {
    await step(page, 1).click();
    assert.ok((await words(page, 1)).some((y) => y > 5), 'starts below its edge');
    await page.waitForTimeout(1800);
    assert.ok((await words(page, 1)).every((y) => y === 0));
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.pf-pane.pf-on :is(.pf-text > p, .pf-lists b, .pf-lists li)')].every((n) => /^0(%|px) 0(%|px)$/.test(getComputedStyle(n).maskPosition))));
  }, opts);
}

await test('text left half way does not jump to its end', async (page) => {
  await step(page, 0).click();
  const [before, after] = await page.evaluate(async () => {
    const last = () => new DOMMatrix(getComputedStyle([...document.querySelectorAll('.pf-pane[data-need="product"][data-stage="0"] .pf-word > span')].pop()).transform).m42;
    const frame = () => new Promise(requestAnimationFrame);
    while (last() > 30) await frame();
    const was = last();
    document.querySelectorAll('.processStep h4 button')[1].click();
    await frame();
    return [was, last()];
  });
  assert.ok(before > 5 && Math.abs(after - before) < 8, `${before} then ${after}`);
});

for (const width of [1280, 390]) {
  await test(`without panels, the stages are plain text at ${width}px`, async (page) => {
    await page.setContent(docOf(plain));
    assert.equal(await page.locator('.processFlow :is(button, a, [tabindex], [aria-expanded], .pf-panel, .pf-needs)').count(), 0);
    assert.deepEqual(await page.locator('.processTitle').allInnerTexts(), [...data.STAGES]);
    const before = await page.locator('.processFlow').evaluate((n) => n.offsetHeight);
    await page.locator('.processTitle').first().hover();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.processFlow').evaluate((n) => n.offsetHeight), before);
  }, { viewport: { width, height: 900 } });
}

await test('reduced motion shows each figure finished', async (page) => {
  await step(page, 4).click();
  await page.locator('.pf-pane.pf-on .pf-examples button').nth(1).click();
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.pf-view.pf-on li')].every((l) => getComputedStyle(l).opacity === '1')));
}, { reducedMotion: 'reduce' });

await browser.close();
if (failures.length) process.exit(1);
