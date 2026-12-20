// The dialog controller against harness/index.html in chromium. Durations are
// read from each animation's timing, never measured with a clock.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');

const bundle = await build({
  entryPoints: [join(root, 'src/components/v2/projects/controller.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Projects',
  logLevel: 'silent',
});
const js = bundle.outputFiles[0].text;
const cursorBundle = await build({
  entryPoints: [join(root, 'src/components/v2/projects/cursor.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Cursor',
  logLevel: 'silent',
});
const cursorJs = cursorBundle.outputFiles[0].text;
const levJs = (
  await build({
    entryPoints: [join(root, 'src/components/v2/lev/host.ts')],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'Lev',
    logLevel: 'silent',
  })
).outputFiles[0].text;
const v2css = readFileSync(join(root, 'src/styles/v2.css'), 'utf8');
const projectsAstro = readFileSync(join(root, 'src/components/v2/Projects.astro'), 'utf8');
const rule = (src, needle) => src.match(new RegExp(`[^{}]*${needle}[^{}]*\\{[^}]*\\}`))?.[0];
const html = readFileSync(join(here, 'harness/index.html'), 'utf8');

const server = createServer((req, res) => {
  if (req.url === '/controller.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    res.end(js);
  } else if (req.url === '/lev.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    res.end(levJs);
  } else if (req.url === '/cursor.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    res.end(cursorJs);
  } else {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(html);
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// Every animate() call is logged, and every dialog.close() snapshots the
// animations on that dialog at the moment `open` goes.
const instrument = () => {
  window.__anims = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (k, o) {
    const t = typeof o === 'number' ? { duration: o } : o || {};
    window.__anims.push({ duration: Number(t.duration) || 0, delay: Number(t.delay) || 0, frame: this.hasAttribute('data-frame') });
    return animate.call(this, k, o);
  };
  window.__closes = [];
  const close = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close = function (...a) {
    window.__closes.push({
      id: this.id,
      anims: this.getAnimations({ subtree: true }).map((x) => ({
        duration: x.effect.getTiming().duration,
        state: x.playState,
      })),
    });
    return close.apply(this, a);
  };
};

const browser = await chromium.launch();
const failures = [];

async function test(name, fn, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: opts.reducedMotion ?? 'no-preference', ...opts.context });
  const page = await context.newPage();
  await page.addInitScript(instrument);
  await page.goto(base);
  await page.addStyleTag({ content: (v2css.match(/[^{}]*a\[data-case\][^{}]*\{[^}]*\}/g) ?? []).join('\n') + '\n/* */' });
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
const openIds = (page) => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id));
const path = (page) => page.evaluate(() => location.pathname);

await test('opens with expand', async (page) => {
  await page.click('a[data-case="vittles"]');
  const d = await page.evaluate(() =>
    document.querySelector('#case-vittles [data-frame]').getAnimations().map((a) => a.effect.getTiming().duration),
  );
  assert.deepEqual(d, [580]);
  assert.deepEqual(await openIds(page), ['case-vittles']);
  assert.equal(await path(page), '/work/vittles');
  assert.equal(await page.evaluate(() => document.body.dataset.lock), '1');
  await idle(page);
});

async function exitAnimates(page, exit, card) {
  await idle(page);
  await exit();
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  const shot = (await page.evaluate(() => window.__closes)).at(-1);
  assert.ok(shot, 'dialog.close() was called');
  assert.ok(
    shot.anims.some((a) => (a.duration === 400 || a.duration === 200) && a.state === 'finished'),
    `a finished collapse or fade at close: ${JSON.stringify(shot.anims)}`,
  );
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-case')), card);
  assert.equal(await page.evaluate(() => document.body.dataset.lock), undefined);
  assert.equal(await path(page), '/');
}

await test('every exit animates: close button', async (page) => {
  await page.click('a[data-case="vittles"]');
  await exitAnimates(page, () => page.click('#case-vittles .close'), 'vittles');
});

await test('every exit animates: Escape', async (page) => {
  await page.click('a[data-case="sizer"]');
  await exitAnimates(page, () => page.keyboard.press('Escape'), 'sizer');
});

await test('every exit animates: step to the end, then Back to all projects', async (page) => {
  await page.click('a[data-case="vittles"]');
  for (const id of ['vittles', 'the-crumb', 'sizer']) {
    await idle(page);
    await page.click(`#case-${id} [data-step="1"]`);
  }
  await idle(page);
  assert.deepEqual(await openIds(page), ['case-mealtrip']);
  await exitAnimates(page, () => page.click('#case-mealtrip [data-close]:not(.close)'), 'mealtrip');
});

await test('far close scrolls to the top and fades the frame in', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.evaluate(() => { document.querySelector('#case-vittles [data-cs-scroll]').scrollTop = 1500; });
  await page.evaluate(() => { window.__anims = []; });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  const anims = await page.evaluate(() => window.__anims);
  assert.ok(anims.some((a) => a.frame && a.duration === 160), JSON.stringify(anims));
  assert.ok(anims.some((a) => a.frame && a.duration === 400), JSON.stringify(anims));
  assert.ok(anims.some((a) => a.duration === 140), JSON.stringify(anims));
});

await test('steps wrap', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.click('#case-vittles [data-step="-1"]');
  await idle(page);
  assert.deepEqual(await openIds(page), ['case-mealtrip']);
  assert.equal(await path(page), '/work/mealtrip');
  await page.click('#case-mealtrip [data-step="1"]');
  await idle(page);
  await page.click('#case-vittles [data-step="1"]');
  await idle(page);
  assert.deepEqual(await openIds(page), ['case-the-crumb']);
  const anims = await page.evaluate(() => window.__anims.map((a) => a.duration));
  assert.ok(anims.includes(220) && anims.includes(1100), JSON.stringify(anims));
});

await test('ignores input while busy', async (page) => {
  await page.evaluate(() => {
    document.querySelector('a[data-case="vittles"]').click();
    setTimeout(() => document.querySelector('a[data-case="sizer"]').click(), 50);
  });
  await page.waitForTimeout(60);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.projects.isBusy()), true);
  await idle(page);
  assert.deepEqual(await openIds(page), ['case-vittles']);
  assert.equal(await path(page), '/work/vittles');
  assert.equal(await page.evaluate(() => window.projects.isBusy()), false);
});

