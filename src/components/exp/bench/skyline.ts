/**
 * San Francisco from the bay, laid along a line from -1 (south) to 1 (north).
 * Heights are shares of Salesforce Tower's; widths are in the same unit, and
 * `unit` says how much of the line one height covers.
 */
type Profile = readonly (readonly [out: number, height: number])[];
export type Face = 'floors' | 'bays' | 'grid' | 'braces' | 'none';

export interface Building {
  at: number;
  half: number;
  /** Half the outline, from the middle out: share of the half width, and height there. */
  shape: Profile;
  face: Face;
}

const flat = (h: number): Profile => [[0, h], [1, h]];
/** Setbacks: each step is how far out it reaches and how high it stands. */
const steps = (...s: [number, number][]): Profile => s.flatMap(([out, h], i) => [[i ? s[i - 1][0] : 0, h] as const, [out, h] as const]);
const spire = (tip: number, rest: Profile): Profile => [[0, tip], [0.05, rest[0][1]], ...rest.filter(([out]) => out > 0.05)];

export const SALESFORCE: Building = {
  at: -0.262, half: 0.108, face: 'floors',
  shape: [[0, 1], [0.34, 1], [0.46, 0.985], [0.6, 0.945], [0.72, 0.88], [0.83, 0.78], [0.92, 0.62], [0.97, 0.42], [1, 0]],
};
/** The wings stand either side of the upper floors, under the spire. */
export const TRANSAMERICA: Building = {
  at: 0.352, half: 0.158, face: 'floors',
  shape: [[0, 0.86], [0.03, 0.82], [0.15, 0.665], [0.17, 0.645], [0.31, 0.635], [0.31, 0.5], [0.36, 0.44], [1, 0]],
};
export const COIT: Building = {
  at: 0.592, half: 0.034, face: 'none',
  shape: [[0, 0.395], [0.78, 0.395], [0.78, 0.375], [1, 0.375], [1, 0.33], [0.8, 0.33], [0.86, 0.1]],
};

export const CITY: readonly Building[] = [
  { at: -0.7, half: 0.1, face: 'none', shape: steps([0.35, 0.2], [0.7, 0.16], [1, 0.11]) },
  { at: -0.632, half: 0.08, face: 'bays', shape: spire(0.38, steps([0.3, 0.31], [0.62, 0.27], [1, 0.21])) },
  { at: -0.56, half: 0.09, face: 'grid', shape: steps([0.78, 0.43], [1, 0.41]) },
  { at: -0.49, half: 0.075, face: 'bays', shape: [[0, 0.35], [0.35, 0.345], [0.7, 0.325], [0.9, 0.295], [1, 0.27]] },
  { at: -0.42, half: 0.09, face: 'bays', shape: steps([0.72, 0.6], [1, 0.575]) },
  { at: -0.345, half: 0.055, face: 'braces', shape: spire(0.81, [[0, 0.72], [0.5, 0.7], [0.88, 0.66], [1, 0]]) },
  SALESFORCE,
  { at: -0.18, half: 0.078, face: 'grid', shape: steps([0.42, 0.5], [0.75, 0.46], [1, 0.35]) },
  { at: -0.102, half: 0.092, face: 'bays', shape: spire(0.67, steps([0.26, 0.58], [0.52, 0.53], [0.8, 0.46], [1, 0.34])) },
  // 345 California, with its two spires.
  { at: -0.012, half: 0.092, face: 'grid', shape: [[0, 0.63], [0.2, 0.63], [0.25, 0.75], [0.3, 0.63], [0.62, 0.63], [0.62, 0.6], [1, 0.6]] },
  // 555 California: broad, flat and folded into bays.
  { at: 0.092, half: 0.128, face: 'bays', shape: steps([0.8, 0.735], [1, 0.71]) },
  { at: 0.178, half: 0.07, face: 'none', shape: spire(0.52, [[0, 0.47], [0.2, 0.455], [0.42, 0.42], [0.5, 0.38], [0.72, 0.38], [0.72, 0.31], [1, 0.31]]) },
  { at: 0.245, half: 0.08, face: 'grid', shape: steps([0.68, 0.54], [1, 0.515]) },
  TRANSAMERICA,
  { at: 0.45, half: 0.08, face: 'grid', shape: steps([0.6, 0.31], [1, 0.285]) },
  { at: 0.512, half: 0.07, face: 'none', shape: steps([0.45, 0.2], [1, 0.16]) },
  COIT,
];

/** Height of a building at `out`, its share of the half width from the middle. */
function heightOf(shape: Profile, out: number): number {
  for (let i = 1; i < shape.length; i++) {
    const [a, p] = shape[i - 1], [b, q] = shape[i];
    if (out <= b) return b === a ? q : p + ((q - p) * (out - a)) / (b - a);
  }
  return 0;
}

/** How far out a building still stands at height `y`, as a share of its half width. */
export function reachAt({ shape }: Building, y: number): number {
  let far = 0;
  for (let i = 1; i < shape.length; i++) {
    const [a, p] = shape[i - 1], [b, q] = shape[i];
    if (q >= y) far = Math.max(far, b);
    else if (p > y) far = Math.max(far, a + ((b - a) * (p - y)) / (p - q));
  }
  return far;
}

export const roofAt = (b: Building, out: number) => heightOf(b.shape, Math.abs(out));

const bump = (q: number, at: number, wide: number, high: number) => high * Math.exp(-(((q - at) / wide) ** 2));
const shore = (q: number, k: number) => Math.min(1, (1 - Math.abs(q)) * k);
const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Downtown, the low streets between, and Telegraph Hill under Coit Tower. */
export function skyline(q: number, unit: number): number {
  const streets = Math.abs(q) < 0.76 ? 0.05 + 0.09 * noise(Math.floor(q * 40)) * Math.max(0, 1 - (q / 0.6) ** 2) : 0.03;
  let h = Math.max(streets, bump(q, 0.592, 0.055, 0.15), bump(q, 1, 0.07, 0.15)) * shore(q, 30);
  for (const b of CITY) h = Math.max(h, roofAt(b, (q - b.at) / (b.half * unit)));
  return h;
}

/** Every place the skyline turns a corner, so a line through them keeps its edges upright. */
export function corners(unit: number): number[] {
  const xs = Array.from({ length: 241 }, (_, i) => i / 120 - 1);
  for (const b of CITY) for (const [out] of b.shape) for (const s of [-1, 1]) for (const e of [-1e-4, 1e-4]) xs.push(b.at + s * (out + e) * b.half * unit);
  return xs.filter((x) => Math.abs(x) <= 1).sort((a, b) => a - b);
}

/** The blocks behind downtown, as uneven steps. */
export const blocks = (q: number) =>
  Math.abs(q) > 0.72 ? 0 : 0.08 + (0.16 + 0.4 * noise(Math.floor(q * 27) + 9)) * Math.exp(-((q / 0.46) ** 2));

/** Twin Peaks to the south, and the Marin hills past the Golden Gate. */
export const hills = (q: number) =>
  (bump(q, -0.79, 0.075, 0.25) + bump(q, -0.64, 0.075, 0.26) + bump(q, -0.2, 0.4, 0.16) + bump(q, 0.97, 0.13, 0.2)) * shore(q, 8);
