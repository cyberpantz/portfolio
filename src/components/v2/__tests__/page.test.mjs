// The real Projects section, rendered by Astro's container API through Vite
// with the site's compiled CSS, driven in chromium. Checks what the harness
// cannot: that the dialog the markup actually produces lets the grid show
// around the growing frame, and that the open case study has no holes.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer as createHttp } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
process.chdir(root);

// vite is astro's dependency, not the project's.
const fromAstro = createRequire(realpathSync(join(root, 'node_modules/astro/dist/index.js')));
const { createServer } = await import(pathToFileURL(fromAstro.resolve('vite')).href);
const { getViteConfig } = await import('astro/config');
const { getContainerRenderer } = await import('@astrojs/react');

const config = await getViteConfig({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })({
  mode: 'development',
  command: 'serve',
});
const vite = await createServer(config);
let pageHtml;
let css;
try {
  const { experimental_AstroContainer } = await vite.ssrLoadModule('astro/container');
  const react = getContainerRenderer();
  const container = await experimental_AstroContainer.create();
  container.addServerRenderer({ name: react.name, renderer: (await vite.ssrLoadModule(react.serverEntrypoint)).default });
  container.addClientRenderer({ name: react.name, entrypoint: react.clientEntrypoint });
  const Projects = (await vite.ssrLoadModule('/src/components/v2/Projects.astro')).default;
  pageHtml = await container.renderToString(Projects);
  css = (await vite.ssrLoadModule('/src/styles/v2.css?inline')).default;
} finally {
  await vite.close();
}
assert.ok(css.includes('.bg-paper'), 'compiled CSS carries the utilities');

// Split as the site's build splits it, so a request for Lev's chunk is visible.
const split = await build({
  entryPoints: { controller: join(root, 'src/components/v2/projects/controller.ts') },
  bundle: true,
  splitting: true,
  format: 'esm',
  outdir: '/js',
  write: false,
  metafile: true,
  logLevel: 'silent',
});
const chunks = new Map(split.outputFiles.map((f) => [f.path, f.text]));
const threeChunks = Object.entries(split.metafile.outputs)
  .filter(([, o]) => Object.keys(o.inputs).some((i) => i.includes('node_modules/three')))
  .map(([out]) => '/js/' + basename(out));
assert.ok(threeChunks.length && threeChunks.every((c) => chunks.has(c)), `three chunks are served: ${threeChunks}`);
assert.ok(!threeChunks.includes('/js/controller.js'), 'three sits outside the controller chunk');

const doc = `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><style>${css}</style></head>
<body><main>${pageHtml}</main><script type="module">import { initProjects } from '/js/controller.js'; window.projects = initProjects();</script></body></html>`;

