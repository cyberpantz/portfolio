/**
 * The bench's camera: drag, keys and wheel move it, a print flies it in
 * and then opens that exploration's page, and coming back flies it out.
 */
import { FRAME, HOME, ORIGIN, P, clamp, ease, lerp, look, project, shot, zoomAbout, type Cam } from './camera';
import { footprint, printH, rng, scatter, type BenchSpot, type Box, type Room } from './layout';

const KEY = 'fy-bench';
const FLY_IN = 1000;
const FLY_OUT = 900;
/** Coming back, the close shot holds while the page cross-fade (the browser's
 *  0.25s default) plays; flying during it doubles the work of the first frames. */
const HOLD_BACK = 300;
const RETURN_WITHIN = 30 * 60 * 1000;
const DIR: Record<string, [number, number]> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

interface Print {
  el: HTMLAnchorElement;
  face: HTMLElement;
  img: HTMLImageElement | null;
  spot: BenchSpot;
  id: string;
  /** Where the drop has it, relative to its spot. */
  off: { x: number; y: number; z: number; r: number; rx: number; ry: number } | null;
}

interface Saved {
  id: string;
  home: Cam;
  at: number;
  seed: number;
}

/** A print in the air: drag holds it near a steady speed, and a draft swings it on the way down. */
interface Fall {
  p: Print;
  delay: number;
  dur: number;
  /** How far above its spot it starts, world px. */
  h: number;
  /** Share of the fall already covered at each of its STEPS + 1 even moments. */
  path: Float32Array;
  draft: number;
  sway: number;
  /** Two swing rhythms that never line up, so no two swings repeat. */
  w1: number;
  w2: number;
  p1: number;
  p2: number;
  spin: number;
  tilt: number;
}

const STEPS = 64;

/**
 * Eases in to a steady speed, holds it the way drag holds a falling sheet,
 * and eases out onto the bench: speed rises over `rise` of the fall and
 * falls over `settle`, both on a half cosine, and is integrated here.
 */
function fallPath(rise: number, settle: number) {
  const ramp = (x: number) => (x >= 1 ? 1 : (1 - Math.cos(Math.PI * Math.max(0, x))) / 2);
  const out = new Float32Array(STEPS + 1);
  for (let i = 1; i <= STEPS; i++) {
    const u = (i - 0.5) / STEPS;
    out[i] = out[i - 1] + ramp(u / rise) * ramp((1 - u) / settle);
  }
  for (let i = 1; i <= STEPS; i++) out[i] /= out[STEPS];
  return out;
}

const along = (path: Float32Array, u: number) => {
  const x = u * STEPS, i = Math.min(STEPS - 1, Math.floor(x));
  return path[i] + (path[i + 1] - path[i]) * (x - i);
};

/** The shared draft: a print starts up to this far upwind of its spot, world px. */
const DRAFT_X = -140;

export interface Bench {
  cam(): Cam;
  seed(): number;
  dropping(): boolean;
  dispose(): void;
}

export interface BenchOptions {
  go?: (href: string) => void;
  /** The scatter to lay out; a fresh visit picks one at random. */
  seed?: number;
}

