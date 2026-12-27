/**
 * The bench's camera, in the bench's own 1280x800 frame. The page scales
 * that frame to the screen; everything here is in frame pixels. It rests at
 * HOME and moves only to fly into a print and out again.
 *
 * P and ORIGIN must match the CSS: .bench-surf's perspective and its
 * perspective-origin (50% 45% of 800).
 */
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

export const HOME: Cam = { px: 0, py: 0, cz: 0 };

/** A print square to the camera: its top left corner, width and depth. */
export interface Spot {
  x: number;
  y: number;
  w: number;
  z: number;
}

/** Where a world point at depth z lands in the frame. */
export function project(x: number, y: number, z: number, c: Cam): [number, number] {
  const k = P / (P - (z + c.cz));
  return [ORIGIN.x + (x + c.px - ORIGIN.x) * k, ORIGIN.y + (y + c.py - ORIGIN.y) * k];
}

export function picture(s: Spot) {
  const w = s.w - MAT * 2;
  return { x: s.x + MAT, y: s.y + MAT, w, h: w * 0.75 };
}

/**
 * The camera that makes a print's picture cover the view, centred on the
 * frame's middle. `view` is the visible stage in frame px, which is wider or
 * taller than the frame when the screen is not 16:10.
 */
export function shot(s: Spot, view: { w: number; h: number } = FRAME): Cam {
  const pic = picture(s);
  const k = Math.max(view.w / pic.w, view.h / pic.h);
  const mid = { x: FRAME.w / 2, y: FRAME.h / 2 };
  return {
    px: ORIGIN.x + (mid.x - ORIGIN.x) / k - (pic.x + pic.w / 2),
    py: ORIGIN.y + (mid.y - ORIGIN.y) / k - (pic.y + pic.h / 2),
    cz: P * (1 - 1 / k) - s.z,
  };
}

/** Quick to leave, hard to brake. */
export const ease = (k: number) => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2);

export const lerp = (a: Cam, b: Cam, e: number): Cam => ({
  px: a.px + (b.px - a.px) * e,
  py: a.py + (b.py - a.py) * e,
  cz: a.cz + (b.cz - a.cz) * e,
});
