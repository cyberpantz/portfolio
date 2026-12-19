// The real Projects section, rendered by Astro's container API through Vite
// with the site's compiled CSS, driven in chromium. Checks what the harness
// cannot: that the dialog the markup actually produces lets the grid show
// around the growing frame, and that the open case study has no holes.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer as createHttp } from 'node:http';
import { createRequire } from 'node:module';
import { realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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

const controller = (
  await build({
    entryPoints: [join(root, 'src/components/v2/projects/controller.ts')],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'Projects',
    logLevel: 'silent',
  })
).outputFiles[0].text;

const doc = `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><style>${css}</style></head>
<body><main>${pageHtml}</main><script>${controller}</script><script>window.projects = Projects.initProjects();</script></body></html>`;

const server = createHttp((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(doc);
  } else {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const failures = [];

async function test(name, fn, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference', ...opts });
  const page = await context.newPage();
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

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('  ok  real case study markup');
