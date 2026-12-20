// stepFor is pure; onScroll runs against a fake scroller.
import assert from 'node:assert/strict';
import { EASE, EXIT, POP, coverLift, phoneStack, pileSpec, stepFor, onScroll } from '../projects/motion.ts';

const rise = stepFor('rise', 420, 0, 1)!;
assert.equal(rise.duration, 780);
assert.equal(rise.delay, 420);
assert.equal(rise.easing, EASE);
assert.equal(rise.keyframes[0].transform, 'translateY(105%)');

const fade = stepFor('fade', 600, 0, 1)!;
assert.equal(fade.duration, 620);
assert.equal(fade.easing, EASE);
assert.equal(stepFor('rule', 0, 0, 1)!.duration, 720);

const wipe = stepFor('wipe', 0, 0, 1)!;
assert.equal(wipe.duration, 640);
assert.equal(wipe.keyframes[0].clipPath, 'inset(100% 0 0 0)');

const pop = stepFor('pop', 0, 0, 1)!;
assert.equal(pop.duration, 440);
assert.equal(pop.easing, POP);

const stamp = stepFor('stamp', 0, 0, 1)!;
assert.equal(stamp.duration, 360);
assert.equal(stamp.easing, 'cubic-bezier(0.3, 1.4, 0.5, 1)');
assert.equal(stamp.keyframes.at(-1)!.transform, 'rotate(-6deg) scale(1)');

const scan = stepFor('scan', 0, 0, 1)!;
assert.equal(scan.duration, 1000);
assert.equal(scan.easing, 'linear');

const draw = stepFor('draw', 0, 0, 1, 321)!;
assert.equal(draw.easing, EXIT);
assert.equal(draw.keyframes[0].strokeDashoffset, 321);
assert.equal(draw.keyframes[1].strokeDashoffset, 0);

assert.equal(stepFor('rise', 100, -200, 1)!.delay, 0);
const half = stepFor('fade', 600, 0, 0.5)!;
assert.equal(half.duration, 310);
assert.equal(half.delay, 300);
assert.equal(stepFor('nope', 0, 0, 1), null);

function scroller(calm: boolean) {
  const bar = { style: { transform: '' } };
  const el = {
    scrollTop: 500, clientHeight: 500, scrollHeight: 1000,
    querySelector: (s: string) => (s === '[data-prog]' ? bar : null),
    querySelectorAll: () => [],
  };
  (globalThis as any).window = { matchMedia: () => ({ matches: calm }) };
  return { el, bar };
}
let s = scroller(false);
onScroll(s.el as any, null);
assert.equal(s.bar.style.transform, 'scaleX(1)');
s = scroller(true);
onScroll(s.el as any, null);
assert.equal(s.bar.style.transform, '');

// coverLift: the MealTrip box on a 2400x1500 cover under a 360px-tall, 660px-wide panel.
const BOX = [0.229, 0.248, 0.76, 0.785];
const at = (fw: number, fh: number, panelH: number, panelW = 660) => {
  const { lift, scale } = coverLift(fw, fh, 2400, 1500, BOX, fh - panelH, panelW);
  const k = Math.max(fw / 2400, fh / 1500);
  const oy = (fh - 1500 * k) / 2;
  return { lift, scale, top: scale * (oy + BOX[1] * 1500 * k) - lift, bottom: scale * (oy + BOX[3] * 1500 * k) - lift, floor: fh - panelH - 32 };
};
for (const [fw, fh] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 1366], [2560, 1080]]) {
  const r = at(fw, fh, 360);
  if (r.lift || r.scale !== 1) {
    assert.ok(r.bottom <= r.floor + 1 || (r.scale === 0.6 && r.bottom < r.floor + 32), `${fw}x${fh}: headline ends ${r.bottom.toFixed(0)}, panel gap at ${r.floor}`);
    assert.ok(r.top >= 72 - 1 || r.scale === 0.6, `${fw}x${fh}: headline starts at ${r.top.toFixed(0)}, under the top bar`);
  }
}
assert.deepEqual(coverLift(1440, 900, 2400, 1500, BOX, 540, 200), { lift: 0, scale: 1 }, 'a panel left of the headline needs no lift');
assert.deepEqual(coverLift(1440, 900, 2400, 1500, BOX, 880, 660), { lift: 0, scale: 1 }, 'a panel below the headline needs no lift');
assert.equal(coverLift(390, 560, 2400, 1500, BOX, 100, 390).scale, 0.6, 'never shrinks below 0.6');
const tall = coverLift(1440, 1400, 2400, 1500, BOX, 1040, 660);
assert.equal(tall.scale, 1, 'room to rise means no shrink');

// pileSpec: every card starts off a 1000x750 stage, from a different side, one after another.
{
  const specs = Array.from({ length: 6 }, (_, i) => pileSpec(i, 6, 1000, 750, 1));
  const starts = specs.map((s) => s.from.match(/translate\((-?\d+)px, (-?\d+)px\)/)!.slice(1).map(Number));
  for (const [dx, dy] of starts) assert.ok(Math.abs(dx) > 1000 * 0.55 || Math.abs(dy) > 750 * 0.55, `starts off stage: ${dx}, ${dy}`);
  const sides = new Set(starts.map(([dx, dy]) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'b' : 't')));
  assert.ok(sides.size >= 3, `cards come from ${[...sides].join('')}`);
  specs.slice(1).forEach((s, i) => assert.ok(s.at > specs[i].at && s.lands < specs[i].at + 2 * s.flight, 'overlapping arrivals'));
  assert.equal(pileSpec(2, 6, 1000, 750, 0.5).flight, 280);
}

// phoneStack: phones rise in turn into a tipped stack, then spread together and rest flat.
{
  const ph = [0, 1, 2].map((i) => phoneStack(i, 3, (1 - i) * 270, 0, 1000, 750, 1));
  assert.ok(ph.every((p) => p.duration === ph[0].duration), 'one shared timeline, so they spread together');
  for (const p of ph) {
    assert.equal(p.keyframes.at(-1)!.transform, 'none');
    assert.match(String(p.keyframes[2].transform), /rotateX\(56deg\) rotateZ\(-32deg\)/);
    assert.equal(p.keyframes[2].transform, p.keyframes[3].transform, 'holds the stack before spreading');
    assert.equal(p.keyframes[3].offset, ph[0].keyframes[3].offset);
  }
  const rises = ph.map((p) => Number(p.keyframes[1].offset));
  assert.ok(rises[0] < rises[1] && rises[1] < rises[2], 'rise one after another');
  const z = ph.map((p) => Number(String(p.keyframes[2].transform).match(/translateZ\((-?\d+)px\)/)![1]));
  assert.ok(z[0] < z[1] && z[1] < z[2] && z[1] === 0, `stacked in depth around the middle: ${z}`);
}

console.log('motion ok');
