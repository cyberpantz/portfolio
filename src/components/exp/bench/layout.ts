/**
 * Where the prints hang: one uniform grid on a sheet that stands upright in
 * the middle of the stage and curves away above and below it. Scrolling
 * draws the sheet up through that curve. All in frame pixels.
 */
import { FRAME, MAT } from './camera';

export interface Grid {
  cols: number;
  rows: number;
  n: number;
  /** Every print's width and height, and from one row to the next. */
  w: number;
  h: number;
  pitch: number;
  gap: number;
  /** Middle of the first row before any scrolling. */
  first: number;
  /** How far the sheet travels, first row to last. */
  travel: number;
  /** Half the visible stage's height. */
  half: number;
  /** How much larger the captions are set, so they stay readable on a small screen. */
  type: number;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Turns about the print's own middle, degrees. */
  rx: number;
  ry: number;
  /** 1 upright in the middle, less as it curves away. */
  lit: number;
}

/** The caption strip under the picture at normal size. */
export const CAPTION = 42;
const MID = FRAME.h / 2;

/**
 * `view` is the visible stage in frame px, `k` the scale from those to the
 * screen's, and `top` where the title over it ends.
 */
export function gridFor(n: number, view: { w: number; h: number }, k: number, top: number): Grid {
  const cols = view.w * k < 700 ? 2 : 3;
  const gap = cols === 2 ? 26 : 40, margin = cols === 2 ? 36 : 44;
  const type = Math.max(1, 0.74 / k);
  const w = Math.min(352, (view.w - margin * 2 - gap * (cols - 1)) / cols);
  const h = MAT + (w - MAT * 2) * 0.75 + CAPTION * type;
  const rows = Math.ceil(n / cols), pitch = h + gap * 0.9, first = top + h / 2;
  const last = first + (rows - 1) * pitch;
  // Nothing to scroll for when the last row is already wholly in view.
  const travel = last + h / 2 + gap <= MID + view.h / 2 ? 0 : Math.max(0, last - MID - view.h * 0.07);
  return { cols, rows, n, w, h, pitch, gap, first, travel, half: view.h / 2, type };
}

/** A last row that is not full is centred. */
export const colOf = (g: Grid, i: number) => (i % g.cols) + (rowOf(g, i) === g.rows - 1 ? (g.cols - 1 - ((g.n - 1) % g.cols)) / 2 : 0);
export const rowOf = (g: Grid, i: number) => Math.floor(i / g.cols);
/** A print's column from the middle, -1 to 1. */
export const across = (g: Grid, i: number) => (colOf(g, i) - (g.cols - 1) / 2) / ((g.cols - 1) / 2);

/** Print `i` with the sheet drawn up by `scrolled`. */
export function poseAt(g: Grid, i: number, scrolled: number): Pose {
  const c = across(g, i), y = g.first + rowOf(g, i) * g.pitch - scrolled;
  const under = Math.min(1.5, Math.max(0, (y - MID - g.half * 0.24) / g.half));
  const over = Math.min(1.5, Math.max(0, (MID - g.half * 0.3 - y) / g.half));
  return {
    x: FRAME.w / 2 + (colOf(g, i) - (g.cols - 1) / 2) * (g.w + g.gap) - g.w / 2,
    y: y - g.h / 2,
    z: Math.abs(c) * 34 - 260 * under ** 1.5 - 320 * over ** 1.5,
    rx: 44 * over - 40 * under,
    // The outer columns turn in toward whoever is looking.
    ry: -c * (g.cols === 2 ? 5 : 9),
    lit: 1 - 0.5 * Math.min(1, under) - 0.55 * Math.min(1, over),
  };
}

/** How far to scroll to bring print `i`'s row to the middle. */
export const scrollTo = (g: Grid, i: number) => Math.max(0, Math.min(g.travel, g.first + rowOf(g, i) * g.pitch - MID));
