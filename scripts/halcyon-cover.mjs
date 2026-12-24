/**
 * The Halcyon cover: its real scene, with its real opening question and message
 * box laid back over it. Needs a GPU, so it uses the installed Chrome.
 *
 *   node scripts/halcyon-cover.mjs [mood 0..1] [output.png]
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:4321';
const mood = Number(process.argv[2] ?? 0.74);
const out = process.argv[3] ?? 'src/assets/explorations/halcyon-flower.png';

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 2 });
await page.goto(`${BASE}/explorations/halcyon-scene/`);
await page.waitForFunction(() => window.__w);
await page.addStyleTag({
  content: `
    astro-dev-toolbar, #after, #chips, #chat small { display: none !important }
    #chat header { visibility: hidden }
    #chat { opacity: 1 !important; padding-bottom: 44px !important; --col: 680px !important }
    #chat > * { transform: none !important; opacity: 1 !important; filter: none !important; transition: none !important }
    #chat h1 { color: #fff; max-width: none; margin-bottom: 26px; font-size: 54px; text-align: center; font-weight: 400;
      text-shadow: 0 2px 30px rgba(0,0,0,.55) }`,
});
await page.evaluate((m) => {
  window.__hold = 1;
  const w = window.__w;
  w.wake(null, () => {});
  w.setM(m);
  for (let i = 0; i < 1500; i++) w.step(1 / 60);
  w.draw();
}, mood);
await page.waitForTimeout(400);
await page.evaluate(() => window.__w.draw());
await page.screenshot({ path: out });
await browser.close();
