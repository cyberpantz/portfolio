/**
 * The start screen assembling itself under gravity. Boxes (the title's letters,
 * the difficulty squares) fall, land on a corner and rock flat, and any that
 * topple hop back onto their feet; the six shapes
 * fall after the letters, bounce off them and each other, then are drawn up into
 * their row. Marked up with data-drop; every element starts hidden and is
 * revealed here.
 */
import { useLayoutEffect, type RefObject } from 'react';

type Kind = 'letter' | 'card' | 'shape';

interface Body {
  el: HTMLElement;
  kind: Kind;
  /** Resting centre and half size, in page pixels. */
  hx: number; hy: number; hw: number; hh: number;
  /** Offset from rest, tilt, and their speeds. */
  x: number; y: number; a: number;
  vx: number; vy: number; va: number;
  wait: number;
  landed: boolean;
  /** Hopping upright after a topple. */
  righting: boolean;
  /** Done moving, and gliding the last few pixels home. A jolt wakes it. */
  asleep: boolean;
  age: number;
}

const GRAVITY = 3000;
const STEP = 1 / 240;
/** Seconds after a shape is let go before its place in the row starts to pull. */
const HOMING = 1.15;
/** Everything is put exactly in place by now, whatever it was doing. */
const LIMIT = 5;
/** A letter still lying down this long after it was let go gets up. */
const TOPPLED = 0.95;

const BOUNCE: Record<Kind, number> = { letter: 0.34, card: 0.26, shape: 0.66 };

function collect(root: HTMLElement): Body[] {
  const seen: Record<Kind, number> = { letter: 0, card: 0, shape: 0 };
  return [...root.querySelectorAll<HTMLElement>('[data-drop]')].map((el) => {
    const kind = el.dataset.drop as Kind;
    const i = seen[kind]++;
    const r = el.getBoundingClientRect();
    const side = Math.random() < 0.5 ? -1 : 1;
    const wait = kind === 'letter' ? i * 0.035 + Math.random() * 0.06
      : kind === 'shape' ? 0.5 + i * 0.09
      : 0.85 + i * 0.16;
    return {
      el, kind,
      hx: r.left + r.width / 2, hy: r.top + r.height / 2, hw: r.width / 2, hh: r.height / 2,
      x: kind === 'shape' ? (Math.random() - 0.5) * 120 : 0,
      y: -(r.bottom + 40),
      a: kind === 'shape' ? Math.random() * 6 : side * (kind === 'card' ? 0.2 + Math.random() * 0.25 : 0.06 + Math.random() * 0.26),
      vx: kind === 'shape' ? (Math.random() - 0.5) * 260 : 0,
      vy: 0,
      va: side * (kind === 'shape' ? 6 : kind === 'card' ? 0.8 : 0.2),
      wait, landed: false, righting: false, asleep: false, age: 0,
    };
  });
}

/** A box on the floor it rests on: each low corner is pushed out and kicked. Returns the hardest hit. */
function floorBox(b: Body): number {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  const inertia = (b.hw * b.hw + b.hh * b.hh) / 3;
  let hit = 0;
  let deep = 0;
  for (const cx of [-b.hw, b.hw]) for (const cy of [-b.hh, b.hh]) {
    const rx = cx * c - cy * s;
    const ry = cx * s + cy * c;
    const under = b.y + ry - b.hh;
    if (under <= 0) continue;
    deep = Math.max(deep, under);
    const speed = b.vy + b.va * rx;
    if (speed <= 0) continue;
    hit = Math.max(hit, speed);
    const bounce = speed > 90 ? BOUNCE[b.kind] : 0;
    const push = ((1 + bounce) * speed) / (1 + (rx * rx) / inertia);
    b.vy -= push;
    b.va -= (push * rx) / inertia;
    const slide = b.vx - b.va * ry;
    const grip = Math.max(-0.35 * push, Math.min(0.35 * push, slide / (1 + (ry * ry) / inertia)));
    b.vx -= grip;
    b.va += (grip * ry) / inertia;
  }
  b.y -= deep;
  return hit;
}

