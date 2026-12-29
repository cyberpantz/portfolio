// The bench at /explorations, rendered by Astro's container API with its own
// stylesheet and the real script, driven in chromium.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer as createHttp } from 'node:http';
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
    import { makeSound } from './sound';
    import { playIntro } from './intro';
    import { makeFilter } from './filter';
    // ?stay records where a print would go instead of going, so the landed frame can be measured.
    const q = new URLSearchParams(location.search);
    const opts = {};
    if (q.has('stay')) opts.go = (h) => { window.__went = h; };
    if (q.has('sound')) opts.sound = makeSound;
    if (q.has('intro')) opts.intro = playIntro;
    if (!q.has('nomodule')) opts.filter = window.filter = makeFilter();
    if (!q.has('nomodule')) window.bench = initBench(document.querySelector('[data-bench]'), opts);`, resolveDir: join(root, 'src/components/exp/bench'), loader: 'ts' },
  bundle: true, format: 'esm', write: false, logLevel: 'silent',
})).outputFiles[0].text;

const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>:root{--exp-chrome-h:56px}body{margin:0}${css}</style></head>
<body><header style="height:57px;position:sticky;top:0;z-index:10"></header><main>${markup}<div id="list" style="height:1200px"></div></main><script type="module" src="/bench.js"></script></body></html>`;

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
async function test(name, fn, { path = '/explorations', landed = true, ...opts } = {}) {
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
const ready = (p) => p.waitForFunction(() => window.bench && !window.bench.arriving(), null, { timeout: 6000 });
/** Prints whose picture lies wholly inside the stage, nearest the middle first. */
const onStage = (p) => p.evaluate(() => {
  const s = document.querySelector('[data-bench]').getBoundingClientRect();
  return [...document.querySelectorAll('[data-print]')]
    .map((a) => [a.dataset.id, a.querySelector('img').getBoundingClientRect()])
    .filter(([, r]) => r.left > s.left + 4 && r.right < s.right - 4 && r.top > s.top + 4 && r.bottom < s.bottom - 4)
    .sort(([, a], [, b]) => Math.hypot(a.x + a.width / 2 - s.width / 2, a.y + a.height / 2 - s.height / 2) - Math.hypot(b.x + b.width / 2 - s.width / 2, b.y + b.height / 2 - s.height / 2))
    .map(([id]) => id);
});
const flying = (p) => p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'));
const travel = (p) => p.evaluate(() => document.querySelector('.bench-run').offsetHeight - document.querySelector('[data-bench]').offsetHeight);

await test('without the script every print is still a link to its page', async (p) => {
  const links = await p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => [a.dataset.id, a.getAttribute('href')]));
  assert.ok(links.length >= 8, `${links.length} prints`);
  for (const [id, href] of links) assert.match(href, /^\/explorations\/[a-z-]+$/, id);
});

await test('the prints are all one size', async (p) => {
  const sizes = await p.evaluate(() => [...document.querySelectorAll('.print-face')].map((f) => `${f.offsetWidth}x${f.offsetHeight}`));
  assert.equal(new Set(sizes).size, 1, `${[...new Set(sizes)]}`);
});

await test('scrolling the page draws the grid up while the stage stays put, then lets the list follow', async (p) => {
  const far = await travel(p);
  assert.ok(far > 300, `travels ${far}px`);
  const [id] = await onStage(p), before = await rectOf(p, id);
  await p.mouse.move(640, 400);
  await p.mouse.wheel(0, 250);
  await settle(p);
  const after = await rectOf(p, id), stage = () => p.evaluate(() => document.querySelector('[data-bench]').getBoundingClientRect().top);
  assert.ok(after.y < before.y - 120, `moved up: ${before.y} → ${after.y}`);
  assert.equal(await stage(), 57, 'the stage did not move');
  await p.mouse.wheel(0, far);
  await settle(p, 500);
  assert.ok(await stage() < 0, 'past the last row the page scrolls on');
});

