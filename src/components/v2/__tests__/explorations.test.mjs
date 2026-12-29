// The explorations list, as the index and the homepage read it.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({
  entryPoints: [join(here, '../../../data/explorations.ts')],
  bundle: true, write: false, format: 'esm', logLevel: 'silent',
  loader: { '.png': 'file' }, outdir: '/x',
});
const js = out.outputFiles.find((f) => f.path.endsWith('.js')).text;
const X = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

const failures = [];
const test = (name, fn) => {
  try { fn(); console.log(`  ok  ${name}`); } catch (e) { failures.push(name); console.log(`  FAIL  ${name}\n        ${e.message}`); }
};

test('every visible exploration has a page, a cover and alt text for it', () => {
  for (const e of X.VISIBLE_EXPLORATIONS) {
    assert.ok(e.url, `${e.id} has no url`);
    assert.ok(e.cover, `${e.id} has no cover`);
    assert.ok(e.coverAlt && e.coverAlt.length > 20, `${e.id} has no alt text`);
  }
});

test('every visible exploration names one or two primary technologies for its badges', () => {
  for (const e of X.VISIBLE_EXPLORATIONS) {
    assert.ok(Array.isArray(e.tech), `${e.id} has no tech`);
    assert.ok(e.tech.length >= 1 && e.tech.length <= 2, `${e.id} has ${e.tech.length} tech badges`);
    for (const t of e.tech) assert.ok(typeof t === 'string' && t.trim() === t && t.length > 0, `${e.id}: bad badge "${t}"`);
  }
});

test('each exploration is called the same type on its own page as in the grid', () => {
  for (const e of X.VISIBLE_EXPLORATIONS) {
    const page = readFileSync(join(here, '../../../..', `src/pages${e.url}.astro`), 'utf8');
    assert.equal(page.match(/<ExpChrome[^>]*\skind="([^"]+)"/)?.[1], e.type, e.id);
  }
});

for (const id of ['luna', 'ondral', 'timba']) test(`${id} is listed, and its page frames the game file that ships with the site`, () => {
  const game = X.VISIBLE_EXPLORATIONS.find((e) => e.id === id);
  assert.ok(game, `${id} is not a visible exploration`);
  assert.equal(game.url, `/explorations/${id}`);
  const root = join(here, '../../../..');
  const page = readFileSync(join(root, `src/pages/explorations/${id}.astro`), 'utf8');
  const src = page.match(/<iframe[^>]*\ssrc="([^"]+)"/)?.[1];
  assert.ok(src, 'the page has no iframe');
  assert.ok(existsSync(join(root, 'public', src.replace(/\/$/, '/index.html'))), `${src} is not in public/`);
  assert.match(page, /allow="[^"]*autoplay[^"]*fullscreen/, 'the frame must allow autoplay and fullscreen for the music and the F key');
  const og = page.match(/ogImage="([^"]+)"/)?.[1];
  assert.ok(og, 'the page has no share image of its own');
  assert.ok(existsSync(join(root, 'public', og)), `${og} is not in public/`);
});

test('¡Timba! ships every file it asks for, by a path that holds inside its own folder', () => {
  const root = join(here, '../../../../public/games/timba');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const imports = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  const seen = new Set();
  const need = (file, by) => {
    assert.ok(existsSync(file), `${by} asks for ${file.slice(root.length + 1)}`);
    if (seen.has(file) || !file.endsWith('.js') || file.includes('/lib/')) return;
    seen.add(file);
    for (const [, to] of readFileSync(file, 'utf8').matchAll(/(?:from|import) ?\(?'([^']+)'/g)) {
      const base = Object.keys(imports).find((k) => to === k || (k.endsWith('/') && to.startsWith(k)));
      need(base ? join(root, imports[base], to.slice(base.length)) : join(dirname(file), to), file.slice(root.length + 1));
    }
  };
  for (const [, to] of html.matchAll(/(?:src|href)="(?!https:)([^"]+)"/g)) {
    assert.ok(!to.startsWith('/'), `${to} would look outside the game's folder`);
    need(join(root, to), 'index.html');
  }
  assert.ok(seen.size > 10, `only ${seen.size} modules followed`);
});

if (failures.length) process.exit(1);
console.log('explorations ok');