export function useDropIn(root: RefObject<HTMLElement | null>, active: boolean, reduced: boolean): void {
  useLayoutEffect(() => {
    const host = root.current;
    if (!active || !host) return;
    const all = [...host.querySelectorAll<HTMLElement>('[data-drop]')];
    const rest = (): void => all.forEach((el) => {
      el.style.visibility = 'visible';
      el.style.transform = '';
      el.style.willChange = '';
    });
    if (reduced) {
      rest();
      return;
    }

    let raf = 0;
    let gone = false;

    const run = (): void => {
      if (gone) return;
      const bodies = collect(host);
      const letters = bodies.filter((b) => b.kind === 'letter');
      const shapes = bodies.filter((b) => b.kind === 'shape');
      const solid = bodies.filter((b) => b.kind !== 'shape');
      bodies.forEach((b) => { b.el.style.willChange = 'transform'; });
      // The letters' boxes are taller than their ink, so the shapes land a little inside them.
      const shelf = letters.length ? letters[0].hy - letters[0].hh * 0.62 : 0;

      /** A landing shakes what is already standing nearby. */
      const jolt = (from: Body, speed: number): void => {
        for (const b of solid) {
          if (b === from || !b.landed) continue;
          const far = Math.hypot(b.hx - from.hx, b.hy - from.hy);
          const kick = speed * 0.2 * Math.exp(-far / 260);
          if (kick < 25) continue;
          b.asleep = false;
          b.vy -= kick;
          b.va += (Math.sign(b.hx - from.hx) || 1) * (kick / (b.hw + b.hh)) * 0.7;
        }
      };

      const advance = (time: number): boolean => {
        let busy = false;
        for (const b of bodies) {
          if (time < b.wait) { busy = true; continue; }
          b.age += STEP;
          if (b.asleep) {
            const ease = 1 - 14 * STEP;
            b.x *= ease;
            b.y *= ease;
            b.a *= ease;
            if (Math.abs(b.x) + Math.abs(b.y) > 0.2 || Math.abs(b.a) > 0.002) busy = true;
            continue;
          }
          if (b.kind === 'shape') {
            const pull = Math.min(1, Math.max(0, (b.age - HOMING) / 0.35));
            b.vy += GRAVITY * (1 - pull) * STEP;
            if (pull > 0) {
              const turn = Math.round(b.a / (Math.PI * 2)) * Math.PI * 2;
              b.vx += (-190 * b.x - 15 * b.vx) * pull * STEP;
              b.vy += (-190 * b.y - 15 * b.vy) * pull * STEP;
              b.va += (-150 * (b.a - turn) - 14 * b.va) * pull * STEP;
              if (pull === 1 && Math.abs(b.a - turn) < 0.004) b.a -= turn;
            } else b.vx -= b.x * 5 * STEP;
          } else {
            b.vy += GRAVITY * STEP;
            // Enough to bring a box back to its own spot, too little to be seen doing it.
            b.vx += (-60 * b.x - 9 * b.vx) * STEP;
            if (b.righting) b.va -= (b.a * 260 + b.va * 24) * STEP;
            else if (b.landed) b.va -= (b.a * 40 + b.va * 2.4) * STEP;
          }
          b.x += b.vx * STEP;
          b.y += b.vy * STEP;
          b.a += b.va * STEP;

          if (b.kind !== 'shape') {
            const hit = floorBox(b);
            if (!b.righting && b.age > TOPPLED && Math.abs(b.a) > 0.6 && Math.abs(b.va) < 3) {
              b.righting = true;
              b.vy = -430;
            }
            if (b.righting && Math.abs(b.a) < 0.05) b.righting = false;
            if (b.landed && !b.righting && Math.abs(b.a) < 0.03 && Math.abs(b.va) < 1.2
              && Math.abs(b.vy) < 40 && Math.abs(b.y) < 1.5) {
              b.asleep = true;
              b.vx = b.vy = b.va = 0;
            }
            if (hit > 0 && !b.landed) {
              b.landed = true;
              if (b.kind === 'card') jolt(b, hit);
            }
          } else if (b.age < HOMING + 0.2) {
            const under = b.hy + b.y + b.hh * 0.8 - shelf;
            if (under > 0 && b.vy > 0) {
              const at = b.hx + b.x;
              const speed = b.vy;
              b.y -= under;
              b.vy = -speed * BOUNCE.shape;
              b.va = b.va * 0.6 + b.vx / b.hw * 0.4;
              for (const l of letters) {
                const off = at - l.hx;
                if (!l.landed || l.righting || Math.abs(off) > l.hw + 8) continue;
                l.asleep = false;
                l.vy -= speed * 0.16;
                l.va += (off / l.hw) * Math.min(5, speed / 260);
              }
            }
          }
          if (b.kind !== 'shape' || b.age < HOMING + 0.4 || Math.abs(b.x) + Math.abs(b.y) > 0.3
            || Math.abs(b.a) > 0.004 || Math.abs(b.vx) + Math.abs(b.vy) > 8) busy = true;
        }
        for (let i = 0; i < shapes.length; i++) for (let j = i + 1; j < shapes.length; j++) {
          const p = shapes[i];
          const q = shapes[j];
          // Once they are being drawn home they may pass each other.
          if (p.age === 0 || q.age === 0 || p.age > HOMING || q.age > HOMING) continue;
          const dx = q.hx + q.x - p.hx - p.x;
          const dy = q.hy + q.y - p.hy - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const gap = p.hw + q.hw - 3 - d;
          if (gap <= 0) continue;
          const nx = dx / d;
          const ny = dy / d;
          p.x -= nx * gap / 2; p.y -= ny * gap / 2;
          q.x += nx * gap / 2; q.y += ny * gap / 2;
          const closing = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
          if (closing <= 0) continue;
          const kick = closing * 0.9;
          p.vx -= nx * kick; p.vy -= ny * kick;
          q.vx += nx * kick; q.vy += ny * kick;
          p.va -= kick * 0.02; q.va += kick * 0.02;
        }
        return busy;
      };

      let time = 0;
      let owed = 0;
      let last = performance.now();
      const frame = (now: number): void => {
        owed += Math.min(0.05, (now - last) / 1000);
        last = now;
        let busy = true;
        while (owed >= STEP) {
          owed -= STEP;
          time += STEP;
          busy = advance(time);
        }
        if (!busy || time > LIMIT) {
          rest();
          return;
        }
        for (const b of bodies) {
          b.el.style.visibility = time < b.wait ? 'hidden' : 'visible';
          b.el.style.transform = `translate(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px) rotate(${b.a.toFixed(4)}rad)`;
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    // Measured in the right face, or the letters land in the wrong places.
    const late = new Promise((done) => window.setTimeout(done, 900));
    void Promise.race([document.fonts.load('500 40px Jost').catch(() => undefined), late]).then(run);

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
  }, [root, active, reduced]);
}
