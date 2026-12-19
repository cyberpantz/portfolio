export type Vec3 = { x: number; y: number; z: number };

export const MIN_Y = -0.62 * 1.05 - 0.05;
export const MAX_Y = 1.12;
export const HEIGHT = MAX_Y - MIN_Y;

export type BodyMotion = {
  t: number;
  breath: number;
  squash: number;
  stretch: number;
  leanX: number;
  leanZ: number;
  jiggle: number;
  basket: number;
};

export function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Maps a unit-sphere direction to Lev's resting dough shape. */
export function baseShape(dir: Vec3, out: Vec3): Vec3 {
  let { x, y, z } = dir;
  const lump =
    1 +
    0.008 * Math.sin(5 * x + 1) * Math.sin(6 * y) * Math.sin(4 * z + 2) +
    0.004 * Math.sin(9 * x - 2 * z) * Math.cos(7 * y + 1);
  x *= lump;
  y *= lump;
  z *= lump;
  const settle = 1 + 0.2 * smoothstep(0.3, -0.75, y);
  x *= settle;
  z *= settle * 0.86;
  if (y < -0.62) y = -0.62 + (y + 0.62) * 0.12;
  out.x = x;
  out.y = y * 1.05;
  out.z = z;
  return out;
}

export function deform(base: Vec3, m: BodyMotion, out: Vec3): Vec3 {
  const h = Math.min(1, Math.max(0, (base.y - MIN_Y) / HEIGHT));
  const sy = 1 + m.breath - m.squash + m.stretch;
  const sxz = 1 - m.breath * 0.6 + m.squash * 0.55 - m.stretch * 0.5;
  const taper = 1 - m.basket * (0.52 - 0.3 * smoothstep(0.04, 0.42, h));
  const hh = h * h;
  const bx = base.x;
  const bz = base.z;
  out.y = MIN_Y + (base.y - MIN_Y) * sy * (1 - 0.12 * m.basket);
  out.x =
    bx * sxz * taper +
    m.leanX * hh +
    m.jiggle * Math.sin(m.t * 15 + base.y * 4) * hh * 0.07 +
    0.022 * Math.sin(m.t * 2.6 + base.y * 3.2) * h;
  out.z =
    bz * sxz * taper +
    m.leanZ * hh +
    m.jiggle * Math.cos(m.t * 13 + bx * 3) * hh * 0.05 +
    0.016 * Math.sin(m.t * 2.1 + bx * 2.7 + 1) * h;
  return out;
}

/** Offset that makes a rotation about Lev's middle pivot from his base instead. */
export function basePivotOffset(rotZ: number, rotX: number, sy: number): Vec3 {
  const baseY = MIN_Y * sy;
  return {
    x: baseY * Math.sin(rotZ) + 0,
    y: baseY * (1 - Math.cos(rotZ)) + 0,
    z: -baseY * Math.sin(rotX) + 0,
  };
}