// Images are served as their source files: astro's dev /_image URL carries
// the file path in `href`.
const server = createHttp((req, res) => {
  const u = new URL(req.url, base0);
  if (chunks.has(u.pathname)) {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    return res.end(chunks.get(u.pathname));
  }
  if (u.pathname === '/') {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(doc);
  }
  const href = u.pathname === '/_image' ? u.searchParams.get('href') ?? '' : u.pathname;
  const file = decodeURIComponent(href).replace(/^\/@fs/, '').split('?')[0];
  try {
    const body = readFileSync(file);
    res.writeHead(200, { 'content-type': file.endsWith('.png') ? 'image/png' : 'image/jpeg' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const base0 = 'http://127.0.0.1/';
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const failures = [];

async function test(name, fn, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference', ...opts });
  const page = await context.newPage();
  page.requested = [];
  page.on('request', (r) => page.requested.push(new URL(r.url()).pathname));
  await page.goto(base);
  try {
    await fn(page);
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`);
  } finally {
    await context.close();
  }
}

const idle = (page) => page.waitForFunction(() => !window.projects.isBusy());

// Freezes every animation on the page at the first time the frame is at least
// halfway, by width, from the card to the viewport.
async function freezeMidExpand(page, id) {
  return page.evaluate((id) => {
    const frame = document.querySelector(`#case-${id} [data-frame]`);
    const grow = frame.getAnimations()[0];
    const all = document.getAnimations();
    all.forEach((a) => a.pause());
    const from = Number(String(grow.effect.getKeyframes()[0].width).replace('px', ''));
    const mid = (from + innerWidth) / 2;
    let t = 0;
    for (; t <= 580; t += 5) {
      all.forEach((a) => { a.currentTime = t; });
      if (frame.getBoundingClientRect().width >= mid) break;
    }
    return t;
  }, id);
}

const transparent = (s) => s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none';

await test('every ancestor of the frame up to the dialog is transparent; the frame is not', async (page) => {
  await page.click('a[data-case="vittles"]');
  await freezeMidExpand(page, 'vittles');
  const chain = await page.evaluate(() => {
    const dlg = document.getElementById('case-vittles');
    const out = [];
    for (let el = dlg.querySelector('[data-frame]').parentElement; el; el = el.parentElement) {
      const s = getComputedStyle(el);
      out.push({ tag: el.tagName, cls: el.className, bg: s.backgroundColor, img: s.backgroundImage });
      if (el === dlg) break;
    }
    const f = getComputedStyle(dlg.querySelector('[data-frame]'));
    return { out, frame: f.backgroundColor, backdrop: getComputedStyle(dlg, '::backdrop').backgroundColor };
  });
  for (const a of chain.out) assert.ok(transparent({ backgroundColor: a.bg, backgroundImage: a.img }), `${a.tag}.${a.cls} paints ${a.bg} ${a.img}`);
  assert.equal(chain.out.at(-1).tag, 'DIALOG');
  assert.notEqual(chain.frame, 'rgba(0, 0, 0, 0)', 'the frame is opaque');
  assert.equal(chain.backdrop, 'rgba(0, 0, 0, 0)', 'backdrop paints nothing');
});

// The modal dialog makes the page beneath inert, so hit testing stops at the
// dialog: what is checked is that nothing the dialog holds paints over the
// card's box outside the frame, and that the card has not yet faded.
await test('a grid card shows beside the frame at mid-expand', async (page) => {
  await page.click('a[data-case="vittles"]');
  await freezeMidExpand(page, 'vittles');
  const seen = await page.evaluate(() => {
    const dlg = document.getElementById('case-vittles');
    const fr = dlg.querySelector('[data-frame]').getBoundingClientRect();
    const inFrame = (x, y) => x >= fr.left && x <= fr.right && y >= fr.top && y <= fr.bottom;
    for (const card of document.querySelectorAll('a[data-case]')) {
      const r = card.getBoundingClientRect();
      for (let y = Math.max(r.top, 0) + 8; y < Math.min(r.bottom, innerHeight); y += 24) {
        for (let x = r.left + 8; x < r.right; x += 24) {
          if (inFrame(x, y)) continue;
          const over = document.elementsFromPoint(x, y).filter((el) => {
            if (!dlg.contains(el)) return false;
            const s = getComputedStyle(el);
            return s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none';
          });
          return { id: card.dataset.case, opacity: Number(getComputedStyle(card).opacity), over: over.map((el) => el.tagName + '.' + el.className) };
        }
      }
    }
    return null;
  });
  assert.ok(seen, 'some card lies outside the frame');
  assert.deepEqual(seen.over, [], `nothing in the dialog paints over ${seen.id}`);
  assert.ok(seen.opacity > 0.2, `${seen.id} is still visible (opacity ${seen.opacity})`);
});

// The dialog cover asks for a 100vw source the card never loaded. Held back
// here, the frame must still show the poster while it grows.
await test('the frame shows the poster from the first frame, even while its own image loads', async (page) => {
  await page.route(/\/_image\?.*[?&]w=(1600|2000|2600)\b/, async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue().catch(() => {});
  });
  const card = page.locator('a[data-case="sizer"]');
  await card.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const img = document.querySelector('a[data-case="sizer"] [data-cover] img');
    return img.complete && img.naturalWidth > 0;
  });
  await page.mouse.move(1, 1);
  await card.click();
  await freezeMidExpand(page, 'sizer');
  const shown = await page.evaluate(() => {
    const frame = document.querySelector('#case-sizer [data-frame]');
    const img = frame.querySelector('img');
    return { loaded: img.complete && img.naturalWidth > 0, bg: getComputedStyle(frame).backgroundImage, src: img.currentSrc };
  });
  assert.ok(!shown.loaded, `the slow cover should still be loading (${shown.src})`);
  assert.match(shown.bg, /^url\(/, 'the frame shows the card image meanwhile');
});

await test('a step shows the next poster while its own image loads', async (page) => {
  await page.route(/\/_image\?.*[?&]w=(1600|2000|2600)\b/, async (route) => {
    await new Promise((r) => setTimeout(r, 6000));
    await route.continue().catch(() => {});
  });
  await page.locator('a[data-case="the-crumb"]').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const img = document.querySelector('a[data-case="the-crumb"] [data-cover] img');
    return img.complete && img.naturalWidth > 0;
  });
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.evaluate(() => document.querySelector('#case-vittles [data-cs-scroll]').scrollTo(0, 1e6));
  await page.click('#case-vittles button[data-step="1"]');
  await idle(page);
  const shown = await page.evaluate(() => {
    const frame = document.querySelector('#case-the-crumb [data-frame]');
    const img = frame.querySelector('img');
    return { loaded: img.complete && img.naturalWidth > 0, bg: getComputedStyle(frame).backgroundImage };
  });
  assert.ok(!shown.loaded, 'the slow cover should still be loading');
  assert.match(shown.bg, /^url\(/, 'the frame shows the card image meanwhile');
});

await test('once open, the case study has no holes from top to bottom', async (page) => {
  await page.click('a[data-case="the-crumb"]');
  await idle(page);
  const holes = await page.evaluate(async () => {
    const dlg = document.getElementById('case-the-crumb');
    const sc = dlg.querySelector('[data-cs-scroll]');
    const opaqueAt = (x, y) => {
      for (const el of document.elementsFromPoint(x, y)) {
        if (!dlg.contains(el)) return false;
        const s = getComputedStyle(el);
        if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && !/, 0\)$/.test(s.backgroundColor)) return true;
      }
      return false;
    };
    const out = [];
    for (let top = 0; top <= sc.scrollHeight; top += Math.round(innerHeight / 3)) {
      sc.scrollTop = top;
      await new Promise((r) => requestAnimationFrame(() => r()));
      for (const y of [2, innerHeight / 2, innerHeight - 2]) {
        for (const x of [2, innerWidth / 2, innerWidth - 20]) {
          if (!opaqueAt(x, y)) out.push(`${sc.scrollTop}:${x},${y}`);
        }
      }
    }
    return out;
  });
  assert.deepEqual(holes, []);
});

