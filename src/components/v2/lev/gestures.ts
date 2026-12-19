export type PointerSample = { x: number; y: number; t: number };

export const SAMPLE_WINDOW = 1.6;

const SHAKE_WINDOW = 0.7;
const SHAKE_MIN_SAMPLES = 7;
const SHAKE_MIN_STEP = 4;
const SHAKE_MIN_REVERSALS = 4;
const SHAKE_MIN_SPEED = 1200;
const SHAKE_MIN_SIDEWAYS_RATIO = 2;

const CIRCLE_MIN_SAMPLES = 11;
const CIRCLE_MIN_RADIUS = 40;
const CIRCLE_MAX_RADIUS = 500;

const CLICK_BURST_COUNT = 3;
const CLICK_BURST_WINDOW = 1.3;

export function isShake(samples: PointerSample[], now: number): boolean {
  const recent = samples.filter((s) => now - s.t < SHAKE_WINDOW);
  if (recent.length < SHAKE_MIN_SAMPLES) return false;
  let reversals = 0;
  let lastSign = 0;
  let path = 0;
  let sideways = 0;
  let upDown = 0;
  for (let i = 1; i < recent.length; i++) {
    const dx = recent[i].x - recent[i - 1].x;
    const dy = recent[i].y - recent[i - 1].y;
    path += Math.hypot(dx, dy);
    sideways += Math.abs(dx);
    upDown += Math.abs(dy);
    if (Math.abs(dx) < SHAKE_MIN_STEP) continue;
    const sign = Math.sign(dx);
    if (lastSign && sign !== lastSign) reversals++;
    lastSign = sign;
  }
  const duration = Math.max(0.05, recent[recent.length - 1].t - recent[0].t);
  return (
    reversals >= SHAKE_MIN_REVERSALS &&
    path / duration > SHAKE_MIN_SPEED &&
    sideways >= upDown * SHAKE_MIN_SIDEWAYS_RATIO
  );
}

export function isCircle(
  samples: PointerSample[],
  centre: { x: number; y: number },
  now: number
): boolean {
  const recent = samples.filter((s) => now - s.t < SAMPLE_WINDOW);
  if (recent.length < CIRCLE_MIN_SAMPLES) return false;
  let swept = 0;
  let prev = Math.atan2(recent[0].y - centre.y, recent[0].x - centre.x);
  for (const s of recent) {
    const d = Math.hypot(s.x - centre.x, s.y - centre.y);
    if (d < CIRCLE_MIN_RADIUS || d > CIRCLE_MAX_RADIUS) return false;
    const a = Math.atan2(s.y - centre.y, s.x - centre.x);
    let da = a - prev;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    swept += da;
    prev = a;
  }
  return Math.abs(swept) >= Math.PI * 2;
}

export function isClickBurst(clicks: number[], now: number): boolean {
  return clicks.filter((c) => now - c < CLICK_BURST_WINDOW).length >= CLICK_BURST_COUNT;
}