export function initBench(root: HTMLElement, { go = (href: string) => location.assign(href), seed: given }: BenchOptions = {}): Bench {
  const frame = root.querySelector<HTMLElement>('.bench-frame')!;
  const world = root.querySelector<HTMLElement>('.bench-world')!;
  const prints: Print[] = [...root.querySelectorAll<HTMLAnchorElement>('[data-print]')].map((el) => ({
    el,
    face: el.querySelector<HTMLElement>('.print-face')!,
    img: el.querySelector('img'),
    spot: { x: 0, y: 0, w: 0, r: 0, z: 0 },
    id: el.dataset.id!,
    off: null,
  }));
  const prominent = prints.flatMap((p, i) => ('prominent' in p.el.dataset ? [i] : []));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  let cam: Cam = { ...HOME };
  let k = 1;
  let target: Print | null = null;
  let flight = 0;
  let raf = 0;
  let zt: number | null = null;
  let anchor: { x: number; y: number } | null = null;
  let pan: { px: number; py: number } | null = null;
  let v: { x: number; y: number } | null = null;
  const keys = new Map<string, [number, number]>();
  let fast = false;
  let seed = 0;
  let dropping = 0;
  let hold = 0;
  /** Waiting on the title's font before measuring the room. */
  let pending = true;

  /* ---------- drawing ---------- */

  function fit() {
    const r = root.getBoundingClientRect();
    k = Math.max(0.5, Math.min(1.6, Math.min(r.width / FRAME.w, r.height / FRAME.h)));
    frame.style.setProperty('--bench-k', String(k));
  }

  /** The visible stage, in frame px. */
  const view = () => {
    const r = root.getBoundingClientRect();
    return { w: r.width / k, h: r.height / k };
  };

  function draw() {
    world.style.transform = `translate3d(${cam.px}px,${cam.py}px,${cam.cz}px)`;
    for (const p of prints) {
      const o = p.off;
      if (o) {
        p.el.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,${(p.spot.z + o.z).toFixed(1)}px)`;
        p.face.style.rotate = `${(p.spot.r + o.r).toFixed(2)}deg`;
        p.el.style.setProperty('--rx', `${o.rx.toFixed(2)}deg`);
        p.el.style.setProperty('--ry', `${o.ry.toFixed(2)}deg`);
      }
      const d = p.spot.z + (o?.z ?? 0) + cam.cz;
      // The description is 13px in the print; it opens only where that reads at 11px or more.
      const readable = (13 * k * P) / (P - d) >= 11;
      if (readable !== p.el.hasAttribute('data-readable')) p.el.toggleAttribute('data-readable', readable);
      const l = look(p === target ? 0 : d);
      p.face.style.filter = `blur(${l.blur.toFixed(2)}px) brightness(${l.dim.toFixed(2)})`;
      p.face.style.opacity = l.fade.toFixed(2);
      p.el.style.pointerEvents = l.fade < 0.3 ? 'none' : '';
    }
  }

  /** A client point in frame px. */
  function toFrame(cx: number, cy: number) {
    const r = root.getBoundingClientRect();
    return { x: (cx - (r.left + r.width / 2)) / k + FRAME.w / 2, y: (cy - (r.top + r.height / 2)) / k + FRAME.h / 2 };
  }

  /* ---------- free movement: wheel, keys, momentum ---------- */

  function tick() {
    if (raf || flight) return;
    const step = () => {
      let busy = false;
      if (zt != null && Math.abs(zt - cam.cz) > 0.5) {
        cam = zoomAbout(cam, reduced() ? zt : cam.cz + (zt - cam.cz) * 0.14, anchor);
        busy = true;
      } else zt = null;
      if (keys.size) {
        let tx = 0, ty = 0;
        for (const [x, y] of keys.values()) { tx += x; ty += y; }
        const n = Math.hypot(tx, ty) || 1, sp = fast ? 30 : 13, w = v ?? { x: 0, y: 0 };
        v = { x: w.x + ((tx / n) * sp - w.x) * 0.16, y: w.y + ((ty / n) * sp - w.y) * 0.16 };
        cam = clamp({ ...cam, px: cam.px + v.x, py: cam.py + v.y });
        busy = true;
      } else if (v && Math.hypot(v.x, v.y) > 0.05 && !reduced()) {
        cam = clamp({ ...cam, px: cam.px + v.x, py: cam.py + v.y });
        v = { x: v.x * 0.92, y: v.y * 0.92 };
        busy = true;
      } else v = null;
      if (pan && !keys.size && !v) {
        const dx = pan.px - cam.px, dy = pan.py - cam.py;
        if (Math.hypot(dx, dy) > 0.5) {
          cam = clamp(reduced() ? { ...cam, ...pan } : { ...cam, px: cam.px + dx * 0.12, py: cam.py + dy * 0.12 });
          busy = true;
        } else pan = null;
      }
      draw();
      raf = busy ? requestAnimationFrame(step) : 0;
    };
    raf = requestAnimationFrame(step);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    zt = null;
    v = null;
    pan = null;
    keys.clear();
  }

  /* ---------- laying out and dropping in ---------- */

  /** The opening view's room, measured: the stage, and the title and hint that lie over it. */
  function room(): Room {
    const vw = view(), x0 = (FRAME.w - vw.w) / 2, y0 = (FRAME.h - vw.h) / 2;
    const clear = [...root.querySelectorAll<HTMLElement>('.bench-hud')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height)
      .map((r): Box => {
        const a = toFrame(r.left, r.top), b = toFrame(r.right, r.bottom);
        return { x0: a.x - 12, y0: a.y - 12, x1: b.x + 12, y1: b.y + 12 };
      });
    return { screen: { x0, y0, x1: x0 + vw.w, y1: y0 + vw.h }, clear };
  }

  function layOut(s: number) {
    seed = s;
    const spots = scatter(prints.length, s, room(), prominent);
    prints.forEach((p, i) => {
      const b = (p.spot = spots[i]);
      Object.assign(p.el.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, transform: `translateZ(${b.z}px)` });
      p.face.style.rotate = `${b.r}deg`;
      if (p.img) p.img.sizes = `${b.w}px`;
    });
  }

  function landed() {
    root.removeAttribute('data-arming');
    root.setAttribute('data-live', '');
  }

  function drop() {
    const rand = rng(seed ^ 0x5bd1e995);
    const top = (FRAME.h - view().h) / 2;
    const order = [...prints].sort(() => rand() - 0.5);
    const falls: Fall[] = order.map((p, i) => {
      // Each print's own weight, 0 light to 1 heavy: a light one drifts and flutters, a heavy one drops.
      const heavy = rand(), light = 1 - heavy;
      const dur = 1800 + rand() * 900;
      // Starts wholly above the top of the screen; k turns screen px into world px at its depth.
      const k = P / (P - (p.spot.z + cam.cz));
      const h = (footprint(p.spot, cam).y1 - top + 30 + rand() * 200) / k;
      const turn = (lo: number, hi: number) => (Math.PI * 2) / (lo + rand() * (hi - lo));
      return {
        p,
        delay: i * 80 + rand() * 160,
        dur,
        h,
        path: fallPath(0.16 + light * 0.14, 0.24 + rand() * 0.12),
        draft: DRAFT_X * (0.3 + light * 0.9 + rand() * 0.2),
        sway: 6 + light * light * 46 + rand() * 8,
        w1: turn(900, 2200),
        w2: turn(500, 1100),
        p1: rand() * Math.PI * 2,
        p2: rand() * Math.PI * 2,
        spin: (rand() < 0.5 ? -1 : 1) * (4 + rand() * 18),
        tilt: 3 + light * 18 + rand() * 4,
      };
    });
    root.classList.add('is-dropping');
    const t0 = performance.now();
    const step = (now: number) => {
      let busy = false;
      for (const f of falls) {
        const t = Math.max(0, Math.min(f.dur, now - t0 - f.delay));
        const u = t / f.dur;
        if (u >= 1) {
          rest(f.p);
          continue;
        }
        busy = true;
        const fallen = f.h * along(f.path, u);
        const calm = (1 - u) ** 0.8;
        const a = Math.sin(f.w1 * t + f.p1), b = Math.sin(f.w2 * t + f.p2);
        const swing = a * 0.75 + b * 0.25;
        f.p.off = {
          x: f.draft * (1 - u) ** 1.6 + f.sway * calm * swing,
          y: fallen - f.h,
          z: 0,
          r: f.spin * (1 - u) ** 1.4 + (f.sway / 10) * calm * b,
          // The face rocks with the swing: the leading edge dips into the turn.
          rx: f.tilt * 0.5 * calm * Math.cos(f.w2 * t + f.p2),
          ry: -f.tilt * calm * a,
        };
      }
      draw();
      if (busy) dropping = requestAnimationFrame(step);
      else {
        dropping = 0;
        root.classList.remove('is-dropping');
        draw();
      }
    };
    for (const f of falls) f.p.off = { x: f.draft, y: -f.h, z: 0, r: f.spin, rx: 0, ry: 0 };
    draw();
    landed();
    dropping = requestAnimationFrame(step);
  }

  function rest(p: Print) {
    p.off = null;
    p.el.style.transform = `translateZ(${p.spot.z}px)`;
    p.face.style.rotate = `${p.spot.r}deg`;
    p.el.style.removeProperty('--rx');
    p.el.style.removeProperty('--ry');
  }

  /** Lands everything at once, for a click or key that cannot wait. */
  function finishDrop() {
    if (!dropping) return;
    cancelAnimationFrame(dropping);
    dropping = 0;
    for (const p of prints) rest(p);
    root.classList.remove('is-dropping');
    draw();
  }

  /* ---------- flights ---------- */

  function fly(to: Cam, dur: number, done: () => void) {
    stop();
    cancelAnimationFrame(flight);
    if (reduced()) {
      cam = to;
      draw();
      done();
      return;
    }
    const from = cam, t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      cam = lerp(from, to, ease(t));
      draw();
      if (t < 1) flight = requestAnimationFrame(step);
      else {
        flight = 0;
        done();
      }
    };
    flight = requestAnimationFrame(step);
  }

  function aim(p: Print | null) {
    for (const q of prints) q.el.toggleAttribute('data-target', q === p);
    target = p;
    root.classList.toggle('is-flying', !!p);
  }

  function open(p: Print) {
    finishDrop();
    const saved: Saved = { id: p.id, home: cam, at: Date.now(), seed };
    try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
    // The picture is about to fill the screen; ask for its largest size now.
    if (p.img) p.img.sizes = '100vw';
    aim(p);
    fly(shot(p.spot, view()), FLY_IN, () => {
      root.classList.add('is-landed');
      go(p.el.href);
    });
  }

  function comeBack(p: Print, home: Cam) {
    aim(p);
    cam = shot(p.spot, view());
    draw();
    root.classList.remove('is-landed');
    hold = window.setTimeout(() => {
      hold = 0;
      fly(home, FLY_OUT, () => {
        aim(null);
        draw();
      });
    }, reduced() ? 0 : HOLD_BACK);
  }

  function readSaved(): Saved | null {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Saved | null;
      return s && Date.now() - s.at < RETURN_WITHIN ? s : null;
    } catch {
      return null;
    }
  }

  /* ---------- input ---------- */

  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; px: number; py: number } | null = null;
  let pinch: number | null = null;
  let moved = false;
  let vel: { x: number; y: number } | null = null;

  const onDown = (e: PointerEvent) => {
    if (target || e.button > 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    v = null;
    pan = null;
    if (pointers.size === 1) {
      drag = { x: e.clientX, y: e.clientY, px: cam.px, py: cam.py };
      moved = false;
    } else if (pointers.size === 2) {
      drag = null;
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      moved = true;
    }
  };

  const onMove = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch != null && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      anchor = toFrame((a.x + b.x) / 2, (a.y + b.y) / 2);
      cam = zoomAbout(cam, cam.cz + ((d - pinch) / k) * 2.4, anchor);
      pinch = d;
      draw();
      return;
    }
    if (!drag) return;
    const dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k;
    if (!moved && Math.hypot(dx, dy) * k > 4) {
      moved = true;
      root.setPointerCapture?.(e.pointerId);
    }
    if (!moved) return;
    const next = clamp({ ...cam, px: drag.px + dx, py: drag.py + dy });
    vel = { x: next.px - cam.px, y: next.py - cam.py };
    cam = next;
    draw();
  };

  const onUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && moved && vel && !reduced()) {
      v = vel;
      tick();
    }
    if (!pointers.size) drag = null;
    vel = null;
  };

  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLAnchorElement>('[data-print]');
    if (!el) return;
    if (moved) {
      e.preventDefault();
      moved = false;
      return;
    }
    // New tab, new window, download: the browser's, not ours.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (target) return;
    const p = prints.find((q) => q.el === el);
    if (p) open(p);
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (target) return;
    anchor = toFrame(e.clientX, e.clientY);
    // A trackpad pinch arrives as a wheel with ctrlKey and small deltas.
    const dy = e.ctrlKey ? e.deltaY * 6 : e.deltaY;
    zt = clamp({ ...cam, cz: (zt ?? cam.cz) - dy * 1.4 }).cz;
    tick();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (target || e.metaKey || e.ctrlKey || e.altKey) return;
    if (DIR[e.key]) {
      e.preventDefault();
      keys.set(e.key, DIR[e.key]);
      fast = e.shiftKey;
      pan = null;
      tick();
    } else if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
      e.preventDefault();
      anchor = null;
      zt = clamp({ ...cam, cz: (zt ?? cam.cz) + (e.key === '-' || e.key === '_' ? -220 : 220) }).cz;
      tick();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key);
    fast = e.shiftKey;
  };
  const onBlur = () => keys.clear();

  /** Tabbing to a print off screen glides it into view. */
  const onFocus = (e: FocusEvent) => {
    const el = (e.target as Element).closest?.('[data-print]');
    const p = el && prints.find((q) => q.el === el);
    if (!p || target) return;
    const vw = view(), x0 = (FRAME.w - vw.w) / 2, y0 = (FRAME.h - vw.h) / 2, m = 40;
    const [l, t] = project(p.spot.x, p.spot.y, p.spot.z, cam);
    const [r, b] = project(p.spot.x + p.spot.w, p.spot.y + printH(p.spot.w), p.spot.z, cam);
    if (l >= x0 + m && r <= x0 + vw.w - m && t >= y0 + m && b <= y0 + vw.h - m) return;
    // Centre it at its current depth; the zoom stays where it is.
    const kz = P / (P - (p.spot.z + cam.cz));
    const cx = p.spot.x + p.spot.w / 2, cy = p.spot.y + printH(p.spot.w) / 2;
    pan = clamp({ ...cam, px: ORIGIN.x + (FRAME.w / 2 - ORIGIN.x) / kz - cx, py: ORIGIN.y + (FRAME.h / 2 - ORIGIN.y) / kz - cy });
    tick();
  };

  const prefetched = new Set<string>();
  const onEnter = (e: Event) => {
    const el = (e.target as Element).closest?.<HTMLAnchorElement>('[data-print]');
    if (!el || prefetched.has(el.href)) return;
    prefetched.add(el.href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = el.href;
    document.head.append(link);
  };

  const onTilt = (e: PointerEvent) => {
    if (!fine.matches || drag || target || dropping || reduced()) return;
    const el = (e.target as Element).closest<HTMLElement>('[data-print]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width, w = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${((u - 0.5) * 24).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - w) * 18).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(u * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(w * 100).toFixed(1)}%`);
  };
  const onUntilt = (e: PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-print]');
    if (el && !el.contains(e.relatedTarget as Node)) for (const p of ['--rx', '--ry']) el.style.setProperty(p, '0deg');
  };

  /** Back from an exploration in a page the browser kept whole: fly out from where it landed. */
  const onShow = (e: PageTransitionEvent) => {
    if (!e.persisted || !target) return;
    const s = readSaved();
    comeBack(target, s?.home ?? HOME);
  };

  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);
  root.addEventListener('click', onClick);
  root.addEventListener('wheel', onWheel, { passive: false });
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('keyup', onKeyUp);
  root.addEventListener('focusout', onBlur);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('pointerover', onEnter);
  root.addEventListener('focusin', onEnter);
  root.addEventListener('pointermove', onTilt);
  root.addEventListener('pointerout', onUntilt);
  window.addEventListener('resize', fit);
  window.addEventListener('pageshow', onShow);

  fit();
  const saved = readSaved();
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const back = saved && prints.find((p) => p.id === saved.id);
  const fromIt = back && (nav?.type === 'back_forward' || (document.referrer && new URL(document.referrer).pathname === new URL(back.el.href).pathname));
  let disposed = false;
  if (back && fromIt && saved!.seed != null) {
    pending = false;
    layOut(saved!.seed);
    landed();
    comeBack(back, saved!.home);
  } else {
    // The room is measured around the title, so it waits (briefly) for the title's own font.
    const fonts = document.fonts?.ready ?? Promise.resolve();
    void Promise.race([fonts, new Promise((r) => setTimeout(r, 600))]).then(() => {
      if (disposed) return;
      pending = false;
      layOut(given ?? Math.floor(Math.random() * 2 ** 31));
      if (reduced()) {
        draw();
        landed();
      } else drop();
    });
  }

  return {
    cam: () => ({ ...cam }),
    seed: () => seed,
    dropping: () => pending || !!dropping,
    dispose() {
      disposed = true;
      clearTimeout(hold);
      stop();
      cancelAnimationFrame(flight);
      cancelAnimationFrame(dropping);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      root.removeEventListener('click', onClick);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('keyup', onKeyUp);
      root.removeEventListener('focusout', onBlur);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('pointerover', onEnter);
      root.removeEventListener('focusin', onEnter);
      root.removeEventListener('pointermove', onTilt);
      root.removeEventListener('pointerout', onUntilt);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pageshow', onShow);
    },
  };
}