await test('history follows steps', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.click('#case-vittles [data-step="1"]');
  await idle(page);
  await page.click('#case-the-crumb [data-step="1"]');
  await idle(page);
  assert.equal(await path(page), '/work/sizer');
  for (const [want, p] of [['case-the-crumb', '/work/the-crumb'], ['case-vittles', '/work/vittles'], ['', '/']]) {
    await page.evaluate(() => history.back());
    await page
      .waitForFunction(
        ([w, p]) =>
          !window.projects.isBusy() &&
          location.pathname === p &&
          [...document.querySelectorAll('dialog[open]')].map((d) => d.id).join() === w,
        [want, p],
        { timeout: 3000 },
      )
      .catch(async () => assert.fail(`after Back: want ${want || 'none'} at ${p}, got ${await openIds(page)} at ${await path(page)}`));
  }
  assert.equal(await page.evaluate(() => document.body.dataset.lock), undefined);
});

await test('disposers run on step and on close', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.evaluate(() => {
    window.__disposed = [];
    Projects.onDispose(() => window.__disposed.push('a'));
  });
  await page.click('#case-vittles [data-step="1"]');
  await idle(page);
  assert.deepEqual(await page.evaluate(() => window.__disposed), ['a']);
  await page.evaluate(() => Projects.onDispose(() => window.__disposed.push('b')));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  assert.deepEqual(await page.evaluate(() => window.__disposed), ['a', 'b']);
});

// Lev is the only canvas in the harness. Each visit to The Crumb scrolls him
// into view and waits for him to mount, so every lap really builds a scene.
await test('one canvas after ten laps', async (page) => {
  await page.evaluate(() => {
    window.__maxCanvas = 0;
    new MutationObserver(() => {
      window.__maxCanvas = Math.max(window.__maxCanvas, document.querySelectorAll('canvas').length);
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.click('a[data-case="vittles"]');
  await idle(page);
  let mounts = 0;
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => window.projects.step(1));
    await idle(page);
    if (mounts) {
      const lost = await page.evaluate(() => window.__lapCanvas?.getContext('webgl2').isContextLost());
      if (lost !== undefined) assert.equal(lost, true, `the canvas left at step ${i + 1} still holds its GL context`);
      await page.evaluate(() => { window.__lapCanvas = undefined; });
    }
    if ((await openIds(page))[0] === 'case-the-crumb') {
      await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev]').scrollIntoView({ block: 'center' }));
      await page.waitForFunction(() => document.querySelector('#case-the-crumb [data-lev] canvas'), null, { timeout: 5000 });
      assert.equal(await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev] img').hidden), true, 'the still gives way');
      await page.evaluate(() => { window.__lapCanvas = document.querySelector('#case-the-crumb [data-lev] canvas'); });
      mounts++;
    }
    assert.ok((await page.evaluate(() => document.querySelectorAll('canvas').length)) <= 1, `step ${i + 1}`);
  }
  assert.equal(mounts, 10);
  await page.evaluate(() => window.projects.step(1));
  await idle(page);
  await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev]').scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 5000 });
  await page.evaluate(() => { window.__lapCanvas = document.querySelector('canvas'); });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  assert.equal(await page.evaluate(() => document.querySelectorAll('canvas').length), 0);
  assert.equal(await page.evaluate(() => window.__maxCanvas), 1);
  assert.equal(await page.evaluate(() => window.__lapCanvas.getContext('webgl2').isContextLost()), true, 'close releases the GL context');
  assert.equal(await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev] img').hidden), false, 'the still is back');
});

