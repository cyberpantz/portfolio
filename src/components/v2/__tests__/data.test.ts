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
};

check('identity on vittles, the-crumb and sizer only', () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.identity).map((p) => p.id),
    ['vittles', 'the-crumb', 'sizer'],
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
      ['mealtrip', 'top', 'bottom'],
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
  for (const p of PROJECTS) {
    for (const s of p.shots.slice(p.id === 'the-crumb' ? 1 : 0)) {
      assert.equal(s.layers, undefined, `${p.id} ${s.caption}`);
    }
  }
});

if (failed) process.exit(1);