await test('left alone, the sheet keeps moving a little', async (p) => {
  const at = () => p.evaluate(() => [...document.querySelectorAll('[data-print]')].map((a) => a.style.transform).join());
  const a = await at();
  await p.waitForTimeout(300);
  assert.notEqual(await at(), a);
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
  await p.goto(base + '/explorations?stay');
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

await test('a modifier click is left to the browser', async (p) => {
  const [x, y] = centre(await rectOf(p, (await onStage(p))[0]));
  await p.keyboard.down('Meta');
  await p.mouse.click(x, y);
  await p.keyboard.up('Meta');
  await p.waitForTimeout(200);
  assert.ok(!(await p.evaluate(() => document.querySelector('[data-bench]').classList.contains('is-flying'))));
});

await test('coming back from a piece flies out of it to where the page was', async (p) => {
  await p.mouse.move(640, 400);
  await p.mouse.wheel(0, 300);
  await settle(p);
  const y = await p.evaluate(() => scrollY), [id] = await onStage(p);
  assert.ok(y > 200, `scrolled ${y}`);
  await p.mouse.click(...centre(await rectOf(p, id)));
  await p.waitForURL(`**/explorations/${id}`);
  await p.click('#back');
  await p.waitForFunction(() => window.bench);
  const start = await cam(p);
  assert.ok(start.cz > 200, 'starts in close');
  assert.ok(!(await p.evaluate(() => window.bench.arriving())), 'the grid does not arrive again');
  assert.equal(await p.evaluate(() => scrollY), y, 'the page is where it was left');
  // The close shot holds still before the flight, so wait out the flight, not a pause.
  await p.waitForFunction(() => !document.querySelector('[data-bench]').classList.contains('is-flying'), null, { timeout: 5000 });
  assert.deepEqual(await cam(p), { px: 0, py: 0, cz: 0 });
  assert.ok((await onStage(p)).includes(id), `${id} is in view`);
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

await test('reloading after coming back starts afresh, not in the piece just left', async (p) => {
  for (const back of [() => p.click('#back'), () => p.goBack()]) {
    const [id] = await onStage(p);
    await p.mouse.click(...centre(await rectOf(p, id)));
    await p.waitForURL(`**/explorations/${id}`);
    await back();
    await p.waitForFunction(() => window.bench && !document.querySelector('[data-bench]').classList.contains('is-flying'), null, { timeout: 5000 });
    await p.reload();
    await p.waitForFunction(() => window.bench);
    assert.deepEqual(await cam(p), { px: 0, py: 0, cz: 0 }, 'the camera is at home');
    assert.ok(!(await flying(p)), 'nothing is flown out of');
    await ready(p);
  }
});

await test('a fresh visit stands the grid up even after an earlier flight', async (p) => {
  const [id] = await onStage(p);
  await p.mouse.click(...centre(await rectOf(p, id)));
  await p.waitForURL(`**/explorations/${id}`);
  await p.goto(base + '/explorations');
  await p.waitForFunction(() => window.bench);
  assert.ok(await p.evaluate(() => window.bench.arriving()));
  assert.deepEqual(await cam(p), { px: 0, py: 0, cz: 0 });
});

await test('Tab reaches every print and brings its row into view', async (p) => {
  const n = await p.evaluate(() => document.querySelectorAll('[data-print], [data-types] button').length);
  for (let i = 0; i < n; i++) await p.keyboard.press('Tab');
  await settle(p);
  const id = await p.evaluate(() => document.activeElement.dataset.id);
  assert.ok(id, 'a print has the focus');
  assert.ok((await onStage(p)).includes(id), `${id} lies wholly on the stage`);
});

const showing = (p) => p.evaluate(() => [...document.querySelectorAll('[data-print]')].filter((a) => !a.closest('li').hidden).map((a) => a.dataset.type));
const pressed = (p) => p.evaluate(() => [...document.querySelectorAll('[data-types] [aria-pressed=true]')].map((b) => b.dataset.key).join());

await test('each filter shows as many prints as it says, all of its types, and All brings back the rest', async (p) => {
  const keys = await p.evaluate(() => [...document.querySelectorAll('[data-types] button')].map((b) => [b.dataset.key, b.dataset.of?.split('|'), Number(b.querySelector('.types-n').textContent)]));
  assert.ok(keys.length > 2, 'there is a choice');
  for (const [key, of, n] of [...keys.slice(1), keys[0]]) {
    await p.click(`[data-key="${key}"]`);
    await settle(p, 1200);
    const types = await showing(p);
    assert.equal(types.length, n, key);
    if (of) assert.ok(types.every((t) => of.includes(t)), `${key}: ${types}`);
    assert.equal(await pressed(p), key);
    assert.ok((await onStage(p)).length >= Math.min(n, 2), `${key}: the first row is on the stage`);
  }
});

await test('switching filters quickly leaves only the last one showing', async (p) => {
  for (const key of ['game', 'toy', 'all', 'toy']) { await p.click(`[data-key="${key}"]`); await p.waitForTimeout(120); }
  await settle(p);
  assert.deepEqual([...new Set(await showing(p))], ['Toy']);
  const faint = await p.evaluate(() => [...document.querySelectorAll('li:not([hidden]) .print-face')].filter((f) => Number(f.style.opacity) < 0.9).length);
  assert.equal(faint, 0, 'every print that is showing is solid');
});

await test('coming back from a piece keeps the filter it was opened under', async (p) => {
  await p.click('[data-key="game"]');
  await settle(p);
  const [id] = await onStage(p);
  await p.mouse.click(...centre(await rectOf(p, id)));
  await p.waitForURL(`**/explorations/${id}`);
  await p.click('#back');
  await p.waitForFunction(() => window.bench && !document.querySelector('[data-bench]').classList.contains('is-flying'), null, { timeout: 5000 });
  assert.equal(await pressed(p), 'game');
  assert.deepEqual([...new Set(await showing(p))], ['Game']);
  assert.ok((await onStage(p)).includes(id));
});

await test('once the title has scrolled away its filter takes no clicks, and Tab back to it brings it into view', async (p) => {
  await p.mouse.move(640, 500);
  await p.mouse.wheel(0, 500);
  await settle(p);
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('[data-types] button')).pointerEvents), 'none');
  await p.evaluate(() => document.querySelector('[data-print]').focus({ preventScroll: true }));
  await p.keyboard.press('Shift+Tab');
  await settle(p);
  assert.equal(await p.evaluate(() => scrollY), 0);
});

await test('changing the filter from the list does not move the list', async (p) => {
  const top = () => p.evaluate(() => Math.round(document.querySelector('#list').getBoundingClientRect().top));
  for (const y of [64, 380]) {
    await p.evaluate((y) => scrollTo(0, scrollY + document.querySelector('#list').getBoundingClientRect().top - y), y);
    for (const key of ['toy', 'game', 'all', 'other', 'all']) {
      await p.evaluate((k) => window.filter.set(k), key);
      await p.waitForTimeout(150);
      assert.ok(Math.abs(await top() - y) <= 1, `${key}: at ${await top()}, was ${y}`);
    }
  }
});

await test('on a phone the filter is one line', async (p) => {
  const tops = await p.evaluate(() => [...document.querySelectorAll('[data-types] button')].map((b) => b.getBoundingClientRect().top));
  assert.equal(new Set(tops).size, 1, `${tops}`);
}, { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });

await test('the filter never runs into the title, and the prints stay clear of both', async (p) => {
  for (const width of [768, 900, 1024, 1099, 1100, 1280, 1440]) {
    await p.setViewportSize({ width, height: 857 });
    await p.waitForTimeout(300);
    const m = await p.evaluate(() => {
      const box = (el) => el.getBoundingClientRect().toJSON();
      const text = document.createRange();
      const h1 = document.querySelector('.bench-title h1');
      text.selectNodeContents(h1);
      // The letters' own box is taller than the lines they are set on.
      return { h: { right: box(text).right, bottom: box(h1).bottom }, f: box(document.querySelector('.bench-title .types')), top: Math.min(...[...document.querySelectorAll('[data-print]')].map((e) => box(e).top)) };
    });
    assert.ok(m.f.left >= m.h.right || m.f.top >= m.h.bottom - 1, `${width}: filter over the title`);
    assert.ok(m.top >= m.h.bottom + 12, `${width}: prints at ${m.top}, title ends at ${m.h.bottom}`);
  }
});

await test('it says to scroll only when there is more to see', async (p) => {
  const hint = () => p.evaluate(() => document.querySelector('.bench-scroll').offsetHeight > 0);
  assert.ok(await hint());
  await p.click('[data-key="toy"]');
  assert.equal(await travel(p), 0);
  assert.ok(!(await hint()));
});

await test('with reduced motion the filter changes at once', async (p) => {
  await p.click('[data-key="toy"]');
  assert.deepEqual([...new Set(await showing(p))], ['Toy']);
}, { reducedMotion: 'reduce' });

await test('with reduced motion a print opens at once, with no flight', async (p) => {
  const [id] = await onStage(p);
  const [x, y] = centre(await rectOf(p, id));
  const t0 = Date.now();
  await p.mouse.click(x, y);
  await p.waitForURL(`**/explorations/${id}`, { timeout: 2000 });
  assert.ok(Date.now() - t0 < 600, `${Date.now() - t0}ms`);
}, { reducedMotion: 'reduce' });

await test('on a phone, a swipe scrolls the grid and a tap opens', async (p) => {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Input.synthesizeScrollGesture', { x: 200, y: 500, yDistance: -260, speed: 1200 });
  await settle(p, 900);
  assert.ok(await p.evaluate(() => scrollY) > 150, 'the page scrolled');
  const px = await p.evaluate(() => { const n = document.querySelector('.print-name'); return parseFloat(getComputedStyle(n).fontSize) * (n.closest('.print').getBoundingClientRect().width / n.closest('.print').offsetWidth); });
  assert.ok(px >= 12, `names are readable: ${px.toFixed(1)}px`);
  const [id] = await onStage(p);
  await p.touchscreen.tap(...centre(await rectOf(p, id)));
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
  await p.mouse.move(...centre(await rectOf(p, id)));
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

await test('with reduced motion nothing flies in or sways: the grid is simply there, and still scrolls', async (p) => {
  const t0 = Date.now();
  await ready(p);
  assert.ok(Date.now() - t0 < 1000, `settled in ${Date.now() - t0}ms`);
  const at = () => p.evaluate(() => document.querySelector('[data-print]').style.transform);
  const a = await at();
  await p.waitForTimeout(300);
  assert.equal(await at(), a, 'holds still');
  await p.mouse.move(640, 400);
  await p.mouse.wheel(0, 200);
  await p.waitForTimeout(300);
  assert.notEqual(await at(), a, 'moves with the page');
}, { landed: false, reducedMotion: 'reduce' });

await test('sound is off until its button is pressed, and stays on for the next page view', async (p) => {
  const says = () => p.evaluate(() => { const b = document.querySelector('[data-sound]'); return `${b.hidden} ${b.getAttribute('aria-pressed')} ${b.textContent}`; });
  assert.equal(await says(), 'false false Sound off');
  await p.click('[data-sound]');
  await p.waitForTimeout(200);
  assert.equal(await says(), 'false true Sound on');
  assert.equal(await p.evaluate(() => localStorage.getItem('fy-bench-sound')), 'on');
  await p.click('[data-sound]');
  await p.waitForTimeout(100);
  assert.equal(await says(), 'false false Sound off');
}, { path: '/explorations?sound' });

await test('a key still skips the opening after the sound button has been pressed', async (p) => {
  await p.waitForSelector('.bench-skip');
  await p.click('[data-sound]');
  assert.equal(await p.locator('.bench-skip').count(), 1, 'turning the sound on does not skip');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('.bench-skip').count(), 0);
}, { path: '/explorations?sound&intro', landed: false });

await test('if the bench script never runs, the prints still show', async (p) => {
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('[data-print]')).visibility), 'hidden', 'hidden while it may yet run');
  await p.waitForTimeout(2700);
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('[data-print]')).visibility), 'visible');
}, { path: '/explorations?nomodule', landed: false });

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('bench ok');
