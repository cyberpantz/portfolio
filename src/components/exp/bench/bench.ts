/**
 * The bench's camera: drag, keys and wheel move it, a print flies it in
 * and then opens that exploration's page, and coming back flies it out.
 */
import type { BenchSpot } from '../../../data/explorations';
import { FRAME, HOME, ORIGIN, P, clamp, ease, lerp, look, project, shot, zoomAbout, type Cam } from './camera';

const KEY = 'fy-bench';
const FLY_IN = 1000;
const FLY_OUT = 900;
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
}

interface Saved {
  id: string;
  home: Cam;
  at: number;
}

export interface Bench {
  cam(): Cam;
  dispose(): void;
}

export function initBench(root: HTMLElement, { go = (href: string) => location.assign(href) } = {}): Bench {
  const frame = root.querySelector<HTMLElement>('.bench-frame')!;
  const world = root.querySelector<HTMLElement>('.bench-world')!;
  const prints: Print[] = [...root.querySelectorAll<HTMLAnchorElement>('[data-print]')].map((el) => ({
    el,
    face: el.querySelector<HTMLElement>('.print-face')!,
    img: el.querySelector('img'),
    spot: JSON.parse(el.dataset.print!),
    id: el.dataset.id!,
  }));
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
      const l = look(p === target ? 0 : p.spot.z + cam.cz);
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
    const saved: Saved = { id: p.id, home: cam, at: Date.now() };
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
    requestAnimationFrame(() =>
      fly(home, FLY_OUT, () => {
        aim(null);
        draw();
      }),
    );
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
    const [r, b] = project(p.spot.x + p.spot.w, p.spot.y + p.spot.w * 0.75 + 50, p.spot.z, cam);
    if (l >= x0 + m && r <= x0 + vw.w - m && t >= y0 + m && b <= y0 + vw.h - m) return;
    // Centre it at its current depth; the zoom stays where it is.
    const kz = P / (P - (p.spot.z + cam.cz));
    const cx = p.spot.x + p.spot.w / 2, cy = p.spot.y + (p.spot.w * 0.75 + 50) / 2;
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
    if (!fine.matches || drag || target || reduced()) return;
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
  if (back && fromIt) comeBack(back, saved!.home);
  else draw();

  return {
    cam: () => ({ ...cam }),
    dispose() {
      stop();
      cancelAnimationFrame(flight);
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