await test('previous and next step in the dialog; close returns to the stepped-to card, not receded', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.evaluate(() => document.querySelector('#case-vittles [data-cs-scroll]').scrollTo(0, 1e6));
  await page.click('#case-vittles button[data-step="1"]');
  await idle(page);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id)), ['case-the-crumb']);
  assert.equal(await page.evaluate(() => document.querySelector('a[data-case="the-crumb"]').dataset.recede), undefined);
  await page.click('#case-the-crumb [data-close]');
  await idle(page);
  assert.equal(await page.evaluate(() => document.querySelectorAll('dialog[open]').length), 0);
});

// The lightbox island is not hydrated here: a stand-in for its portal goes
// into the dialog, with its own Escape handling on the dialog element, where
// React's delegated listener sits.
async function stubLightbox(page, id) {
  await page.evaluate((id) => {
    const dlg = document.getElementById(`case-${id}`);
    const portal = document.createElement('div');
    portal.className = 'yarl__portal';
    portal.innerHTML = '<div class="yarl__root" tabindex="-1"><button type="button">Close lightbox</button></div>';
    dlg.append(portal);
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape' && portal.contains(e.target)) portal.remove(); });
    portal.querySelector('button').focus();
  }, id);
}

await test('Escape inside the lightbox closes the lightbox, not the case study', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await stubLightbox(page, 'vittles');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => !!document.querySelector('.yarl__portal')), false, 'the lightbox closed');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id)), ['case-vittles']);
  assert.equal(await page.evaluate(() => location.pathname), '/work/vittles');
});

await test('a cancel while the lightbox is open leaves the case study open', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await stubLightbox(page, 'vittles');
  const prevented = await page.evaluate(() => {
    const e = new Event('cancel', { cancelable: true });
    document.getElementById('case-vittles').dispatchEvent(e);
    return e.defaultPrevented;
  });
  await page.waitForTimeout(700);
  assert.equal(prevented, true, 'the browser is kept from closing the dialog');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id)), ['case-vittles']);
});