await test('live Lev keeps the still\'s description on his host', async (page) => {
  await page.click('a[data-case="the-crumb"]');
  await idle(page);
  await page.evaluate(() => document.querySelector('#case-the-crumb [data-lev]').scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('#case-the-crumb [data-lev] canvas'), null, { timeout: 5000 });
  const live = await page.evaluate(() => {
    const host = document.querySelector('#case-the-crumb [data-lev]');
    return { role: host.getAttribute('role'), label: host.getAttribute('aria-label') };
  });
  assert.deepEqual(live, { role: 'img', label: 'Lev' });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  const still = await page.evaluate(() => {
    const host = document.querySelector('#case-the-crumb [data-lev]');
    return { role: host.getAttribute('role'), label: host.getAttribute('aria-label') };
  });
  assert.deepEqual(still, { role: null, label: null }, 'back to the still, its alt describes it');
});

await test('disposing before the import resolves mounts nothing', async (page) => {
  await page.addScriptTag({ url: '/lev.js' });
  const canvases = await page.evaluate(async () => {
    const host = document.querySelector('#case-the-crumb [data-lev]');
    document.getElementById('case-the-crumb').show();
    const dispose = Lev.watchLev(host);
    host.dispatchEvent(new CustomEvent('lev:reveal', { detail: { delay: 0 } }));
    dispose();
    await new Promise((r) => setTimeout(r, 300));
    return document.querySelectorAll('canvas').length;
  });
  assert.equal(canvases, 0);
});

await test('reduced motion', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.click('#case-vittles [data-step="1"]');
  await idle(page);
  await page.evaluate(() => { document.querySelector('#case-the-crumb [data-cs-scroll]').scrollTop = 3000; });
  await page.waitForTimeout(50);
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('#case-the-crumb [data-in]')].filter((el) => getComputedStyle(el).opacity !== '1').length,
  );
  assert.equal(hidden, 0);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  const anims = await page.evaluate(() => window.__anims);
  assert.ok(anims.length > 0, 'something fades');
  const long = anims.filter((a) => a.duration + a.delay > 240);
  assert.deepEqual(long, []);
  const [shot] = await page.evaluate(() => window.__closes.filter((c) => c.id === 'case-the-crumb'));
  assert.ok(shot.anims.some((a) => a.duration === 200), JSON.stringify(shot.anims));
}, { reducedMotion: 'reduce' });

await test('a dialog without a frame opens plainly', async (page) => {
  await page.evaluate(() => document.querySelector('#case-sizer [data-frame]').removeAttribute('data-frame'));
  await page.click('a[data-case="sizer"]');
  await idle(page);
  assert.deepEqual(await openIds(page), ['case-sizer']);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  assert.equal(await path(page), '/');
});

await test('modified clicks are left alone', async (page) => {
  await page.evaluate(() => {
    const a = document.querySelector('a[data-case="vittles"]');
    a.addEventListener('click', (e) => { window.__prevented = e.defaultPrevented; e.preventDefault(); });
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
  });
  assert.equal(await page.evaluate(() => window.__prevented), false);
  assert.deepEqual(await openIds(page), []);
});

await test('other dialogs are left alone', async (page) => {
  await page.evaluate(() => document.getElementById('other').showModal());
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.getElementById('other').open), false);
  assert.equal(await page.evaluate(() => window.__anims.length), 0);
});

const cursorState = (page) =>
  page.evaluate(() => {
    const el = document.querySelector('[data-cursor]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      shown: el.hasAttribute('data-show'),
      hidden: el.getAttribute('aria-hidden'),
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
    };
  });

