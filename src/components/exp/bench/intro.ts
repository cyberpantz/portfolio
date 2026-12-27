/**
 * The opening of /explorations: a straight timeline in powers of ten of a
 * second, from the Planck time to now, whose scale runs in and out and ends on
 * now. San Francisco springs up out of it and stands under a field of stars.
 * The camera moves in on it and back out until it spans the screen; then
 * the fog rolls in through the Golden Gate and swallows it, and the title pops
 * in. bench.ts raises the grid out of the fog when `done` resolves.
 */
import type { Sound } from './sound';
import { CITY, COIT, SALESFORCE, TRANSAMERICA, blocks, corners, hills, reachAt, roofAt, skyline } from './skyline';

/** A bar of the music, at 104 to the minute. The city, its second wave and the title fall on first beats, the fog on a third. */
const BAR = 240 / 104;
/** Seconds from the start. `in`, `whole` and `now` are where the timeline's scale turns; `close` and `wide` are where the camera does. */
const T = { open: 0.25, in: 1.8, whole: 3.2, now: 4.6, city: 6, stars: 7.3, close: 11.2, wave: 6 + 3 * BAR, wide: 14.3, fog: 6 + 3.5 * BAR, letters: 6 + 6 * BAR, done: 6.2 + 6 * BAR, end: 9.2 + 6 * BAR };
/** When the fog has hidden the city. */
const GONE = T.fog + 3.2;
/** The timeline warms from the middle outward, then cools the same way: start, and how long the edges lag. */
const WARM = { from: 1.5, to: 4.5, lag: 0.7, takes: 1.1 };
/** The timeline's ends, as powers of ten of a second: the Planck time, and the age of the universe. */
const FIRST = -43, NOW = 17.64;
const STARS = 2100, WINDOWS = 230, PUFFS = 60;
const STEP = 1 / 120;
const TAU = Math.PI * 2;
const TEAL = [111, 208, 194], BLUE = [84, 132, 246], VIOLET = [190, 156, 255], PAPER = [244, 242, 236];
const ORANGE = [255, 158, 74], PINK = [255, 92, 160], RED = [240, 52, 66];
/** Cool turns to warm by way of this; straight across, teal to orange is grey. */
const VIA = [232, 104, 226];
/** Fog, before it takes on any colour. */
const FOG = [168, 175, 184];
/** The Golden Gate's own paint, and the city's walls against the night. */
const GATE = [255, 112, 72], STONE = [148, 156, 172], WALL = [21, 25, 34], FAR = [27, 34, 50];

const EVEN = Array.from({ length: 541 }, (_, i) => i / 270 - 1);
const HILLS = EVEN.map((q) => ({ q, h: hills(q) })), BLOCKS = EVEN.map((q) => ({ q, h: blocks(q) }));

export interface Intro {
  done: Promise<void>;
  dispose(): void;
}

/** A value on a spring. */
interface Spring { v: number; s: number; to: number; k: number; z: number }
const spring = (v: number, k: number, z: number): Spring => ({ v, s: 0, to: v, k, z });
function pull(p: Spring, dt: number) {
  p.s += ((p.to - p.v) * p.k - p.s * 2 * p.z * Math.sqrt(p.k)) * dt;
  p.v += p.s * dt;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

/** A place on the palette, 0 in the middle to 1 at the edges, and how warm it is just now. */
function tint(h: number, warm: number, a: number) {
  const t = clamp01(h) * 2, f = t < 1 ? t : t - 1;
  const [p, q] = t < 1 ? [TEAL, BLUE] : [BLUE, VIOLET], [r, s] = t < 1 ? [ORANGE, PINK] : [PINK, RED];
  const mix = (i: number) => {
    const cool = p[i] + (q[i] - p[i]) * f;
    const hot = r[i] + (s[i] - r[i]) * f, k = 1 - warm;
    return Math.round(cool * k * k + VIA[i] * 2 * k * warm + hot * warm * warm);
  };
  return `rgba(${mix(0)},${mix(1)},${mix(2)},${a.toFixed(3)})`;
}

const sup = (n: number) => String(n).replace(/./g, (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]));

/** Wraps each letter in a span, keeping words whole so the title still breaks between them. */
function split(h1: HTMLElement): HTMLElement[] {
  h1.setAttribute('aria-label', h1.textContent!.replace(/\s+/g, ' ').trim());
  const letters: HTMLElement[] = [];
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) { walk(child); continue; }
      const out = document.createDocumentFragment();
      for (const part of child.textContent!.split(/(\s+)/)) {
        if (!part.trim()) { out.append(part); continue; }
        const word = document.createElement('span');
        word.className = 'bench-word';
        for (const c of part) {
          const s = document.createElement('span');
          s.className = 'bench-letter';
          s.textContent = c;
          word.append(s);
          letters.push(s);
        }
        out.append(word);
      }
      child.replaceWith(out);
    }
  };
  walk(h1);
  return letters;
}

