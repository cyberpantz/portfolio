// The shape and fixed values of PROJECTS_V2. Images load as { file: '<name>' }
// so figure sources can be checked by file name.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

const out = await build({
  entryPoints: [join(root, 'src/data/projectsV2.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
  plugins: [
    {
      name: 'image-names',
      setup(b) {
        b.onLoad({ filter: /\.(png|jpe?g|webp)$/ }, (args) => ({
          contents: `export default { file: ${JSON.stringify(basename(args.path))} };`,
          loader: 'js',
        }));
      },
    },
  ],
});
const mod = await import(
  'data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64')
);
const PROJECTS: any[] = mod.PROJECTS_V2;

let failed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ok  ${name}`);
  } catch (err) {
    failed++;
    console.log(`  FAIL  ${name}\n        ${(err as Error).message.split('\n').join('\n        ')}`);
  }
}
const byId = (id: string) => PROJECTS.find((p) => p.id === id);

check('order and numbering', () => {
  assert.deepEqual(
    PROJECTS.map((p) => p.id),
    ['vittles', 'the-crumb', 'sizer', 'mealtrip'],
  );
  assert.deepEqual(
    PROJECTS.map((p) => p.n),
    ['01', '02', '03', '04'],
  );
});

check('urls and calls to action', () => {
  assert.deepEqual(
    PROJECTS.map((p) => [p.id, p.url, p.cta]),
    [
      ['vittles', 'https://getvittles.com', 'Visit getvittles.com'],
      ['the-crumb', 'https://thecrumb.app', 'Visit thecrumb.app'],
      ['sizer', 'https://sizer.phranque-y.workers.dev', 'Visit Sizer'],
      ['mealtrip', null, null],
    ],
  );
});

const SPEC_SWATCHES: Record<string, string[]> = {
  'the-crumb': ['#faf7f2', '#f4e8ce', '#d9b382', '#8b5a2b', '#6f4520', '#5c7a8c', '#1f1b17'],
  vittles: ['#111f1b', '#172921', '#e8eee2', '#b4d49c', '#d9a862', '#f6f3ea', '#276244'],
  sizer: ['#202720', '#1d4e89', '#14713d', '#5c7000', '#8a5d00', '#b4530f', '#b3261e'],
  mealtrip: ['#111113', '#18181b', '#fafafa', '#9333ea', '#c084fc', '#16a34a', '#facc15'],
};

check('identity on every project', () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.identity).map((p) => p.id),
    ['vittles', 'the-crumb', 'sizer', 'mealtrip'],
  );
});

check('identity swatches match the spec', () => {
  for (const [id, hexes] of Object.entries(SPEC_SWATCHES)) {
    const colors = byId(id).identity.colors;
    assert.equal(colors.length, 7, `${id} swatch count`);
    for (const c of colors) assert.match(c.hex, /^#[0-9a-f]{6}$/, `${id} ${c.name}`);
    assert.deepEqual(
      colors.map((c: any) => c.hex),
      hexes,
      id,
    );
  }
});

check('identity has two type specimens', () => {
  for (const id of Object.keys(SPEC_SWATCHES)) {
    assert.equal(byId(id).identity.type.length, 2, id);
  }
});

check('character on the-crumb only, three panels', () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.character).map((p) => p.id),
    ['the-crumb'],
  );
  assert.deepEqual(
    byId('the-crumb').character.panels.map((x: any) => x.label),
    ['Dashboard', 'Ask Lev', 'A reply'],
  );
});

check('backstage on vittles only', () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.backstage).map((p) => p.id),
    ['vittles'],
  );
  const b = byId('vittles').backstage;
  assert.equal(b.eyebrow, 'Running the alpha');
  assert.equal(b.title, 'The admin');
  assert.equal(b.hero.label, 'Overview');
  assert.deepEqual(
    b.panels.map((x: any) => x.label),
    ['Flows', 'Models', 'Email'],
  );
});

check('backstage names no address but the sample one', () => {
  const b = byId('vittles').backstage;
  const texts = [
    ...b.paragraphs,
    ...[b.hero, ...b.panels].flatMap((x: any) => [x.caption, x.alt]),
  ];
  for (const t of texts) {
    const stripped = t.replaceAll('camper@example.com', '');
    assert.ok(!stripped.includes('@'), `contains @: ${t}`);
  }
});

check('cover framing and signature placement', () => {
  assert.deepEqual(
    PROJECTS.map((p) => [p.id, p.coverPos, p.sigAt]),
    [
      ['vittles', '50% 60%', 'top'],
      ['the-crumb', 'top', 'bottom'],
      ['sizer', '50% 50%', 'bottom'],
      ['mealtrip', 'center', 'bottom'],
    ],
  );
});

check('signature per project', () => {
  assert.deepEqual(
    PROJECTS.map((p) => p.signature),
    ['vittles', 'crumb', 'sizer', 'mealtrip'],
  );
});

check('every figure and panel has a caption and alt', () => {
  for (const p of PROJECTS) {
    const items = [
      ...p.shots,
      ...(p.character?.panels ?? []),
      ...(p.backstage ? [p.backstage.hero, ...p.backstage.panels] : []),
    ];
    assert.ok(p.shots.length > 0, `${p.id} has figures`);
    for (const f of items) {
      assert.ok(f.caption?.trim(), `${p.id} caption missing`);
      assert.ok(f.alt?.trim(), `${p.id} alt missing: ${f.caption}`);
      assert.ok(f.src?.file, `${p.id} src missing: ${f.caption}`);
    }
    assert.ok(p.cover?.file && p.coverAlt?.trim(), `${p.id} cover`);
    if (p.character) assert.ok(p.character.still?.file && p.character.stillAlt?.trim(), `${p.id} character still`);
  }
});

check("MealTrip's first figure is a pile of bare crops", () => {
  const f = byId('mealtrip').shots[0];
  assert.equal(f.src.file, 'mealtrip-pile.jpg');
  assert.equal(f.deal, 'pile');
  assert.deepEqual(
    f.layers.map((l: any) => l.src.file),
    ['faq', 'drinks', 'breakdown', 'invites', 'suggestions', 'community'].map((n) => `mealtrip-p-${n}.jpg`),
  );
  for (const l of f.layers) {
    assert.equal(l.label, undefined, `${l.src.file} has no browser bar`);
    assert.ok(l.w && typeof l.r === 'number' && l.r !== 0, `${l.src.file} has a width and a tilt`);
  }
  assert.equal(byId('the-crumb').shots[0].deal, undefined, 'the Crumb still deals onto one spot');
});

check("the Crumb's first figure is layered", () => {
  const f = byId('the-crumb').shots[0];
  assert.equal(f.src.file, 'crumb-progression.jpg');
  assert.deepEqual(
    f.layers.map((l: any) => [l.label, l.x, l.y, l.src.file]),
    [
      ['Day one', '5%', '5.83%', 'crumb-l0.jpg'],
      ['Three loaves', '23.13%', '29.17%', 'crumb-l1.jpg'],
      ['Six loaves', '41.25%', '52.5%', 'crumb-l2.jpg'],
    ],
  );
  const phones = byId('the-crumb').shots[1];
  assert.equal(phones.deal, 'phones');
  assert.equal(phones.src.file, 'crumb-phones.jpg');
  assert.deepEqual(phones.layers.map((l: any) => l.src.file), ['crumb-m-home.jpg', 'crumb-m-reading.jpg', 'crumb-m-aliquot.jpg']);
  for (const p of PROJECTS) {
    for (const s of p.shots.slice(p.id === 'the-crumb' ? 2 : p.id === 'mealtrip' ? 1 : 0)) {
      assert.equal(s.layers, undefined, `${p.id} ${s.caption}`);
    }
  }
});

check('engineering and a diagram on every project', () => {
  assert.deepEqual(
    PROJECTS.map((p) => [p.id, !!p.engineering, !!p.engineering?.caption]),
    [
      ['vittles', true, true],
      ['the-crumb', true, true],
      ['sizer', true, true],
      ['mealtrip', true, true],
    ],
  );
});

check('engineering stats: four, except none for MealTrip', () => {
  assert.deepEqual(
    PROJECTS.map((p) => [p.id, p.engineering.stats.length]),
    [
      ['vittles', 4],
      ['the-crumb', 4],
      ['sizer', 4],
      ['mealtrip', 0],
    ],
  );
});

check('engineering sections are filled in', () => {
  for (const p of PROJECTS) {
    const e = p.engineering;
    assert.match(e.accent, /^#[0-9a-f]{6}$/, `${p.id} accent`);
    assert.ok(e.lead.trim(), `${p.id} lead`);
    for (const k of ['decisions', 'testing', 'inApp', 'inBuild', 'stack']) assert.ok(e[k].length > 0, `${p.id} ${k}`);
    for (const x of [...e.decisions, ...e.testing, ...e.inApp, ...e.inBuild]) assert.ok(x.t.trim() && x.b.trim(), `${p.id}: ${x.t}`);
    for (const r of e.stack) assert.ok(r.layer.trim() && r.tools.trim() && r.note.trim(), `${p.id}: ${r.layer}`);
  }
});

// Counts of the repo itself go stale with the next commit; the copy may only
// carry numbers that change when a decision does.
check('engineering copy carries no repo counts', () => {
  const stale = /\b\d[\d,]*(?:[\s-]+[A-Za-z]+){0,2}?[\s-]+(?:lines?|commits?|tests?|test files?|migrations?|specs?|tables?|data models?|API routes?)\b/i;
  for (const bad of ['2,849 of 3,519 commits', '903 tests', '36 SQL migrations', '163 written specs', 'a 475-line file', '1,064 test files', '76 Postgres tables', '109 API routes']) {
    assert.match(bad, stale, `pattern misses "${bad}"`);
  }
  for (const p of PROJECTS) {
    const e = p.engineering;
    const copy = [
      e.lead,
      e.caption ?? '',
      ...e.stats.map((s: any) => `${s.v} ${s.l}`),
      ...[...e.decisions, ...e.testing, ...e.inApp, ...e.inBuild].flatMap((x: any) => [x.t, x.b]),
      ...e.stack.flatMap((r: any) => [r.tools, r.note]),
    ];
    for (const c of copy) assert.doesNotMatch(c, stale, `${p.id}: ${c}`);
  }
});

if (failed) process.exit(1);
