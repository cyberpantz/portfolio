/**
 * Where the prints lie on the bench: a fresh scatter for each seed, placed
 * on screen as the camera sees them from HOME, then carried back into the
 * world at each print's depth.
 */
import { FRAME, HOME, ORIGIN, P, type Cam } from './camera';

export interface BenchSpot {
  x: number;
  y: number;
  /** Print width; the picture is 4:3 with a caption strip below. */
  w: number;
  /** Turn on the bench, degrees. */
  r: number;
  /** Height above the bench; nearer the camera is larger. */
  z: number;
}

/** The caption strip under the picture, frame px. */
export const CAPTION = 50;
export const printH = (w: number) => w * 0.75 + CAPTION;

/** A print past the screen's edge keeps at least this share of each side in view. */
export const PEEK = 0.45;

/**
 * What the opening view has room for, in frame px as seen from HOME: the
 * visible stage, and what lies over it (the title, the hint) to keep clear.
 * Both change with the window, because the stage scales and the type does not.
 */
export interface Room {
  screen: Box;
  clear: Box[];
}

/** The room before the script has measured any: the frame itself, with the title's corner. */
export const STILL_ROOM: Room = {
  screen: { x0: 0, y0: 0, x1: FRAME.w, y1: FRAME.h },
  clear: [{ x0: 0, y0: 0, x1: 660, y1: 250 }],
};
const DEPTH = [-600, 180] as const;
const WIDTH = [210, 320] as const;
const GAP = 18;
/** Prints that must lie wholly on screen at HOME. */
export const ON_SCREEN = 7;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A spot's footprint on screen from camera `c`. */
export function footprint(s: BenchSpot, c: Cam = HOME): Box {
  const k = P / (P - (s.z + c.cz));
  const x0 = ORIGIN.x + (s.x + c.px - ORIGIN.x) * k, y0 = ORIGIN.y + (s.y + c.py - ORIGIN.y) * k;
  return { x0, y0, x1: x0 + s.w * k, y1: y0 + printH(s.w) * k };
}

const overlap = (a: Box, b: Box, m = 0) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + m) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + m);

/**
 * `n` spots that do not overlap one another or the title when seen from
 * HOME. Depths and widths are shuffled ladders, so every scatter spans the
 * whole range; positions are drawn until one fits, and a scatter that
 * jams, or leaves too few on the opening screen, is drawn again. The
 * `prominent` indices take the nearest depths and widest widths.
 */
export function scatter(n: number, seed: number, room: Room = STILL_ROOM, prominent: readonly number[] = []): BenchSpot[] {
  const rand = rng(seed);
  let best: { spots: BenchSpot[]; cost: number } | null = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const next = attemptScatter(n, rand, room, prominent);
    if (!best || next.cost < best.cost) best = next;
    if (next.cost === 0) break;
  }
  return best!.spots;
}

function attemptScatter(n: number, rand: () => number, { screen, clear }: Room, prominent: readonly number[]): { spots: BenchSpot[]; cost: number } {
  // The screen and a little past its right and bottom edges.
  const area = { x0: screen.x0 + 20, y0: screen.y0 + 40, x1: screen.x1 + 160, y1: screen.y1 + 150 };
  const ladder = ([lo, hi]: readonly [number, number]) => {
    const v = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * (i + rand() * 0.8)) / Math.max(1, n - 0.2));
    for (let i = v.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [v[i], v[j]] = [v[j], v[i]];
    }
    return v;
  };
  // The top rungs go to the prominent prints; the rest keep their shuffled order.
  const promote = (v: number[]) => {
    const top = [...v].sort((x, y) => y - x).slice(0, prominent.length);
    const rest = v.filter((x) => !top.includes(x));
    return v.map((_, i) => (prominent.includes(i) ? top[prominent.indexOf(i)] : rest.shift()!));
  };
  const zs = promote(ladder(DEPTH)), ws = promote(ladder(WIDTH));
  // Place the nearest (largest on screen) first: they are the hardest to fit.
  const order = [...zs.keys()].sort((a, b) => zs[b] - zs[a]);
  const placed: Box[] = [];
  const out: BenchSpot[] = new Array(n);
  let total = 0;
  for (const [rank, i] of order.entries()) {
    const z = zs[i], w = Math.round(ws[i]), k = P / (P - (z + HOME.cz));
    const sw = w * k, sh = printH(w) * k;
    // The first ON_SCREEN go wholly on screen; the rest may hang past its edges.
    const a = rank < ON_SCREEN
      ? { x0: area.x0, y0: area.y0, x1: screen.x1 - 16, y1: screen.y1 - 16 }
      : { x0: area.x0, y0: area.y0, x1: Math.min(area.x1, screen.x1 + sw * (1 - PEEK)), y1: Math.min(area.y1, screen.y1 + sh * (1 - PEEK)) };
    let best: { box: Box; cost: number } | null = null;
    for (let tries = 0; tries < 400; tries++) {
      const x0 = a.x0 + rand() * (a.x1 - a.x0 - sw), y0 = a.y0 + rand() * (a.y1 - a.y0 - sh);
      const box = { x0, y0, x1: x0 + sw, y1: y0 + sh };
      const cost = clear.reduce((sum, c) => sum + overlap(box, c, 4), 0) + placed.reduce((sum, b) => sum + overlap(box, b, GAP), 0);
      if (!best || cost < best.cost) best = { box, cost };
      if (cost === 0) break;
    }
    placed.push(best!.box);
    total += best!.cost;
    out[i] = {
      x: Math.round((best!.box.x0 - ORIGIN.x) / k + ORIGIN.x - HOME.px),
      y: Math.round((best!.box.y0 - ORIGIN.y) / k + ORIGIN.y - HOME.py),
      w,
      r: Math.round((rand() * 8 - 4) * 10) / 10,
      z: Math.round(z),
    };
  }
  const seen = placed.filter((b) => b.x1 <= screen.x1 && b.y1 <= screen.y1).length;
  return { spots: out, cost: total + Math.max(0, ON_SCREEN - seen) * 1e6 };
}

/** The seed the page is drawn with before the script runs, and without it. */
export const STILL_SEED = 7;
