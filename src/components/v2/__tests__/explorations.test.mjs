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

test('La luna no se vende is listed, and its page frames the game file that ships with the site', () => {
  const luna = X.VISIBLE_EXPLORATIONS.find((e) => e.id === 'luna');
  assert.ok(luna, 'luna is not a visible exploration');
  assert.equal(luna.url, '/explorations/luna');
  const root = join(here, '../../../..');
  const page = readFileSync(join(root, 'src/pages/explorations/luna.astro'), 'utf8');
  const src = page.match(/<iframe[^>]*\ssrc="([^"]+)"/)?.[1];
  assert.ok(src, 'the page has no iframe');
  assert.ok(existsSync(join(root, 'public', src.replace(/\/$/, '/index.html'))), `${src} is not in public/`);
  assert.match(page, /allow="[^"]*autoplay[^"]*fullscreen/, 'the frame must allow autoplay and fullscreen for the band and the F key');
  const og = page.match(/ogImage="([^"]+)"/)?.[1];
  assert.ok(og, 'the page has no share image of its own');
  assert.ok(existsSync(join(root, 'public', og)), `${og} is not in public/`);
});

if (failures.length) process.exit(1);
console.log('explorations ok');
