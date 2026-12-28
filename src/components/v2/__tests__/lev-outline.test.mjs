// Lev's outline, rendered: wherever he stands or however he moves, the
// outline runs all the way round him. Drawn with his body green and his
// outline magenta, a green pixel touching the floor is a gap in the outline.
// Tilts are what lose it, so the moods that tilt him are sampled across time.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const js = (await build({
  stdin: {
    contents: `
      import { createLevScene } from './lev-scene';
      import { chargeJump, createLevState, releaseJump, stepLev, steered, TOY_FLOOR } from './lev-state';
      const host = document.getElementById('host');
      const scene = createLevScene(host, { dough: '#00c000', eye: '#0000ff', outline: '#ff00ff', crust: '#0000ff', wheat: '#0000ff', warn: '#0000ff' }, { stage: true });
      const rng = () => 0.5;
      const step = (s, n) => { for (let i = 0; i < n; i++) stepLev(s, 1 / 60, rng); };
      const shot = (s) => {
        scene.render(s);
        const c = host.querySelector('canvas'), out = document.createElement('canvas');
        out.width = c.width; out.height = c.height;
        const g = out.getContext('2d');
        g.drawImage(c, 0, 0);
        return gaps(g.getImageData(0, 0, out.width, out.height));
      };
      // Green body pixels with floor within REACH px: no outline between them.
      const REACH = 1;
      function gaps({ data, width, height }) {
        const at = (x, y) => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; };
        const green = ([r, g, b, a]) => a > 200 && g > r + 50 && g > b + 50;
        const floor = ([r, g, b, a]) => a > 200 && r > 200 && g > 190 && b > 160 && Math.max(r, g, b) - Math.min(r, g, b) < 50;
        let n = 0;
        for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
          if (!green(at(x, y))) continue;
          let near = false;
          for (let dy = -REACH; dy <= REACH && !near; dy++) for (let dx = -REACH; dx <= REACH && !near; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx >= 0 && yy >= 0 && xx < width && yy < height && floor(at(xx, yy))) near = true;
          }
          if (near) n++;
        }
        let body = 0, x0 = width, x1 = 0, y0 = height, y1 = 0;
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (green(at(x, y))) {
          body++;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        // Outline thickness, px: below his middle, and out from either side at half height.
        const ink = ([r, g, b, a]) => a > 100 && r > g + 40 && b > g + 40;
        // From outside him inward along a line, the first run of outline.
        const run = (x, y, dx, dy) => {
          while (x >= 0 && y >= 0 && x < width && y < height && !ink(at(x, y))) { if (green(at(x, y))) return 0; x += dx; y += dy; }
          let t = 0;
          while (x >= 0 && y >= 0 && x < width && y < height && ink(at(x, y))) { t++; x += dx; y += dy; }
          return t;
        };
        const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
        const sides = [run(0, cy, 1, 0), run(width - 1, cy, -1, 0)];
        const bottom = run(cx, height - 1, 0, -1);
        return { gaps: n, body, sides, bottom };
      }
      window.__cases = () => {
        const out = {};
        const at = (x, z) => { const s = createLevState(0, { toy: true }); step(s, 60); s.hop.x = x; s.hop.z = z; step(s, 30); return s; };
        const [x0, x1] = TOY_FLOOR.x, [z0, z1] = TOY_FLOOR.z;
        out['at rest, middle'] = shot(at((x0 + x1) / 2, (z0 + z1) / 2));
        out['at rest, front edge'] = shot(at((x0 + x1) / 2, z1));
        out['at rest, front left corner'] = shot(at(x0, z1));
        out['at rest, back right corner'] = shot(at(x1, z0));
        const hop = at((x0 + x1) / 2, (z0 + z1) / 2);
        steered(hop, { x: 1, z: 0 });
        step(hop, 6);
        out['taking off sideways'] = shot(hop);
        step(hop, 10);
        out['mid-hop'] = shot(hop);
        const bump = at(x0, z1);
        steered(bump, { x: 0, z: 1 });
        step(bump, 4);
        out['squashed against the front edge'] = shot(bump);
        const cross = at(x1, (z0 + z1) / 2);
        for (let i = 0; i < 12 && cross.mood !== 'annoyed'; i++) { steered(cross, { x: 1, z: 0 }); step(cross, 90); }
        out['annoyed, puffed up'] = shot(cross);
        const dozy = at((x0 + x1) / 2, z1);
        for (let i = 0; i < 60 * 30 && dozy.mood !== 'sleepy'; i++) step(dozy, 1);
        step(dozy, 120);
        out['dozing'] = shot(dozy);
        const crouch = at((x0 + x1) / 2, z1);
        chargeJump(crouch);
        step(crouch, 40);
        out['crouched for a jump'] = shot(crouch);
        releaseJump(crouch);
        let low = 0;
        for (let i = 0; i < 240; i++) { step(crouch, 1); if (crouch.squash > low) { low = crouch.squash; if (crouch.hop.phase !== 'air' && i > 20) break; } }
        out['landing from a jump'] = shot(crouch);
        // Over time: the worst frame of a whole wobble, and of a whole hop.
        const worst = (s, frames) => {
          let w = null;
          for (let i = 0; i < frames; i += 3) { step(s, 3); const r = shot(s); if (!w || r.gaps > w.gaps) w = r; }
          return w;
        };
        const cross2 = at(x1, (z0 + z1) / 2);
        for (let i = 0; i < 12 && cross2.mood !== 'annoyed'; i++) { steered(cross2, { x: 1, z: 0 }); step(cross2, 90); }
        out['annoyed, wobbling, any frame'] = worst(cross2, 120);
        const hop2 = at(x0, (z0 + z1) / 2);
        steered(hop2, { x: 1, z: 1 });
        out['a diagonal hop, any frame'] = worst(hop2, 60);
        for (const mood of ['dizzy', 'curious']) {
          const m = at((x0 + x1) / 2, z1);
          m.mood = mood; m.moodUntil = m.now + 30; m.gaze.x = 0.8;
          out[mood + ', any frame'] = worst(m, 150);
        }
        return out;
      };`,
    resolveDir: join(here, '../lev'),
    loader: 'ts',
  },
  bundle: true, format: 'esm', write: false, logLevel: 'silent',
})).outputFiles[0].text;

const server = createServer((req, res) => {
  if (req.url === '/lev.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(js); }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(`<!DOCTYPE html><body style="margin:0"><div id="host" style="width:1000px;height:760px"></div><script type="module" src="/lev.js"></script></body>`);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch();
const failures = [];
try {
  const p = await browser.newPage({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.waitForFunction(() => window.__cases);
  const cases = await p.evaluate(() => window.__cases());
  for (const [name, { gaps, body, sides, bottom }] of Object.entries(cases)) {
    try {
      assert.ok(body > 2000, `${name}: Lev is in the picture (${body} px)`);
      assert.equal(gaps, 0, `${name}: ${gaps} px of body touch the floor with no outline between (outline ${bottom}px below him, ${sides.join('/')}px at his sides)`);
      console.log(`  ok  outline holds: ${name}`);
    } catch (e) {
      failures.push(name);
      console.log(`  FAIL  ${e.message}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
if (failures.length) process.exit(1);
console.log('lev outline ok');
