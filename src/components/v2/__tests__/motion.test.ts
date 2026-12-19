// stepFor is pure; onScroll runs against a fake scroller.
import assert from 'node:assert/strict';
import { EASE, EXIT, POP, stepFor, onScroll } from '../projects/motion.ts';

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

console.log('motion ok');
