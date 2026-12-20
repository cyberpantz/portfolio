// The site's Select, server-rendered then hydrated in chromium the way an
// Astro island is, with the site's compiled CSS.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer as createHttp } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const js = (await build({
  entryPoints: [join(here, 'select.fixture.tsx')], bundle: true, write: false, format: 'iife',
  jsx: 'automatic', loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
})).outputFiles[0].text;
const css = readFileSync(join(root, 'src/components/v2/select.css'), 'utf8');
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
const server = createHttp((_, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const failures = [];
async function test(name, fn, path = '') {
  const page = await (await browser.newContext()).newPage();
  try { await page.goto(base + path); await fn(page); console.log(`  ok  ${name}`); }
  catch (err) { failures.push(name); console.log(`  FAIL  ${name}\n${String(err.stack || err).replace(/^/gm, '        ')}`); }
  finally { await page.context().close(); }
}
const formValue = (p) => p.evaluate(() => new FormData(document.getElementById('f')).get('timeline'));
const shown = (p) => p.evaluate(() => document.getElementById('when').textContent.trim());
const open = (p) => p.evaluate(() => document.getElementById('when').getAttribute('aria-expanded'));

await test('before hydration it is a working native select', async (p) => {
  const ssr = await p.evaluate(() => window.__ssr);
  assert.match(ssr, /<select[^>]*name="timeline"/);
  assert.match(ssr, /<option[^>]*value="This quarter"/);
  assert.equal(await p.evaluate(() => document.querySelector('select[name="timeline"]').value), 'Within a month');
}, '?nojs');

await test('after hydration a labelled button stands in, and the form still carries the value', async (p) => {
  const b = await p.evaluate(() => {
    const el = document.getElementById('when');
    return [el.tagName, el.getAttribute('role'), el.getAttribute('aria-haspopup'), el.labels?.[0]?.textContent];
  });
  assert.deepEqual(b, ['BUTTON', 'combobox', 'listbox', 'Starting when']);
  assert.equal(await shown(p), 'Within a month');
  assert.equal(await formValue(p), 'Within a month');
  assert.equal(await p.evaluate(() => document.querySelector('select[name="timeline"]').tabIndex), -1, 'the native select is out of the tab order');
});

await test('clicking opens a list of every option, the chosen one marked', async (p) => {
  await p.click('#when');
  assert.equal(await open(p), 'true');
  const opts = await p.evaluate(() => [...document.querySelectorAll('#when-list [role=option]')].map((o) => [o.textContent.trim(), o.getAttribute('aria-selected')]));
  assert.deepEqual(opts, [['Now', 'false'], ['Within a month', 'true'], ['This quarter', 'false'], ['Exploring for later', 'false']]);
  await p.click('#when-list [role=option]:nth-child(3)');
  assert.equal(await open(p), 'false');
  assert.equal(await shown(p), 'This quarter');
  assert.equal(await formValue(p), 'This quarter');
});

await test('the keyboard does everything', async (p) => {
  await p.focus('#when');
  await p.keyboard.press('ArrowDown');
  assert.equal(await open(p), 'true');
  const active = () => p.evaluate(() => document.getElementById(document.getElementById('when').getAttribute('aria-activedescendant'))?.textContent.trim());
  assert.equal(await active(), 'Within a month', 'opens on the current choice');
  await p.keyboard.press('ArrowDown');
  assert.equal(await active(), 'This quarter');
  await p.keyboard.press('End');
  assert.equal(await active(), 'Exploring for later');
  await p.keyboard.press('Home');
  assert.equal(await active(), 'Now');
  await p.keyboard.press('Enter');
  assert.equal(await open(p), 'false');
  assert.equal(await formValue(p), 'Now');
  await p.keyboard.press('Space');
  assert.equal(await open(p), 'true');
  await p.keyboard.press('Escape');
  assert.equal(await open(p), 'false');
  assert.equal(await formValue(p), 'Now', 'Escape changes nothing');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'when', 'focus stays on the field');
  await p.keyboard.type('ex');
  assert.equal(await formValue(p), 'Exploring for later', 'typing a name picks it while closed');
});

await test('clicking elsewhere or tabbing away closes it', async (p) => {
  await p.click('#when');
  await p.mouse.click(760, 560);
  assert.equal(await open(p), 'false');
  await p.click('#when');
  await p.keyboard.press('Tab');
  assert.equal(await open(p), 'false');
});

await test('controlled, it reports the value and shows labels', async (p) => {
  assert.equal(await p.evaluate(() => document.getElementById('pick').textContent.trim()), 'Payroll');
  await p.click('#pick');
  await p.click('#pick-list [role=option]:first-child');
  assert.equal(await p.evaluate(() => document.getElementById('picked').textContent), 'a');
  assert.equal(await p.evaluate(() => document.getElementById('pick').textContent.trim()), 'Wages');
});

await test('no native select is left on the site', async () => {
  const files = ['src/components/v2/HireForm.tsx', 'src/components/v2/ContactForm.tsx', 'src/experiments/cap/figures.tsx'];
  for (const f of files) assert.doesNotMatch(readFileSync(join(root, f), 'utf8'), /<select[\s>]/, f);
});

await browser.close();
server.close();
if (failures.length) process.exit(1);
console.log('select ok');