// Close is clicked in the same task that reads the collapse, so the card is
// measured right after the step, while any transition on it would still run.
// The page must then stay where the step left it once history is back at /.
async function closeAfterStepLandsInView(page) {
  assert.ok(await page.evaluate(() => document.querySelector('a[data-case="mealtrip"] [data-cover]').getBoundingClientRect().top > innerHeight), 'mealtrip starts out of view');
  await page.click('#case-vittles button[data-step="-1"]');
  await idle(page);
  const to = await page.evaluate(() => {
    document.querySelector('#case-mealtrip [data-close]').click();
    const a = document.querySelector('#case-mealtrip [data-frame]').getAnimations().find((x) => x.effect.getTiming().duration === 400);
    const k = a.effect.getKeyframes().at(-1);
    return Object.fromEntries(['top', 'left', 'width', 'height'].map((p) => [p, parseFloat(k[p])]));
  });
  await idle(page);
  await page.waitForFunction(() => location.pathname === '/');
  await page.waitForTimeout(700);
  const rest = await page.evaluate(() => {
    const r = document.querySelector('a[data-case="mealtrip"] [data-cover]').getBoundingClientRect();
    return { top: r.top, left: r.left, width: r.width, height: r.height, vh: innerHeight };
  });
  assert.ok(to.top >= 0 && to.top + to.height <= rest.vh, `the well is in view at collapse: ${JSON.stringify(to)}`);
  for (const p of ['top', 'left', 'width', 'height']) {
    assert.ok(Math.abs(to[p] - rest[p]) < 0.5, `collapse ${p} ${to[p]} matches the card at rest ${rest[p]}`);
  }
}

await test('closing after a step collapses onto the stepped-to card, in view and at rest', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await closeAfterStepLandsInView(page);
});

await test('reopened by Forward, a step then close still lands on the card in view', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.click('#case-vittles [data-close]');
  await idle(page);
  await page.waitForFunction(() => location.pathname === '/' && !document.querySelector('dialog[open]'));
  await page.evaluate(() => history.forward());
  await page.waitForFunction(() => document.getElementById('case-vittles').open && !window.projects.isBusy());
  await closeAfterStepLandsInView(page);
});

// The spec restores an entry's scroll before popstate; chromium does it after.
// Window listeners run in the order they were added, so one added before the
// controller's plays the spec's order: the page is already at the stale
// position when the controller sees popstate.
await test('in spec order (restore before popstate), close still lands on the card in view', async (page) => {
  await page.addInitScript(() => addEventListener('popstate', () => scrollTo({ top: 0, left: 0, behavior: 'instant' })));
  await page.reload();
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await closeAfterStepLandsInView(page);
});

await test('history scroll restoration is never left manual', async (page) => {
  const modes = [];
  modes.push(await page.evaluate(() => history.scrollRestoration));
  await page.click('a[data-case="vittles"]');
  await idle(page);
  modes.push(await page.evaluate(() => history.scrollRestoration));
  await page.click('#case-vittles button[data-step="1"]');
  await idle(page);
  modes.push(await page.evaluate(() => history.scrollRestoration));
  await page.click('#case-the-crumb [data-close]');
  await idle(page);
  await page.waitForFunction(() => location.pathname === '/');
  modes.push(await page.evaluate(() => history.scrollRestoration));
  assert.deepEqual(modes, ['auto', 'auto', 'auto', 'auto']);
});

for (const reducedMotion of ['no-preference', 'reduce']) {
  await test(`mid-step, a plain ground covers the page; after it the backdrop is clear again (${reducedMotion})`, async (page) => {
    await page.click('a[data-case="vittles"]');
    await idle(page);
    const opaque = /^rgb\(\d+, \d+, \d+\)$/;
    const mid = await page.evaluate(() => {
      const from = document.getElementById('case-vittles');
      from.querySelector('button[data-step="1"]').click();
      const fade = from.getAnimations().find((a) => a.effect.getTiming().duration === 220);
      fade.pause();
      fade.currentTime = 110;
      const bg = getComputedStyle(from, '::backdrop').backgroundColor;
      fade.play();
      return { bg, opacity: Number(getComputedStyle(from).opacity) };
    });
    assert.ok(mid.opacity < 1, `the outgoing dialog is fading (${mid.opacity})`);
    assert.match(mid.bg, opaque, `the backdrop is opaque mid-step: ${mid.bg}`);
    await idle(page);
    if (reducedMotion === 'reduce') {
      const incoming = await page.evaluate(async () => {
        const to = document.getElementById('case-the-crumb');
        const fade = to.getAnimations().find((a) => a.effect.getTiming().duration === 200);
        fade.pause();
        fade.currentTime = 100;
        const out = { bg: getComputedStyle(to, '::backdrop').backgroundColor, opacity: Number(getComputedStyle(to).opacity) };
        fade.play();
        await fade.finished;
        await new Promise((r) => requestAnimationFrame(() => r()));
        return out;
      });
      assert.ok(incoming.opacity < 1, `the incoming dialog is fading (${incoming.opacity})`);
      assert.match(incoming.bg, opaque, `the backdrop is opaque while the next fades in: ${incoming.bg}`);
    }
    const after = await page.evaluate(() => ({
      to: getComputedStyle(document.getElementById('case-the-crumb'), '::backdrop').backgroundColor,
      stepping: document.querySelectorAll('[data-stepping]').length,
    }));
    assert.equal(after.to, 'rgba(0, 0, 0, 0)', 'the stepped-to backdrop paints nothing');
    assert.equal(after.stepping, 0);
  }, { reducedMotion });
}

