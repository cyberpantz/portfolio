// Every image imported by projectsV2.ts must exist, and every image in
// src/assets/projects must be imported by it.
import { build } from 'esbuild';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const entry = join(root, 'src/data/projectsV2.ts');
const failures = [];

try {
  await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    loader: { '.png': 'empty', '.jpg': 'empty', '.jpeg': 'empty', '.webp': 'empty' },
    logLevel: 'silent',
  });
} catch (err) {
  for (const e of err.errors ?? [{ text: String(err) }]) failures.push(e.text);
}

const source = readFileSync(entry, 'utf8');
const referenced = new Set(
  [
    ...source.matchAll(
      /^import\s+\w+\s+from\s+['"]\.\.\/assets\/projects\/([\w.-]+\.(?:png|jpe?g|webp))['"];?\s*$/gm,
    ),
  ].map((m) => m[1]),
);
for (const file of readdirSync(join(root, 'src/assets/projects')).filter((f) => /\.(png|jpe?g|webp)$/.test(f)).sort()) {
  if (!referenced.has(file)) failures.push(`src/assets/projects/${file} is not imported by projectsV2.ts`);
}

for (const f of failures) console.log(`  FAIL  ${f}`);
if (failures.length) process.exit(1);
console.log('  ok  project assets');
