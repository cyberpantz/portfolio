// The homepage sections, rendered by Astro's container API with the site's
// compiled CSS and the real entrance scripts, driven in chromium.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer as createHttp } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
process.chdir(root);
const fromAstro = createRequire(realpathSync(join(root, 'node_modules/astro/dist/index.js')));
const { createServer } = await import(pathToFileURL(fromAstro.resolve('vite')).href);
const { getViteConfig } = await import('astro/config');
const { getContainerRenderer } = await import('@astrojs/react');

const config = await getViteConfig({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })({
  mode: 'development',
  command: 'serve',
});
const vite = await createServer(config);
let body = '';
let css;
try {
  const { experimental_AstroContainer } = await vite.ssrLoadModule('astro/container');
  const react = getContainerRenderer();
  const container = await experimental_AstroContainer.create();
  container.addServerRenderer({ name: react.name, renderer: (await vite.ssrLoadModule(react.serverEntrypoint)).default });
  container.addClientRenderer({ name: react.name, entrypoint: react.clientEntrypoint });
  for (const name of ['Masthead', 'Opening', 'About', 'Projects', 'Work', 'Explorations', 'Colophon']) {
    body += await container.renderToString((await vite.ssrLoadModule(`/src/components/v2/${name}.astro`)).default);
  }
  css = (await vite.ssrLoadModule('/src/styles/v2.css?inline')).default;
} finally {
  await vite.close();
}

const split = await build({
  entryPoints: {
    controller: join(root, 'src/components/v2/projects/controller.ts'),
    entrances: join(root, 'src/components/v2/entrances.ts'),
  },
  bundle: true, splitting: true, format: 'esm', outdir: '/js', write: false, logLevel: 'silent',
});
const chunks = new Map(split.outputFiles.map((f) => [f.path, f.text]));
const arm = readFileSync(join(root, 'src/components/v2/entrances-arm.js'), 'utf8');

const page = (extra = '') => `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><style>${css}</style>
<style>.stg-test{display:grid;grid-template-columns:repeat(3,100px)}</style></head>
<body><main>${body}${extra}</main><script>${arm}</script>
<script type="module">import { initEntrances } from '/js/entrances.js'; import { initProjects } from '/js/controller.js'; window.projects = initProjects(); window.entrances = initEntrances();</script></body></html>`;
const docs = {
  '/': page(),
  '/no-module': page().replace(/<script type="module">[\s\S]*?<\/script>/, ''),
  '/stagger': page(`<div data-stagger id="list">${'<p data-enter="rise">x</p>'.repeat(10)}</div>
    <div data-stagger="diagonal" class="stg-test" id="grid">${'<p data-enter="rise">x</p>'.repeat(6)}</div>
    <div style="height:100vh"></div>`),
};

