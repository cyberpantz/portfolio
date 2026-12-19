/**
 * Renders Lev's still, the picture that stands in for him wherever he does
 * not run live, from the same mount() the case study uses, in calm mode.
 *
 *   node scripts/lev-still.mjs
 *
 * Writes src/assets/projects/lev-still.png. The host is 530 CSS px wide
 * (46% of the 1152 px column) at 2x.
 */
import { build } from 'esbuild';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'src/assets/projects/lev-still.png');

const entry = `
  import { mount } from './mount';
  import { levStyle } from './palette';
  window.render = () => {
    const host = document.getElementById('host');
    host.style.cssText = levStyle('530px');
    return !!mount(host, { calm: true });
  };
`;
const js = (
  await build({
    stdin: { contents: entry, resolveDir: resolve(ROOT, 'src/components/v2/lev'), loader: 'ts' },
    bundle: true,
    write: false,
    format: 'iife',
    logLevel: 'silent',
  })
).outputFiles[0].text;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 800, height: 700 } });
await page.setContent('<body style="margin:0;background:transparent"><div id="host"></div></body>');
await page.addScriptTag({ content: js });
if (!(await page.evaluate(() => window.render()))) throw new Error('mount() returned null: no WebGL');
await page.locator('#host canvas').screenshot({ path: OUT, omitBackground: true });
await browser.close();
console.log(`wrote ${OUT}`);