await test('a calm step out of a dialog still fading in keeps the ground', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.click('#case-vittles button[data-step="1"]');
  await idle(page);
  const seen = await page.evaluate(async () => {
    const b = document.getElementById('case-the-crumb');
    const fadeIn = b.getAnimations().find((a) => a.effect.getTiming().duration === 200);
    b.querySelector('button[data-step="1"]').click();
    fadeIn.finish();
    await fadeIn.finished;
    await new Promise((r) => setTimeout(r));
    return { stepping: b.hasAttribute('data-stepping'), bg: getComputedStyle(b, '::backdrop').backgroundColor };
  });
  assert.ok(seen.stepping, 'the outgoing dialog keeps its ground');
  assert.match(seen.bg, /^rgb\(\d+, \d+, \d+\)$/, seen.bg);
}, { reducedMotion: 'reduce' });

// Headless chromium hides scrollbars; a styled one with the flag dropped has width.
{
  const scrolly = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const page = await (await scrolly.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' })).newPage();
  const name = 'with a classic scrollbar, the frame starts on the card as it sits under the lock';
  try {
    await page.goto(base);
    await page.addStyleTag({ content: '::-webkit-scrollbar { width: 15px; background: #ccc; }' });
    assert.ok(await page.evaluate(() => innerWidth - document.documentElement.clientWidth) > 0, 'the page has a scrollbar');
    await page.waitForFunction(() => window.projects);
    const got = await page.evaluate(() => {
      document.querySelector('a[data-case="the-crumb"]').click();
      const k = document.querySelector('#case-the-crumb [data-frame]').getAnimations()[0].effect.getKeyframes()[0];
      const r = document.querySelector('a[data-case="the-crumb"] [data-cover]').getBoundingClientRect();
      return { from: { left: parseFloat(k.left), width: parseFloat(k.width) }, card: { left: r.left, width: r.width } };
    });
    assert.ok(Math.abs(got.from.left - got.card.left) < 0.5 && Math.abs(got.from.width - got.card.width) < 0.5, JSON.stringify(got));
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`);
  } finally {
    await scrolly.close();
  }
}

async function showLev(page) {
  await page.click('a[data-case="the-crumb"]');
  await idle(page);
  await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev]').scrollIntoView({ block: 'center' }));
}
const stillShown = (page) =>
  page.evaluate(async () => {
    const img = document.querySelector('#case-the-crumb [data-lev] img');
    await img.decode().catch(() => {});
    const r = img.getBoundingClientRect();
    return !img.hidden && r.width > 100 && r.height > 50 && img.naturalWidth > 0 && getComputedStyle(img).visibility === 'visible';
  });
const fetchedThree = (page) => page.requested.filter((p) => threeChunks.includes(p));

await test('Lev runs in 3D on a wide screen with a fine pointer', async (page) => {
  await showLev(page);
  await page.waitForFunction(() => document.querySelector('#case-the-crumb [data-lev] canvas'), null, { timeout: 8000 });
  assert.ok(fetchedThree(page).length > 0, 'three was fetched');
  assert.equal(await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev] img').hidden), true);
});

await test('no three under reduced motion', async (page) => {
  await showLev(page);
  await page.waitForTimeout(1200);
  assert.deepEqual(fetchedThree(page), []);
  assert.equal(await page.evaluate(() => document.querySelectorAll('canvas').length), 0);
  assert.ok(await stillShown(page), 'the still is visible');
}, { reducedMotion: 'reduce' });

await test('no three on a narrow screen', async (page) => {
  await showLev(page);
  await page.waitForTimeout(1200);
  assert.deepEqual(fetchedThree(page), []);
  assert.ok(await stillShown(page), 'the still is visible');
}, { viewport: { width: 600, height: 900 } });

await test('no three on a touch screen', async (page) => {
  await showLev(page);
  await page.waitForTimeout(1200);
  assert.deepEqual(fetchedThree(page), []);
  assert.ok(await stillShown(page), 'the still is visible');
}, { hasTouch: true, isMobile: true });

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('  ok  real case study markup');