const server = createHttp((req, res) => {
  const u = new URL(req.url, 'http://x/');
  if (chunks.has(u.pathname)) { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(chunks.get(u.pathname)); }
  if (docs[u.pathname]) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(docs[u.pathname]); }
  const href = u.pathname === '/_image' ? u.searchParams.get('href') ?? '' : u.pathname;
  try { const b = readFileSync(decodeURIComponent(href).replace(/^\/@fs/, '').split('?')[0]); res.writeHead(200); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const failures = [];
async function test(name, fn, opts = {}, path = '/') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference', ...opts });
  const p = await context.newPage();
  try {
    await p.goto(base + path);
    await fn(p, context);
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`);
  } finally {
    await context.close();
  }
}

// Every [data-enter], with what a reader would see of it.
const states = (p) => p.evaluate(() => [...document.querySelectorAll('[data-enter]')].map((el) => {
  const cs = getComputedStyle(el);
  return {
    move: el.dataset.enter, in: el.hasAttribute('data-in'), still: el.hasAttribute('data-still'),
    opacity: Number(cs.opacity), translate: cs.translate, clip: cs.clipPath,
    top: el.offsetTop, left: el.offsetLeft, what: (el.textContent || '').trim().slice(0, 40),
  };
}));
const atRest = (s) => s.opacity === 1 && (s.translate === 'none' || s.translate === '0px') && (s.clip === 'none' || /^inset\(-[\d.]+(em|px)\)$/.test(s.clip));
const scrollThrough = async (p) => {
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= h; y += 400) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); }
};

await test('every entrance names a move from the vocabulary', async (p) => {
  const s = await states(p);
  assert.ok(s.length >= 18, `${s.length} entrances`);
  for (const x of s) assert.ok(['wipe', 'unmask', 'rise'].includes(x.move), x.move);
  const sections = await p.evaluate(() => [...document.querySelectorAll('main > section, main section[id]')].map((sec) => [sec.id, sec.querySelectorAll('[data-enter]').length]));
  for (const [id, n] of sections) assert.ok(n > 0, `${id} has entrances`);
});

await test('after scrolling through, everything is at rest', async (p) => {
  await scrollThrough(p);
  await p.waitForTimeout(1800);
  const bad = (await states(p)).filter((s) => !s.in || !atRest(s));
  assert.deepEqual(bad, []);
});

await test('an entrance never plays twice', async (p) => {
  await p.evaluate(() => {
    window.__removed = 0;
    new MutationObserver((ms) => ms.forEach((m) => { if (m.oldValue !== null && !m.target.hasAttribute('data-in')) window.__removed++; }))
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-in'], attributeOldValue: true });
  });
  await scrollThrough(p);
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(200);
  await scrollThrough(p);
  assert.equal(await p.evaluate(() => window.__removed), 0);
});

await test('no block moves in the layout', async (p, ctx) => {
  const still = await ctx.newPage();
  await still.emulateMedia({ reducedMotion: 'reduce' });
  await still.goto(base + '/');
  const before = (await states(still)).map((s) => [s.top, s.left]);
  await scrollThrough(p);
  await p.waitForTimeout(1800);
  assert.deepEqual((await states(p)).map((s) => [s.top, s.left]), before);
});

await test('reduced motion shows everything at once', async (p) => {
  assert.equal(await p.evaluate(() => document.documentElement.hasAttribute('data-anim')), false);
  const bad = (await states(p)).filter((s) => !atRest(s));
  assert.deepEqual(bad, []);
}, { reducedMotion: 'reduce' });

await test('without JS everything is visible', async (p) => {
  const bad = (await states(p)).filter((s) => !atRest(s));
  assert.deepEqual(bad, []);
}, { javaScriptEnabled: false });

await test('printing shows everything', async (p) => {
  await p.emulateMedia({ media: 'print' });
  const bad = (await states(p)).filter((s) => s.opacity !== 1 || s.clip !== 'none');
  assert.deepEqual(bad, []);
});

await test('landing on #work shows it at rest at once', async (p) => {
  const work = await p.evaluate(() => [...document.querySelectorAll('#work [data-enter]')]
    .filter((el) => el.getBoundingClientRect().top < innerHeight * 0.92 && el.getBoundingClientRect().bottom > 0)
    .map((el) => [el.hasAttribute('data-in'), el.hasAttribute('data-still'), getComputedStyle(el).opacity]));
  assert.ok(work.length > 0);
  for (const w of work) assert.deepEqual(w, [true, true, '1']);
}, {}, '/#work');

await test('a stagger group spaces its children 70ms apart, up to 490ms', async (p) => {
  await p.evaluate(() => document.getElementById('list').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await p.waitForTimeout(300);
  const d = (sel) => p.evaluate((sel) => [...document.querySelectorAll(`${sel} > [data-enter]`)].map((el) => el.style.getPropertyValue('--d')), sel);
  assert.deepEqual(await d('#list'), ['0ms', '70ms', '140ms', '210ms', '280ms', '350ms', '420ms', '490ms', '490ms', '490ms']);
  await p.evaluate(() => document.getElementById('grid').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await p.waitForTimeout(300);
  assert.deepEqual(await d('#grid'), ['0ms', '70ms', '140ms', '70ms', '140ms', '210ms']);
}, {}, '/stagger');

const opening = (p) => p.evaluate(() => [...document.querySelectorAll('[data-build] [data-enter]')].map((el) => {
  const cs = getComputedStyle(el);
  return { move: el.dataset.enter, d: el.style.getPropertyValue('--d'), in: el.hasAttribute('data-in'), still: el.hasAttribute('data-still'),
    opacity: Number(cs.opacity), translate: cs.translate, clip: cs.clipPath, what: (el.textContent || '').trim().slice(0, 30) };
}));

await test('the Opening builds on the first visit', async (p) => {
  await p.waitForFunction(() => document.querySelector('[data-build] h1')?.hasAttribute('data-in'));
  const h1 = await p.evaluate(() => {
    const el = document.querySelector('[data-build] h1');
    return { still: el.hasAttribute('data-still'), clip: getComputedStyle(el).clipPath, delay: getComputedStyle(el).transitionDelay };
  });
  assert.equal(h1.still, false, 'the headline plays rather than appearing');
  assert.doesNotMatch(h1.clip, /^inset\(-[\d.]+(em|px)\)$/, 'caught before the headline has unmasked');
  assert.match(h1.delay, /120ms|0\.12s/);
  const o = await opening(p);
  assert.deepEqual(o.map((x) => [x.move, x.d]).slice(0, 4), [['rise', '0ms'], ['unmask', '120ms'], ['wipe', '500ms'], ['rise', '620ms']]);
  assert.deepEqual(o.slice(4).map((x) => [x.move, x.d]), [['wipe', '700ms'], ['wipe', '770ms'], ['wipe', '840ms'], ['wipe', '910ms']]);
  await p.waitForTimeout(1700);
  assert.deepEqual((await opening(p)).filter((x) => !x.in || !atRest(x)), []);
});

await test('the build plays once per tab session', async (p) => {
  await p.waitForTimeout(1700);
  await p.reload();
  const o = await opening(p);
  assert.ok(o.length >= 8);
  for (const x of o) assert.deepEqual([x.in, x.still, x.opacity], [true, true, 1], x.what);
});

await test('a reload never flashes the Opening hidden', async (p) => {
  await p.waitForTimeout(1700);
  await p.addInitScript(() => {
    window.__min = 1;
    const t0 = performance.now();
    const tick = () => {
      const els = document.querySelectorAll('[data-build] [data-enter]');
      window.__seen = Math.max(window.__seen || 0, els.length);
      els.forEach((el) => {
        const cs = getComputedStyle(el);
        const hidden = Number(cs.opacity) < 1 || (cs.clipPath !== 'none' && !/^inset\(-[\d.]+(em|px)\)$/.test(cs.clipPath));
        if (hidden) window.__min = 0;
      });
      if (performance.now() - t0 < 600) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await p.reload();
  await p.waitForTimeout(700);
  assert.ok((await p.evaluate(() => window.__seen)) >= 8, 'the Opening was sampled');
  assert.equal(await p.evaluate(() => window.__min), 1);
});

await test('each section enters in its own way', async (p) => {
  const m = await p.evaluate(() => {
    const move = (el) => el?.dataset.enter ?? null;
    const q = (s) => document.querySelector(s);
    return {
      heads: ['h-about', 'h-proj', 'h-work', 'h-exp'].map((id) => move(document.getElementById(id).closest('[data-enter]'))),
      contactLabel: move(q('#h-con').parentElement.querySelector('p[data-enter]')),
      contactHeading: move(q('#h-con')),
      quote: [move(q('#about aside p')), q('#about aside p')?.style.getPropertyValue('--dur')],
      aboutParas: q('#about [data-stagger]') ? [...q('#about [data-stagger]').children].map(move) : null,
      projects: q('#projects [data-stagger]') ? [...q('#projects [data-stagger]').children].map(move) : null,
      cardsBare: [...document.querySelectorAll('a[data-case]')].every((a) => !a.hasAttribute('data-enter')),
      rows: q('#work [data-stagger]') ? [...document.querySelectorAll('#work [data-stagger] > details')].map(move) : null,
      openBody: move(q('#work details[open] > div')),
      grid: q('#explorations [data-stagger]')?.dataset.stagger ?? null,
      cells: q('#explorations [data-stagger]') ? [...q('#explorations [data-stagger]').children].map(move) : null,
    };
  });
  assert.deepEqual(m.heads, ['wipe', 'wipe', 'wipe', 'wipe'], 'section heads wipe');
  assert.equal(m.contactLabel, 'wipe');
  assert.equal(m.contactHeading, 'unmask');
  assert.deepEqual(m.quote, ['unmask', '1100ms']);
  assert.ok(m.aboutParas?.length >= 3 && m.aboutParas.every((x) => x === 'rise'), `about ${m.aboutParas}`);
  assert.ok(m.projects?.length === 4 && m.projects.every((x) => x === 'rise'), `projects ${m.projects}`);
  assert.ok(m.cardsBare, 'no entrance on a card itself: it owns the recede transition');
  assert.ok(m.rows?.length >= 3 && m.rows.every((x) => x === 'wipe'), `rows ${m.rows}`);
  assert.equal(m.openBody, 'rise');
  assert.equal(m.grid, 'diagonal');
  assert.ok(m.cells?.length >= 4 && m.cells.every((x) => x === 'rise'), `cells ${m.cells}`);
});

await test('a jump from the nav leaves nothing hidden', async (p) => {
  await p.click('a[href="#explorations"]');
  await p.waitForTimeout(1800);
  const above = (await states(p)).filter((s) => s.top + 40 < (s.scrollY ?? 0));
  const passed = await p.evaluate(() => [...document.querySelectorAll('[data-enter]')]
    .filter((el) => el.getBoundingClientRect().bottom < innerHeight)
    .filter((el) => !el.hasAttribute('data-in') || Number(getComputedStyle(el).opacity) < 1)
    .map((el) => el.textContent.trim().slice(0, 40)));
  assert.deepEqual(passed, [], 'every section the jump passed is at rest before any further scrolling');
  void above;
  await scrollThrough(p);
  await p.waitForTimeout(1800);
  assert.deepEqual((await states(p)).filter((s) => !s.in || !atRest(s)), []);
});

await test('a card clicked mid-entrance opens normally and finishes every entrance', async (p) => {
  await p.evaluate(() => document.getElementById('projects').scrollIntoView({ behavior: 'instant' }));
  await p.waitForTimeout(80);
  assert.ok(await p.evaluate(() => !!document.querySelector('#projects [data-enter]:not([data-done])')), 'an entrance is still running at the click');
  await p.click('a[data-case="vittles"]');
  await p.waitForFunction(() => !window.projects.isBusy());
  assert.equal(await p.evaluate(() => document.getElementById('case-vittles').open), true);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('[data-enter]:not([data-in])')].length), 0);
  const recede = await p.evaluate(() => getComputedStyle(document.querySelector('a[data-case="sizer"]')).transitionProperty);
  assert.match(recede, /opacity/, 'cards keep their own transition');
});

await test('every entrance still in flight transitions its own properties', async (p) => {
  const bad = await p.evaluate(() => [...document.querySelectorAll('[data-enter]:not([data-done])')]
    .map((el) => [el.dataset.enter, getComputedStyle(el).transitionProperty, el.className.slice(0, 40)])
    .filter(([move, props]) => !(props.includes('opacity') && props.includes('translate') && props.includes('clip-path'))));
  assert.deepEqual(bad, []);
});

await test('reloading a #fragment URL after scrolling elsewhere plays nothing already on screen', async (p) => {
  await p.goto(base + '/#about');
  await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('explorations').scrollIntoView({ behavior: 'instant' }));
  await p.waitForTimeout(1800);
  await p.reload();
  await p.waitForTimeout(150);
  const onScreen = await p.evaluate(() => [...document.querySelectorAll('[data-enter]')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight * 0.92 && r.bottom > 0; })
    .map((el) => [el.hasAttribute('data-still'), getComputedStyle(el).opacity, el.textContent.trim().slice(0, 30)]));
  assert.ok(onScreen.length > 0);
  assert.ok(await p.evaluate(() => document.getElementById('explorations').getBoundingClientRect().top < innerHeight), 'the reload stayed on Explorations');
  assert.deepEqual(onScreen.filter(([still, o]) => !still || o !== '1'), []);
});

await test('if the entrance module never runs, the page still shows', async (p) => {
  await p.waitForTimeout(3200);
  const bad = (await states(p)).filter((s) => !atRest(s));
  assert.deepEqual(bad.map((s) => s.what), []);
}, {}, '/no-module');

await test('on a phone, staggered items start their entrance on screen', async (p) => {
  await p.evaluate(() => {
    window.__starts = [];
    new MutationObserver((ms) => ms.forEach((m) => {
      const el = m.target;
      if (m.oldValue === null && el.hasAttribute('data-in') && !el.hasAttribute('data-still') && el.parentElement?.closest('[data-stagger]') === el.parentElement)
        window.__starts.push([el.textContent.trim().slice(0, 30), Math.round(el.getBoundingClientRect().top), innerHeight]);
    })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-in'], attributeOldValue: true });
  });
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= h; y += 60) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(25); }
  const starts = await p.evaluate(() => window.__starts);
  assert.ok(starts.length >= 10, `${starts.length} staggered starts`);
  assert.deepEqual(starts.filter(([, top, vh]) => top > vh), []);
}, { viewport: { width: 390, height: 844 } });

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('entrances ok');