const coverCentre = (page, id) =>
  page.evaluate((i) => {
    const r = document.querySelector(`a[data-case="${i}"] [data-cover]`).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, id);

await test('custom cursor follows the pointer inside a cover only', async (page) => {
  const c = await coverCentre(page, 'sizer');
  await page.mouse.move(c.x, c.y);
  await page.mouse.move(c.x + 20, c.y + 10);
  await page.waitForFunction(() => document.querySelector('[data-cursor]')?.hasAttribute('data-show'));
  let s = await cursorState(page);
  assert.equal(s.hidden, 'true');
  assert.ok(Math.abs(s.x - (c.x + 20)) < 2 && Math.abs(s.y - (c.y + 10)) < 2, JSON.stringify(s));
  await page.mouse.move(c.x + 30, c.y + 12);
  s = await cursorState(page);
  assert.ok(Math.abs(s.x - (c.x + 30)) < 2, 'follows');
  await page.mouse.move(5, 5);
  await page.waitForFunction(() => !document.querySelector('[data-cursor]').hasAttribute('data-show'));
  const look = await page.evaluate(() => {
    const el = document.querySelector('[data-cursor]');
    return { text: el.textContent.trim(), rings: el.querySelectorAll('i').length };
  });
  assert.deepEqual(look, { text: '', rings: 2 }, 'a wordless dot with two rings');
  assert.match(v2css, /\[data-cursor\] i \{[^}]*animation: cursor-ring [^}]*infinite/, 'the rings pulse');
  assert.match(v2css, /\[data-cursor\] i \+ i \{ animation-delay: [\d.]+s; \}/, 'out of step with each other');
  assert.match(v2css, /@keyframes cursor-ring \{/);
});

await test('custom cursor stays away on coarse pointers', async (page) => {
  const c = await coverCentre(page, 'vittles');
  await page.mouse.move(c.x, c.y);
  await page.mouse.move(c.x + 5, c.y + 5);
  assert.equal(await page.evaluate(() => matchMedia('(any-pointer: coarse)').matches), true);
  assert.equal(await page.evaluate(() => !!document.querySelector('[data-cursor]')), false);
}, { context: { hasTouch: true } });

await test('custom cursor stays away under reduced motion', async (page) => {
  const c = await coverCentre(page, 'vittles');
  await page.mouse.move(c.x, c.y);
  await page.mouse.move(c.x + 5, c.y + 5);
  assert.equal(await page.evaluate(() => !!document.querySelector('[data-cursor]')), false);
}, { reducedMotion: 'reduce' });

await test('custom cursor hides while a case study is open', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  const c = await coverCentre(page, 'sizer');
  await page.mouse.move(c.x, c.y);
  await page.mouse.move(c.x + 5, c.y + 5);
  assert.notEqual((await cursorState(page))?.shown, true);
});

const coverCursor = (page) =>
  page.evaluate(() => getComputedStyle(document.querySelector('a[data-case] [data-cover]')).cursor);

await test('native cursor hides over covers only while the disc runs', async (page) => {
  assert.equal(await coverCursor(page), 'none');
});

await test('native cursor stays on a touch laptop with a fine primary pointer', async (page) => {
  assert.equal(await page.evaluate(() => matchMedia('(any-pointer: coarse)').matches), true);
  assert.notEqual(await coverCursor(page), 'none');
}, { context: { hasTouch: true } });

await test('native cursor stays under reduced motion', async (page) => {
  assert.notEqual(await coverCursor(page), 'none');
}, { reducedMotion: 'reduce' });

await test('opening recedes the other cards; closing brings them back', async (page) => {
  const receded = () => page.evaluate(() => [...document.querySelectorAll('a[data-case]')].filter((a) => a.dataset.recede === 'true').map((a) => a.dataset.case));
  await page.click('a[data-case="vittles"]');
  await idle(page);
  assert.deepEqual(await receded(), ['the-crumb', 'sizer', 'mealtrip']);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('a[data-case="sizer"]')).opacity), '0');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('case-vittles')).backgroundColor), 'rgba(0, 0, 0, 0)');
  await page.click('#case-vittles [data-close]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await idle(page);
  assert.deepEqual(await receded(), []);
});

await test('closing clears the recede before the collapse ends', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  await page.evaluate(() => { window.__during = null; const d = document.getElementById('case-vittles'); const c = HTMLDialogElement.prototype.close; HTMLDialogElement.prototype.close = function (...a) { window.__during = document.querySelectorAll('a[data-recede="true"]').length; return c.apply(this, a); }; });
  await page.click('#case-vittles [data-close]');
  await idle(page);
  assert.equal(await page.evaluate(() => window.__during), 0);
});

await test('no recede under reduced motion', async (page) => {
  await page.click('a[data-case="vittles"]');
  await idle(page);
  assert.equal(await page.evaluate(() => document.querySelectorAll('a[data-recede]').length), 0);
}, { reducedMotion: 'reduce' });

await test('the case dialog and its backdrop paint nothing', () => {
  const tag = projectsAstro.match(/<dialog[^>]*>/)[0];
  assert.ok(!/bg-cs-ground/.test(tag), 'dialog must not carry the ground');
  assert.match(rule(v2css, 'dialog\\.cs::backdrop') ?? '', /background:\s*transparent/);
});

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('  ok  dialog controller');
