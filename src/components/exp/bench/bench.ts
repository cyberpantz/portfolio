/**
 * The bench at /explorations: the prints hang in a grid on a curved sheet,
 * and the page's own scroll draws it up. The sheet is loose: columns trail
 * one another, it swells when left alone, and it rises toward the pointer.
 * Choosing a print flies the camera into it and then opens that
 * exploration's page; coming back flies it out.
 */
import { FRAME, HOME, P, ease, lerp, project, shot, type Cam } from './camera';
import type { Filter } from './filter';
import type { Intro } from './intro';
import type { Sound } from './sound';
import { across, gridFor, poseAt, rowOf, scrollTo, type Grid, type Pose } from './layout';

const KEY = 'fy-bench';
const FLY_IN = 1000;
const FLY_OUT = 900;
/** Coming back, the close shot holds while the page cross-fade (the browser's
 *  0.25s default) plays; flying during it doubles the work of the first frames. */
const HOLD_BACK = 300;
const RETURN_WITHIN = 30 * 60 * 1000;
/** Seconds the grid takes to stand up once it starts. */
const ARRIVE = 2.6;
/** Seconds the prints take to regroup when the filter changes. */
const REGROUP = 0.75;
const STEP = 1 / 120;

/** A value on a spring: where it is, and how fast it moves. */
type Sprung = [v: number, s: number];
function pull(p: Sprung, to: number, k: number, z: number, dt: number) {
  p[1] += ((to - p[0]) * k - p[1] * 2 * z * Math.sqrt(k)) * dt;
  p[0] += p[1] * dt;
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

interface Print {
  el: HTMLAnchorElement;
  face: HTMLElement;
  img: HTMLImageElement | null;
  item: HTMLElement;
  id: string;
  type: string;
  /** Its own hold on the sheet's scroll, how far it rises to the pointer, and how it leans to it. */
  held: Sprung;
  lift: Sprung;
  leanX: Sprung;
  leanY: Sprung;
  pose: Pose;
  /** Where it was when the filter last changed; null for one that was not showing. */
  from: Pose | null;
}

interface Saved {
  id: string;
  at: number;
  /** The page's scroll when it was left. */
  y: number;
  /** What the filter was set to. */
  type?: string;
}

export interface Bench {
  cam(): Cam;
  arriving(): boolean;
  dispose(): void;
}

export interface BenchOptions {
  go?: (href: string) => void;
  /** Plays before the grid arrives on a fresh visit; never with reduced motion. */
  intro?: (root: HTMLElement, sound?: Sound) => Intro;
  /** Given the button that turns it on. */
  sound?: (button: HTMLButtonElement) => Sound;
  filter?: Filter;
}

export function initBench(root: HTMLElement, { go = (href: string) => location.assign(href), intro: play, sound: tune, filter }: BenchOptions = {}): Bench {
  /** Taller than the stage; the stage stays put while this scrolls past. */
  const run = root.parentElement!;
  const frame = root.querySelector<HTMLElement>('.bench-frame')!;
  const world = root.querySelector<HTMLElement>('.bench-world')!;
  const floor = root.querySelector<HTMLElement>('.bench-floor')!;
  const title = root.querySelector<HTMLElement>('.bench-title')!;
  const prints: Print[] = [...root.querySelectorAll<HTMLAnchorElement>('[data-print]')].map((el) => ({
    el,
    face: el.querySelector<HTMLElement>('.print-face')!,
    img: el.querySelector('img'),
    item: el.closest('li')!,
    id: el.dataset.id!,
    type: el.dataset.type!,
    held: [0, 0], lift: [0, 0], leanX: [0, 0], leanY: [0, 0],
    pose: { x: 0, y: 0, z: 0, rx: 0, ry: 0, lit: 1 },
    from: null,
  }));
  const types = title.querySelector<HTMLElement>('[data-types]');
  /** The prints the filter lets through, in grid order, and the ones on their way out. */
  let shown = prints;
  let leaving: Print[] = [];
  /** How far through regrouping, 0 to 1. */
  let regrouped = 1;
  const switcher = root.querySelector<HTMLButtonElement>('[data-sound]');
  const sound = switcher && tune?.(switcher);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  let cam: Cam = { ...HOME };
  let k = 1;
  let grid!: Grid;
  let target: Print | null = null;
  /** How square to the camera the target has turned, 0 to 1. */
  let square = 0;
  let flight = 0;
  let raf = 0;
  let hold = 0;
  let seen = true;
  /** Seconds since the grid began to stand up; null until it does. */
  let since: number | null = null;
  /** How much of the idle swell is in: it fades up, so nothing jumps when the loop starts. */
  let alive = 0;
  let clock = 0;
  let pointer: { x: number; y: number } | null = null;
  let over: Print | null = null;
  /** The row last heard passing the middle. */
  let row = 0;
  let away = '';

  /* ---------- measuring ---------- */

  /** The visible stage, in frame px. */
  const view = () => ({ w: root.clientWidth / k, h: root.clientHeight / k });

  function fit() {
    k = Math.max(0.5, Math.min(1.6, Math.min(root.clientWidth / FRAME.w, root.clientHeight / FRAME.h)));
    frame.style.setProperty('--bench-k', String(k));
    const vw = view(), under = title.offsetTop + title.offsetHeight;
    grid = gridFor(shown.length, vw, k, (FRAME.h - vw.h) / 2 + (under + 24) / k + 26);
    root.style.setProperty('--type', grid.type.toFixed(3));
    // One pixel of scroll moves the sheet one pixel on screen.
    run.style.height = `${Math.round(root.clientHeight + grid.travel * k)}px`;
    root.toggleAttribute('data-fits', grid.travel < 1);
    for (const p of prints) {
      p.el.style.width = `${grid.w.toFixed(1)}px`;
      if (p.img && p !== target) p.img.sizes = `${Math.round(grid.w * k)}px`;
    }
  }

  /** How far the page has drawn the sheet up, in frame px. */
  const scrolled = () => {
    const stuck = parseFloat(getComputedStyle(root).top) || 0;
    return Math.max(0, Math.min(grid.travel, (stuck - run.getBoundingClientRect().top) / k));
  };

  /** A client point in frame px. */
  function toFrame(cx: number, cy: number) {
    const r = root.getBoundingClientRect();
    return { x: (cx - (r.left + r.width / 2)) / k + FRAME.w / 2, y: (cy - (r.top + r.height / 2)) / k + FRAME.h / 2 };
  }

  /* ---------- the sheet ---------- */

  /** Puts everything at rest for where the page is scrolled to. */
  function settle() {
    const at = scrolled();
    regrouped = 1;
    clearLeaving();
    shown.forEach((p, i) => {
      p.held = [at, 0];
      p.lift = [0, 0]; p.leanX = [0, 0]; p.leanY = [0, 0];
      p.pose = poseAt(grid, i, at);
      if (reduced()) Object.assign(p.pose, { z: 0, rx: 0, ry: 0 });
    });
  }

  function clearLeaving() {
    for (const p of leaving) p.item.hidden = true;
    leaving = [];
  }

  const between = (a: Pose, b: Pose, e: number): Pose => ({
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e,
    z: a.z + (b.z - a.z) * e,
    rx: a.rx + (b.rx - a.rx) * e,
    ry: a.ry + (b.ry - a.ry) * e,
    lit: a.lit + (b.lit - a.lit) * e,
  });
  const behind = (p: Pose): Pose => ({ ...p, z: p.z - 420, lit: 0 });

  /** The filter changed: the prints that stay glide to their new places, the rest fall back out of sight. */
  function regroup() {
    const was = new Set([...shown, ...leaving]);
    shown = prints.filter((p) => filter!.has(p.type));
    leaving = prints.filter((p) => was.has(p) && !shown.includes(p));
    for (const p of prints) {
      const stays = shown.includes(p);
      p.from = was.has(p) ? p.pose : null;
      p.item.inert = !stays;
      p.item.hidden = !stays && !was.has(p);
    }
    over = null;
    // Once the stage has begun to leave, the list is what is being read: the bench's new height must not move it.
    const end = () => run.getBoundingClientRect().bottom;
    const reading = root.getBoundingClientRect().top < (parseFloat(getComputedStyle(root).top) || 0) - 1, before = end();
    fit();
    if (reading) window.scrollBy({ top: end() - before, behavior: 'instant' });
    else if (seen) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!root.hasAttribute('data-live')) return;
    since = null;
    root.classList.remove('is-arriving');
    if (reduced() || !seen) {
      settle();
      draw();
      return;
    }
    const at = scrolled();
    for (const p of shown) if (!p.from) p.held = [at, 0];
    regrouped = 0;
    sound?.tick(0, 0.8);
    start();
  }

  function step(dt: number, at: number) {
    clock += dt;
    if (since != null) {
      const was = since;
      since += dt;
      // Heard as it stands up, not as it starts to; after the opening, its last chord is ringing instead.
      shown.forEach((_, i) => {
        const at = startOf(i) + 0.16;
        if (was < at && since! >= at && i < grid.cols * 3 && !intro) sound?.pluck(i % 5 + 2, across(grid, i), 0.7);
      });
    }
    alive = Math.min(1, alive + dt / 1.5);
    if (regrouped < 1) regrouped = Math.min(1, regrouped + dt / REGROUP);
    const moved = 1 - (1 - regrouped) ** 4;
    const now = Math.round(at / grid.pitch);
    if (now !== row) {
      if (since == null) sound?.tick(0, 0.8);
      row = now;
    }
    shown.forEach((p, i) => {
      const c = across(grid, i), row = rowOf(grid, i);
      // The middle column answers first and the outer ones trail it.
      pull(p.held, at, 210 - 95 * Math.abs(c) - 12 * (row % 2), 0.72, dt);
      const pose = poseAt(grid, i, p.held[0]);
      const beat = clock * 0.9 + c * 1.3 - row * 0.9;
      pose.z += Math.sin(beat) * 15 * alive;
      pose.rx += Math.cos(beat) * 1.7 * alive - Math.max(-16, Math.min(16, p.held[1] * 0.009));
      pose.ry += Math.sin(clock * 0.7 + row + c) * 1.3 * alive;

      let near = 0, u = 0, v = 0;
      if (pointer && since == null) {
        const [mx, my] = project(pose.x + grid.w / 2, pose.y + grid.h / 2, pose.z, cam);
        u = Math.max(-1, Math.min(1, ((pointer.x - mx) / grid.w) * 1.4));
        v = Math.max(-1, Math.min(1, ((pointer.y - my) / grid.h) * 1.4));
        near = p === over ? 1 : 0.55 * Math.exp(-(((pointer.x - mx) / 330) ** 2) - ((pointer.y - my) / 300) ** 2);
      }
      if (p.el.matches(':focus-visible')) near = 1;
      pull(p.lift, near, 130, 0.5, dt);
      pull(p.leanX, -v * near * 8, 120, 0.6, dt);
      pull(p.leanY, u * near * 11, 120, 0.6, dt);
      pose.z += p.lift[0] * 74;
      // Near the pointer the curve lets go, so the print under it can be read.
      const curl = 1 - 0.7 * clamp01(p.lift[0]);
      pose.rx = pose.rx * curl + p.leanX[0];
      pose.ry = pose.ry * curl + p.leanY[0];
      pose.lit += (1 - pose.lit) * clamp01(p.lift[0]);
      if (regrouped < 1) p.pose = between(p.from ?? behind(pose), pose, moved);
      else p.pose = since == null ? pose : standing(pose, i, since);
    });
    for (const p of leaving) p.pose = between(p.from!, behind(p.from!), moved);
    if (regrouped === 1 && leaving.length) clearLeaving();
    if (since != null && since > ARRIVE) {
      since = null;
      root.classList.remove('is-arriving');
    }
  }

  /** When a print begins to stand up: outward from the middle of the stage. */
  const startOf = (i: number) => 0.1 + Math.hypot(across(grid, i) * 0.9, rowOf(grid, i) - scrolled() / grid.pitch) * 0.24;

  /** On the way in: far off and lying flat, then up on a spring, as the city rose. */
  function standing(pose: Pose, i: number, t: number): Pose {
    const s = Math.max(0, t - startOf(i));
    const near = 1 - Math.exp(-4.6 * s) * (1 + 4.6 * s), up = 1 - Math.exp(-3.2 * s) * Math.cos(5.5 * s), left = 1 - near;
    const mid = FRAME.w / 2 - grid.w / 2;
    return {
      x: pose.x + (mid - pose.x) * 0.45 * left,
      y: pose.y + 520 * left,
      z: pose.z - 1700 * left,
      rx: pose.rx + 82 * (1 - up),
      ry: pose.ry * near,
      lit: pose.lit * smooth(s / 0.45),
    };
  }

  function draw() {
    world.style.transform = `translate3d(${cam.px.toFixed(2)}px,${cam.py.toFixed(2)}px,${cam.cz.toFixed(2)}px)`;
    const at = scrolled();
    floor.style.transform = `translate3d(0,${(-at * 0.5).toFixed(1)}px,-900px)`;
    // On the title and only when it changes: a property on the root restyles every print.
    const gone = smooth(at / (grid.pitch * 0.55)).toFixed(3);
    if (gone !== away) {
      title.style.setProperty('--away', (away = gone));
      title.toggleAttribute('data-away', Number(gone) > 0.5);
    }
    const tall = root.clientHeight / k / 2 + 90;
    for (const p of [...shown, ...leaving]) {
      const { x, y, z, rx, ry, lit } = p.pose, turn = p === target ? 1 - square : 1;
      const d = z + cam.cz;
      p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px)`;
      p.face.style.transform = `rotateX(${(rx * turn).toFixed(2)}deg) rotateY(${(ry * turn).toFixed(2)}deg)`;
      // One the camera is about to pass fades out of its way.
      // One off the stage is not drawn, but stays there for the keyboard and for screen readers.
      const top = project(x, y, z, cam)[1] - FRAME.h / 2, off = top > tall || top + (grid.h * P) / (P - d) < -tall;
      const seenAt = p === target ? 1 : off ? 0 : lit * (d > 600 ? clamp01((900 - d) / 300) : 1);
      p.face.style.opacity = seenAt.toFixed(3);
      p.el.style.pointerEvents = seenAt < 0.3 ? 'none' : '';
      // The description is 13px in the print; it opens only where that reads at 11px or more.
      const readable = (13 * grid.type * k * P) / (P - d) >= 11;
      if (readable !== p.el.hasAttribute('data-readable')) p.el.toggleAttribute('data-readable', readable);
    }
  }

  /** Runs while the stage is on screen, except in flight, when the sheet holds still. */
  function start() {
    if (raf || flight || hold || !seen || !root.hasAttribute('data-live')) return;
    if (reduced()) { settle(); draw(); return; }
    let last = 0, acc = 0;
    const tick = (now: number) => {
      acc += Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const at = scrolled();
      while (acc >= STEP) { step(STEP, at); acc -= STEP; }
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function live() {
    root.removeAttribute('data-arming');
    root.setAttribute('data-live', '');
  }

  /* ---------- flights ---------- */

  function fly(to: Cam, turned: number, dur: number, done: () => void) {
    stop();
    cancelAnimationFrame(flight);
    if (reduced()) {
      cam = to; square = turned;
      draw();
      done();
      return;
    }
    const from = cam, was = square, t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      cam = lerp(from, to, ease(t));
      square = was + (turned - was) * smooth(t * 1.3);
      draw();
      if (t < 1) flight = requestAnimationFrame(tick);
      else {
        flight = 0;
        done();
      }
    };
    flight = requestAnimationFrame(tick);
  }

  function aim(p: Print | null) {
    for (const q of prints) q.el.toggleAttribute('data-target', q === p);
    target = p;
    root.classList.toggle('is-flying', !!p);
    if (types) types.inert = !!p;
  }

  const spotOf = (p: Print) => ({ x: p.pose.x, y: p.pose.y, z: p.pose.z, w: grid.w });

  function open(p: Print) {
    if (since != null) {
      since = null;
      root.classList.remove('is-arriving');
      settle();
    }
    const saved: Saved = { id: p.id, at: Date.now(), y: window.scrollY, type: filter?.type() };
    try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
    // The picture is about to fill the screen; ask for its largest size now.
    if (p.img) p.img.sizes = '100vw';
    aim(p);
    sound?.whoosh(true, FLY_IN / 1000);
    fly(shot(spotOf(p), view()), 1, FLY_IN, () => {
      root.classList.add('is-landed');
      go(p.el.href);
    });
  }

  function comeBack(p: Print, y: number | undefined) {
    stop();
    aim(p);
    if (y != null) window.scrollTo({ top: y, behavior: 'instant' });
    settle();
    alive = 0;
    pointer = null;
    over = null;
    cam = shot(spotOf(p), view());
    square = 1;
    draw();
    root.classList.remove('is-landed');
    hold = window.setTimeout(() => {
      hold = 0;
      sound?.whoosh(false, FLY_OUT / 1000, 0.7);
      fly(HOME, 0, FLY_OUT, () => {
        aim(null);
        draw();
        start();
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

  const printAt = (e: Event) => {
    const el = (e.target as Element).closest?.('[data-print]');
    return (el && prints.find((p) => p.el === el)) || null;
  };

  const onClick = (e: MouseEvent) => {
    const p = printAt(e);
    // New tab, new window, download: the browser's, not ours.
    if (!p || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (!target) open(p);
  };

  const onMove = (e: PointerEvent) => {
    if (!fine.matches || e.pointerType === 'touch') return;
    pointer = toFrame(e.clientX, e.clientY);
    const was = over;
    over = printAt(e);
    if (!over) return;
    if (over !== was && since == null && !target) sound?.pluck(shown.indexOf(over) % 5 + 5, across(grid, shown.indexOf(over)), 0.35);
    const r = over.el.getBoundingClientRect();
    over.el.style.setProperty('--gx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    over.el.style.setProperty('--gy', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };
  const onLeave = () => { pointer = null; over = null; };

  /** Tabbing to a print brings its row to the middle; to the filter, the title it sits under. */
  const onFocus = (e: FocusEvent) => {
    if (types?.contains(e.target as Node) && title.hasAttribute('data-away')) {
      window.scrollTo({ top: 0, behavior: reduced() ? 'instant' : 'smooth' });
      return;
    }
    const p = printAt(e);
    if (!p || target || !p.el.matches(':focus-visible')) return;
    const top = window.scrollY + (scrollTo(grid, shown.indexOf(p)) - scrolled()) * k;
    window.scrollTo({ top, behavior: reduced() ? 'instant' : 'smooth' });
  };

  const prefetched = new Set<string>();
  const onEnter = (e: Event) => {
    const p = printAt(e);
    if (!p || prefetched.has(p.el.href)) return;
    prefetched.add(p.el.href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = p.el.href;
    document.head.append(link);
  };

  /** Back from an exploration in a page the browser kept whole: fly out from where it landed. */
  const onShow = (e: PageTransitionEvent) => {
    if (e.persisted && target) comeBack(target, readSaved()?.y);
  };

  /** With reduced motion nothing runs between scrolls. */
  const onScroll = () => { if (reduced()) start(); };
  const onResize = () => {
    fit();
    if (!target && since == null) start();
  };

  const listening = new AbortController(), { signal } = listening;
  root.addEventListener('click', onClick, { signal });
  root.addEventListener('pointermove', onMove, { signal });
  root.addEventListener('pointerleave', onLeave, { signal });
  root.addEventListener('focusin', onFocus, { signal });
  root.addEventListener('pointerover', onEnter, { signal });
  root.addEventListener('focusin', onEnter, { signal });
  window.addEventListener('scroll', onScroll, { signal, passive: true });
  window.addEventListener('resize', onResize, { signal });
  window.addEventListener('pageshow', onShow, { signal });
  const watch = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) start();
    else stop();
  });
  watch.observe(root);

  filter?.watch(regroup);
  fit();
  // The bench has just taken its height, which moves the list a link may have pointed at.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  const saved = readSaved();
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const back = saved && prints.find((p) => p.id === saved.id);
  // A reload keeps the referrer, so it would look like coming back a second time.
  const fromIt = back && nav?.type !== 'reload' && (nav?.type === 'back_forward' || (document.referrer && new URL(document.referrer).pathname === new URL(back.el.href).pathname));
  let disposed = false;
  let intro: Intro | null = null;
  if (back && fromIt) {
    if (saved!.type) filter?.set(saved!.type);
    live();
    comeBack(back, saved!.y);
  } else {
    // The grid hangs below the title, so it waits (briefly) for the title's own font.
    const fonts = document.fonts?.ready ?? Promise.resolve();
    // Someone sent to the list, or already scrolled past the bench, would not see it.
    if (play && !reduced() && !location.hash && window.scrollY < 40) intro = play(root, sound ?? undefined);
    void Promise.all([Promise.race([fonts, new Promise((r) => setTimeout(r, 600))]), intro?.done]).then(() => {
      if (disposed) return;
      fit();
      settle();
      if (!reduced()) {
        since = 0;
        root.classList.add('is-arriving');
        step(0, scrolled());
      }
      draw();
      live();
      start();
      // After landing: while still arming, losing this would hide the title again.
      root.removeAttribute('data-intro');
    });
  }

  return {
    cam: () => ({ ...cam }),
    arriving: () => !root.hasAttribute('data-live') || since != null,
    dispose() {
      disposed = true;
      intro?.dispose();
      sound?.dispose();
      clearTimeout(hold);
      stop();
      cancelAnimationFrame(flight);
      watch.disconnect();
      listening.abort();
    },
  };
}
