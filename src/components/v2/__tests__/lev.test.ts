// The Lev gate, and the rule that `three` reaches the Projects section only
// through lev/host.ts's dynamic import.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levMode, readLevEnv } from '../lev/gate.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

const all = { wide: true, fine: true, reduced: false, webgl2: true };
assert.equal(levMode(all), '3d');
assert.equal(levMode({ ...all, wide: false }), 'still');
assert.equal(levMode({ ...all, fine: false }), 'still');
assert.equal(levMode({ ...all, reduced: true }), 'still');
assert.equal(levMode({ ...all, webgl2: false }), 'still');
console.log('  ok  levMode');

// No probe context unless the media queries already allow 3D.
const fakeWin = (matching: string[]) => {
  let probes = 0;
  const win = {
    matchMedia: (m: string) => ({ matches: matching.includes(m) }),
    document: { createElement: () => { probes++; return { getContext: () => null }; } },
  } as unknown as Window;
  return { win, probes: () => probes };
};
const allow = ['(min-width: 768px)', '(any-pointer: fine)'];
for (const [name, matching] of [
  ['reduced', [...allow, '(prefers-reduced-motion: reduce)']],
  ['narrow', ['(any-pointer: fine)']],
  ['touch', ['(min-width: 768px)']],
] as const) {
  const f = fakeWin([...matching]);
  assert.equal(readLevEnv(f.win).webgl2, false);
  assert.equal(f.probes(), 0, `${name}: no WebGL probe`);
}
const ok = fakeWin(allow);
readLevEnv(ok.win);
assert.equal(ok.probes(), 1, 'probes when 3D is otherwise allowed');
console.log('  ok  WebGL2 probe only after the media queries pass');

// The experiments ship their own three; only the site shell and this section are checked.
const scanned = ['src/components', 'src/pages', 'src/layouts', 'src/data'];
const levDir = join(root, 'src/components/v2/lev');
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (p !== levDir && name !== 'node_modules') walk(p);
    } else if (/\.(ts|tsx|mjs|js|astro)$/.test(name) && !p.includes('__tests__')) files.push(p);
  }
};
for (const d of scanned) walk(join(root, d));
assert.ok(files.length > 20, `scanned ${files.length} files`);

const staticImport = /^\s*(?:import|export)\b[^(]*?(?:from\s*)?['"]([^'"]+)['"]/gm;
const offenders: string[] = [];
for (const f of files) {
  for (const m of readFileSync(f, 'utf8').matchAll(staticImport)) {
    const spec = m[1];
    if (spec === 'three' || spec.startsWith('three/') || /(^|\/)lev\/mount(\.ts)?$/.test(spec)) {
      offenders.push(`${relative(root, f)}: ${m[0].trim()}`);
    }
  }
}
assert.deepEqual(offenders, [], 'static imports of three or lev/mount');
console.log('  ok  no static import of three or lev/mount outside lev/');

// The same rule on the real module graph: the controller's own chunk carries no three.
const out = await build({
  entryPoints: [join(root, 'src/components/v2/projects/controller.ts')],
  bundle: true,
  splitting: true,
  format: 'esm',
  outdir: '/virtual',
  write: false,
  metafile: true,
  logLevel: 'silent',
});
const entry = Object.entries(out.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith('controller.ts'));
assert.ok(entry, 'controller chunk');
const threeIn = (o: { inputs: Record<string, unknown> }) => Object.keys(o.inputs).some((i) => i.includes('node_modules/three'));
assert.equal(threeIn(entry[1]), false, 'controller chunk carries no three');
assert.ok(
  Object.values(out.metafile.outputs).some(threeIn),
  'three is still bundled somewhere, behind the dynamic import',
);
assert.ok(
  entry[1].imports.some((i) => i.kind === 'dynamic-import'),
  'controller chunk reaches Lev through a dynamic import',
);
console.log('  ok  controller chunk loads three only on demand');
