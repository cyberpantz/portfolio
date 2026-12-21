/**
 * The bench's camera, in the bench's own 1280x800 frame. The page scales
 * that frame to the screen; everything here is in frame pixels.
 *
 * P and ORIGIN must match the CSS: .bench-surf's perspective and its
 * perspective-origin (50% 45% of 800).
 */
import type { BenchSpot } from '../../../data/explorations';

export const FRAME = { w: 1280, h: 800 };
export const P = 1100;
export const ORIGIN = { x: 640, y: 360 };
/** The print's mat around its picture; the picture is 4:3. */
export const MAT = 8;

export interface Cam {
  px: number;
  py: number;
  cz: number;
}

export const HOME: Cam = { px: -330, py: -120, cz: 0 };

const LIMIT = { px: [-1500, 800], py: [-1300, 600], cz: [-1400, 650] } as const;
const within = (v: number, [lo, hi]: readonly [number, number]) => Math.max(lo, Math.min(hi, v));

export function clamp(c: Cam): Cam {
  return { px: within(c.px, LIMIT.px), py: within(c.py, LIMIT.py), cz: within(c.cz, LIMIT.cz) };
}

/** Where a world point at depth z lands in the frame. */
export function project(x: number, y: number, z: number, c: Cam): [number, number] {
  const k = P / (P - (z + c.cz));
  return [ORIGIN.x + (x + c.px - ORIGIN.x) * k, ORIGIN.y + (y + c.py - ORIGIN.y) * k];
}

export function picture(s: BenchSpot) {
  const w = s.w - MAT * 2;
  return { x: s.x + MAT, y: s.y + MAT, w, h: w * 0.75 };
}

/**
 * The camera that makes a print's picture cover the view, centred on the
 * frame's middle. `view` is the visible stage in frame px, which is wider or
 * taller than the frame when the screen is not 16:10.
 */
export function shot(s: BenchSpot, view: { w: number; h: number } = FRAME): Cam {
  const pic = picture(s);
  const k = Math.max(view.w / pic.w, view.h / pic.h);
  const mid = { x: FRAME.w / 2, y: FRAME.h / 2 };
  return {
    px: ORIGIN.x + (mid.x - ORIGIN.x) / k - (pic.x + pic.w / 2),
    py: ORIGIN.y + (mid.y - ORIGIN.y) / k - (pic.y + pic.h / 2),
    cz: P * (1 - 1 / k) - s.z,
  };
}

/**
 * Moves the camera to depth `cz`, keeping the point under `at` still.
 * Moving dc toward the origin shifts a point at q by (q - origin) * dc / P,
 * whatever its depth, so this needs no hit test.
 */
export function zoomAbout(c: Cam, cz: number, at: { x: number; y: number } | null, { clamp: limit = true } = {}): Cam {
  const dc = cz - c.cz;
  const next = at
    ? { px: c.px - ((at.x - ORIGIN.x) * dc) / P, py: c.py - ((at.y - ORIGIN.y) * dc) / P, cz }
    : { ...c, cz };
  return limit ? clamp(next) : next;
}

/** How a print reads at depth d from the camera: far is soft and dim, about-to-be-passed fades. */
export function look(d: number) {
  return {
    blur: Math.max(0, Math.min(3, (-d - 250) / 220)),
    fade: d > 600 ? Math.max(0, (900 - d) / 300) : 1,
    dim: Math.max(0.55, Math.min(1, 1 + (d + 200) / 1400)),
  };
}

/** Quick to leave, hard to brake. */
export const ease = (k: number) => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2);

export const lerp = (a: Cam, b: Cam, e: number): Cam => ({
  px: a.px + (b.px - a.px) * e,
  py: a.py + (b.py - a.py) * e,
  cz: a.cz + (b.cz - a.cz) * e,
});
