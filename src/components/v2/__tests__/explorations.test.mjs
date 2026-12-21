// The explorations list, as the index and the homepage read it.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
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

if (failures.length) process.exit(1);
console.log('explorations ok');
