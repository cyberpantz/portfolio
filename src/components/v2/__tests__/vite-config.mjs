// The site's Vite config for a test's own server. The cache must not be the
// default node_modules/.vite: a running `pnpm dev` serves from it, and
// rewriting it leaves open pages with two copies of React.
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getViteConfig } from 'astro/config';

export async function testViteConfig() {
  const cacheDir = join(tmpdir(), `portfolio-test-vite-${process.pid}`);
  process.on('exit', () => rmSync(cacheDir, { recursive: true, force: true }));
  const config = await getViteConfig({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', cacheDir })({
    mode: 'development',
    command: 'serve',
  });
  assert.equal(config.cacheDir, cacheDir, 'the test server must keep out of the dev server’s cache');
  return config;
}