/** One cloud in one colour: layered noise, thinned to nothing at the edge. */
function cloud(colour: number[], seed: number): HTMLCanvasElement {
  const N = 128, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!, img = g.createImageData(N, N);
  const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u, low = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
    return top + (low - top) * v;
  };
  const layered = (x: number, y: number) => noise(x, y) * 0.52 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.14 + noise(x * 8.7, y * 8.7) * 0.07;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * 2 - 1, v = (y / N) * 2 - 1;
    // Noise bends the noise, which rounds it into billows.
    const bend = layered(u * 2 + 9, v * 2 + 4) * 1.1, n = layered(u * 2.1 + bend, v * 2.1 - bend);
    const i = (y * N + x) * 4;
    img.data.set([colour[0], colour[1], colour[2], 255 * smooth((n - 0.2) / 0.55) * smooth(1.15 * (1 - Math.hypot(u, v)))], i);
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function playIntro(root: HTMLElement, sound?: Sound): Intro {
  const letters = split(root.querySelector<HTMLElement>('h1')!);
  // The lower one keeps the timeline's afterimages; everything else is redrawn each frame above it.
  const layers = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.className = 'bench-intro';
    c.setAttribute('aria-hidden', 'true');
    root.append(c);
    return c;
  });
  root.setAttribute('data-intro', 'figure');
  const [trail, g] = layers.map((c) => c.getContext('2d')!);
  /** The fog has a small canvas of its own, over the rest. The browser stretches it, which costs next to nothing; stretching it here drops frames. */
  const haze = document.createElement('canvas').getContext('2d')!;
  const veil = haze.canvas;
  veil.className = 'bench-intro';
  veil.setAttribute('aria-hidden', 'true');
  root.append(veil);

  let w = 0, h = 0, cx = 0, cy = 0, rise = 0;
  /** The city's height as a share of `rise`, how much of the line one of its heights covers, and its corners. */
  let tall = 1, unit = 1, edges: number[] = [];
  /** The skyline's height and whose roof it is, at even steps along the line. Worked out once a size: it is far too slow to ask for each frame. */
  const FINE = 2400, heights = new Float32Array(FINE + 1), owners = new Int8Array(FINE + 1);
  const fine = (q: number) => Math.round(clamp01((q + 1) / 2) * FINE);
  /** At each of `edges`, the same two. */
  let outline: { q: number; h: number; b: number }[] = [];
  /** The windows that light with the music: each building's, from the ground up. */
  let panes: { q: number; y: number }[][] = [];
  const owner = (q: number) => {
    let best = -1, h = 0;
    CITY.forEach((b, i) => { const y = roofAt(b, (q - b.at) / (b.half * unit)); if (y > h) { h = y; best = i; } });
    return h > 0.14 ? best : -1;
  };
  const fit = () => {
    w = root.clientWidth; h = root.clientHeight;
    // As sharp as the screen, up to about five million pixels: past that a large window drops frames.
    const d = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(5.4e6 / (w * h))));
    layers.forEach((c, i) => {
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      [trail, g][i].setTransform(d, 0, 0, d, 0, 0);
    });
    cx = w / 2; cy = h / 2;
    rise = Math.min(h * 0.4, w * 0.42);
    // The city keeps its proportions, so on a narrow screen it stands lower.
    unit = Math.min(0.4, rise / (w * 0.52));
    tall = unit / (rise / (w * 0.52));
    edges = corners(unit);
    outline = edges.map((q) => ({ q, h: skyline(q, unit), b: owner(q) }));
    for (let i = 0; i <= FINE; i++) { const q = (i / FINE) * 2 - 1; heights[i] = skyline(q, unit); owners[i] = owner(q); }
    // About 6px apart when the camera is out.
    const across = 6 / (w * 0.52), up = 6.5 / (rise * tall);
    panes = CITY.map((b, i) => {
      const own: { q: number; y: number }[] = [], n = Math.floor((b.half * unit) / across);
      for (let y = 0.035; y < (b === SALESFORCE ? 0.84 : b.shape[0][1]); y += up) for (let k = -n; k <= n; k++) {
        const q = b.at + k * across;
        if (owners[fine(q)] === i && Math.min(heights[fine(q - across * 0.4)], heights[fine(q + across * 0.4)]) > y + up * 0.8) own.push({ q, y });
      }
      return own;
    });
  };
  fit();

  let t = 0, last = 0, acc = 0, rub = 0, raf = 0, over = false, titled = false, skipped = false, fade = 1;
  let resolve!: () => void;
  const done = new Promise<void>((r) => { resolve = r; });

  const stars = Array.from({ length: STARS }, () => ({
    x: Math.random() * 2.3 - 1.15, y: Math.random() * 2.3 - 1.15, z: Math.random(),
    size: 0.6 + Math.random() ** 3 * 1.5, beat: Math.random() * TAU, hue: Math.random(),
  }));
  const windows = Array.from({ length: WINDOWS }, () => ({
    i: Math.floor(Math.random() * CITY.length), out: Math.random() * 1.6 - 0.8, up: 0.04 + Math.random() * 0.88,
    beat: Math.random() * TAU, on: T.city + 1.2 + Math.random() * 3.2, size: 0.9 + Math.random() * 1.1, warm: Math.random() < 0.55,
  }));
  const banks = [TEAL, BLUE, VIOLET, PINK, BLUE, ORANGE].map((c, i) => cloud(c.map((v, j) => v + (FOG[j] - v) * 0.88), i));
  /** The fog, in long low rolls. It comes from the north, along the water first, and the towers' tops go last. */
  const puffs = Array.from({ length: PUFFS }, (_, i) => {
    const q = ((i * 0.618) % 1) * 2.3 - 1.15, up = (i / PUFFS) ** 1.25;
    return {
      q, up, size: 0.36 + Math.random() * 0.26, dx: 0.16 + Math.random() * 0.14, turn: (Math.random() - 0.5) * 0.3, flip: Math.random() < 0.5 ? -1 : 1,
      from: T.fog + ((1.15 - q) / 2.3) * 1.1 + up * 1.35 + Math.random() * 0.25,
      leave: T.letters - 1.4 + (1 - up) * 0.8 + Math.random() * 0.4, dense: 0.6 + Math.random() * 0.4, bank: banks[i % banks.length], beat: Math.random() * TAU,
    };
  });

  // The view of the timeline: the power of ten in the middle, the log of how many
  // lie between it and an edge, and how far the middle is stretched.
  const mid = spring(-24, 7, 0.85), span = spring(Math.log(1.6), 10, 0.5), bend = spring(5, 8, 0.6);
  const WHOLE = (NOW - FIRST) / 2 + 4;

  /** Where the mass is along the line: over from one edge to the other, and back. */
  const pulse = () => -1.4 * Math.cos(Math.PI * Math.max(0, Math.min(2, (t - 1.2) / 2.3)));
  /** A power of ten to its place between the edges, -1 to 1. */
  const warp = (e: number) => {
    const q = (e - mid.v) / Math.exp(span.v), b = Math.max(0, bend.v);
    const x = (q * (1 + b)) / (1 + b * Math.abs(q)), d = x - pulse();
    // A mass rolls along the line: time is drawn in around it and thinned beyond.
    return x - 0.16 * (d / 0.2) * Math.exp(-((d / 0.26) ** 2)) * (1 - x * x);
  };
  /** How far the line at q has become the city: outward from the middle, each part springing past its height. A second wave runs out as the camera comes back out. */
  const city = (q: number) => {
    const s = t - T.city - Math.abs(q) * 0.7;
    if (s <= 0) return 0;
    const v = Math.max(0, t - T.wave - Math.abs(q) * 1.1);
    return 1 - Math.exp(-3.2 * s) * Math.cos(5.5 * s) + 0.85 * smooth(v / 0.16) * Math.exp(-3 * v) * Math.sin(6.5 * v);
  };
  const built = () => smooth((t - T.city) / 1.4);
  /** In on downtown and back out, and how close that gets: closer on a narrow screen. */
  const push = () => smooth((t - T.city - 0.9) / (T.close - T.city - 0.9)) * (1 - smooth((t - T.close) / (T.wide - T.close)));
  const close = () => Math.max(1.4, Math.min(2.1, 800 / w));
  const zoom = () => 1 + (close() - 1) * push();
  /** Midway between Salesforce Tower and the Transamerica Pyramid. */
  const look = () => 0.045 * push();
  /** The ground sinks as the camera nears, so it closes on the middle of the buildings and not their feet. */
  const ground = () => cy + h * 0.15 * built() + (zoom() - 1) * 0.45 * tall * rise;
  /** A point along the line, and up from it in shares of `rise`. */
  const at = (q: number, up: number): [number, number] => {
    const s = zoom();
    return [cx + s * (q - look()) * w * 0.52, ground() - s * up * rise];
  };
  /** The waterline stirs just ahead of the fog, from the side the fog comes from. */
  const ripple = (q: number) => {
    const a = smooth((t - T.close - 0.5 - (1 - q) * 0.55) / 1.5);
    return a && a * (0.011 * Math.sin(q * 24 + t * 4.2) + 0.006 * Math.sin(q * 41 + t * 5.9));
  };
  /** With the sound on, the timeline's marks are an equalizer: low notes to the left. They jump up and fall back. */
  const bars = new Float32Array(28);
  let loud = 0;
  const listen = (dt: number) => {
    const now = sound?.levels();
    loud += ((now ? 1 : 0) - loud) * (1 - Math.exp(-6 * dt));
    for (let i = 0; i < bars.length; i++) bars[i] = Math.max(now ? now[i] : 0, bars[i] - 2.6 * dt);
  };
  const bar = (q: number) => {
    const x = clamp01((q + 1) / 2) * (bars.length - 1), i = Math.min(bars.length - 2, Math.floor(x));
    return (bars[i] + (bars[i + 1] - bars[i]) * (x - i)) ** 1.6;
  };
  /** How loud each building's part of the music is: it stands where its marks stood, and keeps their notes. `caps` are the recent highest, which fall slowly. */
  const meters = new Float32Array(CITY.length), caps = new Float32Array(CITY.length);
  /** The low notes, all together. */
  let thump = 0;
  const meter = (dt: number) => {
    CITY.forEach((b, i) => {
      meters[i] = bar(b.at) * loud;
      caps[i] = Math.max(meters[i], caps[i] - 0.55 * dt);
    });
    thump = Math.max(bars[2], bars[4], bars[6]) * loud;
  };
  /** A building stands a little taller on its notes: enough to see, not enough to change the skyline. */
  const stretch = (i: number) => (i < 0 ? 1 : 1 + 0.045 * meters[i]);
  const crest = (q: number) => heights[fine(q)] * tall * Math.max(0, city(q)) * stretch(owners[fine(q)]);
  const colour = (h: number, a: number) => {
    const late = clamp01(h) * WARM.lag;
    return tint(h, smooth((t - WARM.from - late) / WARM.takes) * (1 - smooth((t - WARM.to - late) / WARM.takes)), a);
  };
  const rgba = (c: number[], a: number) => `rgba(${c},${a.toFixed(3)})`;

  function step(dt: number) {
    t += dt;
    if (t > T.open) {
      // Out to the whole of time, in on a stretch of it, out again, and in on now.
      mid.to = t > T.now ? NOW : t > T.in && t < T.whole ? -9 : (FIRST + NOW) / 2;
      span.to = Math.log(t > T.now ? 2.6 : t > T.in && t < T.whole ? 4 : WHOLE);
      bend.to = t > T.in && t < T.whole ? 1.6 : 0.3;
    }
    for (const p of [mid, span, bend]) pull(p, dt);
    if (!titled && t > T.letters) title();
    if (t > T.done) finish();
  }

  function title() {
    titled = true;
    root.setAttribute('data-intro', 'title');
    letters.forEach((l, i) => l.animate(
      [{ opacity: 0, transform: 'translateY(0.32em) scale(0.5)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }],
      { duration: skipped ? 380 : 800, delay: i * (skipped ? 8 : 24), easing: 'cubic-bezier(0.3, 1.7, 0.45, 1)', fill: 'both' },
    ));
  }

  function finish() {
    if (over) return;
    over = true;
    if (skipped) sound?.hush();
    unlisten();
    resolve();
  }

  function timeline() {
    const reach = 1 - (1 - clamp01(t / 1.1)) ** 4, gone = 1 - smooth((t - T.city) / (0.7 + 0.5 * loud));
    // With the music on, the marks break up into the buildings' windows, and fall to where those are lit.
    const broken = loud * smooth((t - T.city - 0.1) / 0.6);
    if (gone <= 0) return;
    const m = pulse(), per = (w * 0.52) / Math.exp(span.v), far = (Math.exp(span.v) + 1) * 1.3;
    const lit = (q: number) => Math.exp(-(((q - m) / 0.16) ** 2));
    const grown = (q: number) => {
      const s = t - T.open - Math.abs(q) * 0.7;
      return s <= 0 ? 0 : 1 - Math.exp(-4 * s) * Math.cos(9 * s);
    };

    trail.lineCap = 'round';
    trail.lineWidth = 1.4;
    for (let n = -30; n < 30; n++) {
      const q = n / 30, r = (n + 1) / 30;
      trail.beginPath();
      trail.moveTo(...at(q * reach, 0));
      trail.lineTo(...at(r * reach, 0));
      trail.strokeStyle = colour(Math.abs(q), 0.95 * gone);
      trail.stroke();
    }
    trail.setLineDash(broken > 0.01 ? [6.5 - 3.5 * broken, 3.5 * broken] : []);
    for (let e = Math.floor(mid.v - far); e <= mid.v + far; e++) {
      if (e < FIRST) continue;
      for (let n = 1; n < (per > 45 ? 10 : 2); n++) {
        const p = e + Math.log10(n), q = warp(p);
        if (Math.abs(q) > 1) continue;
        const major = n === 1, ahead = p > NOW ? 0.4 : 1;
        // Each mark is carried up by the city as it rises.
        const still = (major ? (e % 10 ? 0.17 : 0.3) : 0.075) + 0.16 * lit(q) * (major ? 1 : 0.5);
        const up = (still * (1 - 0.6 * loud) + (major ? 0.52 : 0.34) * bar(q) * loud) * grown(q) * gone + crest(q) * (1 - broken * (1 - bar(q)));
        trail.beginPath();
        trail.moveTo(...at(q, major ? -up * 0.35 * gone : 0));
        trail.lineTo(...at(q, up));
        trail.strokeStyle = colour(Math.abs(q), Math.min(1, (major ? 0.8 : 0.42) + lit(q) * 0.4) * ahead * gone);
        trail.lineWidth = major ? 1.5 : 0.8;
        trail.stroke();
      }
    }

    trail.setLineDash([]);

    g.font = '11px ui-monospace, Menlo, monospace';
    g.textAlign = 'center';
    const every = w < 640 && per < 14 ? 20 : per < 26 ? 10 : per < 90 ? 5 : 1;
    const label = (e: number, text: string) => {
      const q = warp(e), a = clamp01((1 - Math.abs(q)) * 9) * clamp01(grown(q)) * gone;
      if (a <= 0) return;
      g.fillStyle = rgba(PAPER, 0.75 * a);
      g.fillText(text, at(q, 0)[0], cy + rise * 0.2 + 18);
    };
    for (let e = Math.ceil(FIRST / every) * every; e < NOW - every * 0.3; e += every) label(e, `10${sup(e)} s`);
    label(NOW, 'now');
  }

  /** Stars in depth: the camera drifts in among them, and back when it leaves the city. */
  function sky() {
    const a = smooth((t - T.stars) / 2.2) * (1 - smooth((t - T.letters) / 1.6));
    if (a <= 0) return;
    const move = (s: number) => 0.04 * (s - T.stars) - 0.34 * smooth((s - T.close) / (T.wide - T.close));
    const now = move(t), was = move(t - 0.035), side = 0.02 * (t - T.stars), g0 = ground(), vy = cy - h * 0.08, wide = Math.max(w, h) * 0.5;
    // Stars behind the thick of the fog go out.
    const open = 1 - smooth((t - T.fog - 2.1) / 0.8);
    for (const s of stars) {
      const z = ((s.z - now) % 1 + 1) % 1 + 0.05, z0 = z + now - was;
      const x = cx + ((s.x - side) / z) * wide, y = vy + (s.y / z) * wide;
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
      const low = (y > g0 - 2 ? smooth((t - T.fog) / 1.5) : 1) * (Math.abs(y - cy) < h * 0.2 ? open : 1);
      if (low < 0.02) continue;
      const lum = a * low * clamp01((1.05 - z) * 4) * (0.55 + 0.45 * (1 - z)) * (0.8 + 0.2 * Math.sin(t * 2.4 + s.beat));
      if (lum < 0.02) continue;
      const size = s.size * (0.5 + 0.75 * Math.min(1.6, 0.35 / z));
      const c = s.hue < 0.7 ? rgba(PAPER, lum) : colour((s.hue - 0.7) / 0.3, lum);
      const px = z0 > 0.04 ? cx + ((s.x - side) / z0) * wide : x, py = z0 > 0.04 ? vy + (s.y / z0) * wide : y;
      if (Math.hypot(px - x, py - y) > 2) {
        trail.strokeStyle = c;
        trail.lineWidth = size;
        trail.beginPath(); trail.moveTo(px, py); trail.lineTo(x, y); trail.stroke();
      } else {
        trail.fillStyle = c;
        if (size < 1) trail.fillRect(x - size, y - size, size * 2, size * 2);
        else { trail.beginPath(); trail.arc(x, y, size, 0, TAU); trail.fill(); }
      }
    }
  }

  type Place = (q: number, up: number) => [number, number];
  const path = (point: Place, up: (q: number) => number, n: number) => {
    g.beginPath();
    for (let i = 0; i <= n; i++) g.lineTo(...point((i / n) * 2 - 1, up((i / n) * 2 - 1)));
    g.stroke();
  };

  /** San Francisco: hills, the blocks behind, downtown with its faces, and the Golden Gate. */
  function town() {
    const solid = 1 - smooth((t - GONE + 1) / 1);
    if (solid <= 0) return;
    const a = built() * solid, detail = smooth((t - T.city - 1) / 0.9) * solid, grow = (known: { q: number; h: number }[]) => known.map(({ q, h }): [number, number] => [q, h * tall * Math.max(0, city(q))]);
    const across = (alpha: number) => {
      const p = g.createLinearGradient(at(-1, 0)[0], 0, at(1, 0)[0] + 0.01, 0);
      for (const x of [0, 0.25, 0.5, 0.75, 1]) p.addColorStop(x, colour(Math.abs(x * 2 - 1), alpha));
      return p;
    };
    const mass = (points: [number, number][], fill: number[], edge: number, width: number) => {
      g.beginPath();
      for (const [q, y] of points) g.lineTo(...at(q, y));
      g.lineWidth = width;
      g.lineJoin = 'round';
      g.strokeStyle = across(edge * a);
      g.stroke();
      for (let i = shore.length; i--;) g.lineTo(...at(shore[i], ripple(shore[i])));
      g.fillStyle = rgba(fill, a);
      g.fill();
    };
    const shore = Array.from({ length: 161 }, (_, i) => i / 80 - 1);
    sutro(a);
    mass(grow(HILLS), [23, 27, 37], 0.4, 0.9);
    mass(grow(BLOCKS), FAR, 0.42, 0.9);
    mass(outline.map(({ q, h, b }) => [q, h * tall * Math.max(0, city(q)) * stretch(b)]), WALL, 0.95, 1.5);
    // Lit as they rise, so the marks have something to turn into.
    lit(smooth((t - T.city - 0.15) / 0.6) * solid);
    faces(detail);
    crown(detail);
    ferry(detail);
    gate(a);
    g.strokeStyle = across(0.85 * solid);
    g.lineWidth = 1.2;
    g.beginPath();
    for (const q of shore) g.lineTo(...at(q, ripple(q)));
    g.stroke();
    // The fog lies thickest on the water, and hides this first.
    water(detail * (1 - smooth((t - T.fog - 1.2) / 1)), across);
  }

  /** Each building is a level meter: its windows light from the ground up with its part of the music, warmer toward the top. */
  function lit(a: number) {
    if (a * loud < 0.02) return;
    const s = zoom(), wide = 3.1 * s, high = 2.7 * s, row = 6.5 / (rise * tall);
    CITY.forEach((b, i) => {
      const roof = b.shape[0][1], c = Math.max(0, city(b.at)) * tall * stretch(i), top = meters[i] * roof, cap = caps[i] * roof;
      for (const [from, to, warm, alpha] of [[0, 0.45, 0, 0.5], [0.45, 0.75, 0.5, 0.62], [0.75, 1.1, 1, 0.8]]) {
        g.beginPath();
        for (const { q, y } of panes[i]) {
          if (y < from * roof || y >= to * roof || (y > top && Math.abs(y - cap) > row / 2)) continue;
          const [px, py] = at(q, y * c);
          g.rect(px - wide / 2, py - high, wide, high);
        }
        g.fillStyle = tint(Math.abs(b.at), warm, alpha * a * loud);
        g.fill();
      }
    });
  }

  /** Salesforce Tower's crown, which is a real screen: nine floors of lights showing slow, coarse moving pictures. */
  function crown(a: number) {
    if (a < 0.01) return;
    const i = CITY.indexOf(SALESFORCE), c = Math.max(0, city(SALESFORCE.at)) * tall * stretch(i), half = SALESFORCE.half * unit, cols = 11, rows = 7;
    const bright = a * (0.72 + 0.28 * Math.max(meters[i], thump)), s = zoom();
    const [x, y] = at(SALESFORCE.at, 0.94 * c), far = rise * tall * s * (0.3 + 0.07 * thump);
    const glow = g.createRadialGradient(x, y, 0, x, y, far), drift = 0.5 + 0.5 * Math.sin(t * 0.55);
    glow.addColorStop(0, tint(0.3, drift, 0.34 * bright));
    glow.addColorStop(0.4, tint(0.3, drift, 0.1 * bright));
    glow.addColorStop(1, tint(0.3, drift, 0));
    g.fillStyle = glow;
    g.fillRect(x - far, y - far, far * 2, far * 2);
    for (let r = 0; r < rows; r++) {
      const up = 0.872 + ((r + 0.5) / rows) * 0.118, reach = reachAt(SALESFORCE, up) * 0.95;
      const [left, py] = at(SALESFORCE.at - reach * half, up * c), wide = ((at(SALESFORCE.at + reach * half, 0)[0] - left) / cols), high = (0.118 / rows) * c * s * rise;
      for (let k = 0; k < cols; k++) {
        // Two slow swells crossing, like cloud or water seen from very far off.
        const v = 0.5 + 0.28 * Math.sin(k * 0.62 - t * 1.5 + r * 0.45) + 0.22 * Math.sin(k * 0.31 + t * 0.9 - r * 0.8);
        g.fillStyle = tint(0.15 + 0.5 * v, clamp01(drift * 1.3 - 0.15 + (r / rows - 0.5) * 0.7), (0.3 + 0.7 * v) * bright);
        g.fillRect(left + k * wide, py - high / 2, wide * 0.84, high * 0.82);
      }
    }
  }

  /** The city's reflection, in dashes that shift with the swell. */
  function water(a: number, across: (alpha: number) => CanvasGradient) {
    if (a < 0.01) return;
    const rows = 15, wide = Math.max(90, Math.round(w / 9));
    for (let j = 1; j <= rows; j++) {
      const deep = (j / rows) ** 1.35;
      g.beginPath();
      for (let i = 0; i < wide; i++) {
        const q = ((i + 0.5) / wide) * 2 - 1 + Math.sin(t * 0.9 + j * 1.9) * 0.004;
        const len = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.3 + j * 4.1);
        // What is lit reaches further down the water.
        if (crest(q) * (1 - loud * 0.5 * (1 - bar(q))) < deep * tall * 0.95 || len < 0.25) continue;
        const y = -0.42 * deep * tall + ripple(q) * (1 - deep * 0.6);
        g.moveTo(...at(q - (len * 0.8) / wide, y));
        g.lineTo(...at(q + (len * 0.8) / wide, y));
      }
      g.strokeStyle = across(Math.min(1, 0.42 + 0.3 * thump) * (1 - deep * 0.8) * a);
      g.lineWidth = 1;
      g.stroke();
    }
  }

  function lights() {
    for (const m of windows) {
      const b = CITY[m.i];
      const a = smooth((t - m.on) / 0.3) * (0.62 + 0.38 * Math.sin(t * 1.3 + m.beat)) * (1 - smooth((t - T.fog - 1.9) / 1));
      if (a < 0.02) continue;
      const [x, y] = at(b.at + m.out * b.half * unit * 0.9, roofAt(b, m.out) * tall * stretch(m.i) * Math.max(0, city(b.at)) * m.up);
      const size = m.size * Math.min(1.3, zoom());
      g.fillStyle = m.warm ? `rgba(255,214,150,${a.toFixed(3)})` : colour(m.beat / TAU, a);
      g.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }

  /** How many times smaller than the screen the fog is drawn. It is soft enough not to show. */
  const SMALL = 7;
  let misted = -1;
  const thick = () => smooth((t - T.fog - 2.1) / 1.2);

  /** Mist the city shows through, until it closes in at the end and the city fades behind it. */
  function fog() {
    // Fog is slow: 30 times a second does.
    if (t - misted < 0.032) return;
    misted = t;
    const vw = Math.ceil(w / SMALL), vh = Math.ceil(h / SMALL);
    // Setting the size makes a new picture, which costs more than clearing the old one.
    if (veil.width !== vw || veil.height !== vh) { veil.width = vw; veil.height = vh; }
    haze.setTransform(1, 0, 0, 1, 0, 0);
    haze.clearRect(0, 0, vw, vh);
    for (const p of puffs) {
      const s = t - p.from, a = s > 0 ? p.dense * (0.18 + 0.27 * thick()) * smooth(s / 1.2) * (1 - smooth((t - p.leave) / 2)) : 0;
      if (a < 0.004) continue;
      const roll = 1 - Math.exp(-s * 0.7), r = Math.min(w * 0.6, h * 0.62) * p.size * (0.59 + 0.65 * roll);
      const x = cx + (p.q * 0.55 + p.dx * (1 - roll) - 0.02 * s) * w, y = ground() + h * (0.07 - p.up * 0.74) - Math.sin(s * 0.7 + p.beat) * h * 0.012;
      haze.setTransform(1 / SMALL, 0, 0, 1 / SMALL, x / SMALL, y / SMALL);
      haze.rotate(p.turn);
      // Drawn out sideways, as fog lies.
      haze.scale(2.1 * p.flip, 1);
      haze.globalAlpha = a;
      haze.drawImage(p.bank, -r, -r, r * 2, r * 2);
    }
    // It lies in a bank across the middle, clear of the top and bottom edges.
    const band = haze.createLinearGradient(0, 0, 0, vh);
    for (const [y, a] of [[0.02, 0], [0.14, 0.35], [0.3, 1], [0.76, 1], [0.9, 0.35], [0.99, 0]]) band.addColorStop(y, `rgba(0,0,0,${a})`);
    haze.setTransform(1, 0, 0, 1, 0, 0);
    haze.globalAlpha = 1;
    haze.globalCompositeOperation = 'destination-in';
    haze.fillStyle = band;
    haze.fillRect(0, 0, vw, vh);
    haze.globalCompositeOperation = 'source-over';
  }

  function faces(a: number) {
    if (a < 0.01) return;
    const px = rise * tall * Math.min(1.5, close());
    for (const [i, b] of CITY.entries()) {
      const c = Math.max(0, city(b.at)) * tall * stretch(i), half = b.half * unit, base = b === COIT ? 0.17 : 0.03;
      const p = (out: number, y: number) => at(b.at + out * half, y * c), roof = b.shape[0][1];
      const level = (y: number, inset = 0.88) => { const r = reachAt(b, y) * inset; g.moveTo(...p(-r, y)); g.lineTo(...p(r, y)); };
      const upright = (out: number) => { const y = roofAt(b, out) - 0.02; if (y > base) { g.moveTo(...p(out, base)); g.lineTo(...p(out, y)); } };
      g.beginPath();
      g.lineWidth = 0.8;
      g.strokeStyle = colour(Math.abs(b.at), (b.face === 'floors' ? 0.55 : 0.36) * a);
      // Kept about 4px apart, or they fill in. Spaced for one size, or they slide as the camera moves.
      const floor = (y: number) => Math.max(y, 4 / Math.max(1, px));
      if (b.face === 'floors') for (let y = base; y < (b === TRANSAMERICA ? 0.62 : 0.86); y += floor(0.021)) level(y);
      if (b.face === 'grid') for (let y = base; y < roof - 0.03; y += floor(0.05)) level(y);
      if (b.face === 'bays') for (let x = -0.8; x < 0.85; x += 0.2) upright(x);
      if (b.face === 'grid') for (const x of [-0.6, -0.2, 0.2, 0.6]) upright(x);
      if (b.face === 'braces') for (let i = 0; i < 4; i++) {
        const y = 0.04 + i * 0.155, r = reachAt(b, y + 0.155) * 0.94;
        g.moveTo(...p(-r, y)); g.lineTo(...p(r, y + 0.155)); g.moveTo(...p(r, y)); g.lineTo(...p(-r, y + 0.155));
      }
      g.stroke();
      if (b === SALESFORCE) {
        // The crown is an open screen, lit at night.
        g.beginPath();
        g.strokeStyle = rgba(PAPER, 0.3 * a);
        for (const x of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) { g.moveTo(...p(x, 0.88)); g.lineTo(...p(x, roofAt(b, x) - 0.012)); }
        g.stroke();
      }
      if (b === TRANSAMERICA) {
        // The wings stop partway down the pyramid's sides.
        g.beginPath();
        g.strokeStyle = colour(Math.abs(b.at), 0.8 * a);
        for (const s of [-1, 1]) { g.moveTo(...p(s * 0.17, 0.64)); g.lineTo(...p(s * 0.3, 0.42)); }
        g.stroke();
      }
      if (b === COIT) {
        g.beginPath();
        g.strokeStyle = rgba(PAPER, 0.7 * a);
        for (const x of [-0.5, 0, 0.5]) { g.moveTo(...p(x, 0.338)); g.lineTo(...p(x, 0.368)); }
        g.stroke();
      }
    }
  }

  /** The Ferry Building on the water, in front of everything. */
  function ferry(a: number) {
    const x = -0.075, p = (dx: number, y: number) => at(x + dx * unit, y * tall);
    const line: [number, number][] = [
      [-0.3, 0], [-0.3, 0.06], [-0.035, 0.075], [-0.035, 0.16], [-0.026, 0.16], [-0.026, 0.195], [-0.016, 0.195], [-0.016, 0.22], [0, 0.265],
      [0.016, 0.22], [0.016, 0.195], [0.026, 0.195], [0.026, 0.16], [0.035, 0.16], [0.035, 0.075], [0.3, 0.06], [0.3, 0],
    ];
    g.beginPath();
    for (const [dx, y] of line) g.lineTo(...p(dx, y));
    g.fillStyle = rgba(WALL, a);
    g.fill();
    g.strokeStyle = rgba(STONE, 0.6 * a);
    g.lineWidth = 1.1;
    g.stroke();
    g.beginPath();
    g.lineWidth = 0.7;
    for (let i = -11; i <= 11; i++) if (Math.abs(i) > 1) { g.moveTo(...p(i * 0.025, 0.01)); g.lineTo(...p(i * 0.025, 0.04)); }
    g.stroke();
    const [mx, my] = p(0, 0.125);
    g.beginPath();
    g.arc(mx, my, 0.02 * rise * tall * zoom(), 0, TAU);
    g.stroke();
  }

  /** Sutro Tower's three prongs, behind Twin Peaks. */
  function sutro(a: number) {
    const p = (dx: number, y: number) => at(-0.715 + dx * unit, y * tall * Math.max(0, city(-0.715)));
    g.beginPath();
    for (const s of [-1, 0, 1]) { g.moveTo(...p(s * 0.034, 0.1)); g.lineTo(...p(s * 0.02, 0.36)); g.lineTo(...p(s * 0.024, 0.47)); }
    for (const [y, r] of [[0.28, 0.024], [0.36, 0.021], [0.42, 0.023]]) { g.moveTo(...p(-r, y)); g.lineTo(...p(r, y)); }
    g.strokeStyle = colour(0.72, 0.6 * a);
    g.lineWidth = 0.9;
    g.stroke();
  }

  /** The Golden Gate, small and in its own orange, past the north end of the city. */
  function gate(a: number) {
    const mid = 0.775, half = 0.15, c = Math.max(0, city(mid)) * tall;
    const p: Place = (x, up) => at(mid + x * half, (0.085 + up * 0.36) * c);
    const hang = (x: number) => (Math.abs(x) < 0.52 ? 0.06 + 0.94 * (x / 0.52) ** 2 : Math.max(0, (1 - Math.abs(x)) / 0.48) ** 1.5);
    g.strokeStyle = rgba(GATE, 0.5 * a);
    g.lineWidth = 0.7;
    g.beginPath();
    for (let i = 1; i < 30; i++) { const x = i / 15 - 1; g.moveTo(...p(x, 0)); g.lineTo(...p(x, hang(x))); }
    g.stroke();
    g.strokeStyle = rgba(GATE, 0.95 * a);
    g.lineWidth = 1.2;
    path(p, hang, 60);
    path(p, () => 0, 2);
    path(p, () => -0.035, 2);
    // Lamps strung along the cable, for the high notes.
    if (loud > 0.02) for (let i = 1; i < 32; i++) {
      const x = i / 16 - 1, [px, py] = p(x, hang(x)), r = 1.1 * Math.min(1.5, zoom());
      g.fillStyle = `rgba(255,214,150,${(a * loud * (0.15 + 0.85 * bar(0.4 + 0.5 * (i / 32)))).toFixed(3)})`;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
    g.beginPath();
    for (const s of [-0.52, 0.52]) {
      for (const o of [-0.03, 0.03]) { g.moveTo(...p(s + o, -0.23)); g.lineTo(...p(s + o * 0.7, 1.07)); }
      for (const y of [0.24, 0.48, 0.72, 0.95]) { g.moveTo(...p(s - 0.024, y)); g.lineTo(...p(s + 0.024, y)); }
    }
    g.lineWidth = 1.5;
    g.stroke();
  }

  function draw(dt: number) {
    if (t > T.fog) fog();
    // Once the fog has closed there is no city to draw, and once the stars are out nothing at all.
    const [gone, dark] = [t > GONE, t > T.letters + 1.6];
    if (gone) g.canvas.style.display = 'none';
    if (dark) { trail.canvas.style.display = 'none'; return; }
    if (!gone) g.clearRect(0, 0, w, h);
    rub += dt;
    if (t > T.city + 1.2) trail.clearRect(0, 0, w, h);
    else if (rub > 0.024) {
      // The timeline leaves afterimages, each pass rubbing out part of the last. Lighter,
      // more frequent passes round to nothing in 8 bits and leave a ghost behind.
      trail.globalCompositeOperation = 'destination-out';
      trail.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-rub * 10)).toFixed(3)})`;
      trail.fillRect(0, 0, w, h);
      trail.globalCompositeOperation = 'source-over';
      rub = 0;
    }
    g.lineCap = 'round';
    if (t < T.letters) { listen(dt); meter(dt); }
    timeline();
    if (t < T.city) return;
    sky();
    if (gone) return;
    town();
    lights();
  }

  const frame = (now: number) => {
    // In silence, a stalled frame slows the piece down instead of skipping part of it.
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    acc += dt;
    last = now;
    // Music that waits for pictures sounds drunk, so with the sound on the pictures keep up with it.
    const heard = skipped ? null : sound?.music(t);
    if (heard != null) {
      const late = heard - t - acc;
      acc = Math.max(0, acc + (Math.abs(late) > 0.12 ? late : late * 0.1));
    }
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    draw(dt);
    if (skipped) {
      fade = Math.max(0, fade - 0.08);
      for (const c of [...layers, veil]) c.style.opacity = String(fade);
    }
    if (t < T.end && fade > 0) raf = requestAnimationFrame(frame);
    else for (const c of [...layers, veil]) c.remove();
  };

  /** Any press, key or scroll goes straight to the title and the prints. */
  function skip(e: Event) {
    // Turning the sound on is not asking to leave, nor is tabbing to the button that does it.
    // The button keeps the focus once pressed, so only the keys that press it are its own.
    const { key } = e as KeyboardEvent, onSound = (e.target as Element | null)?.closest?.('[data-sound]');
    if (over || key === 'Tab' || (onSound && (!key || key === 'Enter' || key === ' '))) return;
    skipped = true;
    if (!titled) title();
    finish();
  }
  const events = ['pointerdown', 'keydown', 'wheel'] as const;
  function unlisten() {
    button.remove();
    for (const e of events) window.removeEventListener(e, skip, true);
    window.removeEventListener('resize', fit);
  }
  for (const e of events) window.addEventListener(e, skip, { capture: true, passive: true });
  window.addEventListener('resize', fit);
  // The listeners above do the work; this says so, and gives a screen reader something to press.
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'bench-skip';
  button.textContent = 'Skip intro';
  button.addEventListener('click', skip);
  root.append(button);
  // The first use of each large picture stalls a frame, so the fog's rolls and the prints are readied now, while little moves.
  haze.globalAlpha = 0.004;
  for (const b of banks) haze.drawImage(b, 0, 0, 8, 8);
  haze.globalAlpha = 1;
  for (const img of root.querySelectorAll('img')) void img.decode().catch(() => {});
  raf = requestAnimationFrame(frame);

  return {
    done,
    dispose() {
      cancelAnimationFrame(raf);
      unlisten();
      for (const c of [...layers, veil]) c.remove();
      root.removeAttribute('data-intro');
    },
  };
}
