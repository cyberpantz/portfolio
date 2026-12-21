import { MIN_Y } from './body';
import { isCircle, isClickBurst, isShake, type PointerSample, SAMPLE_WINDOW } from './gestures';
import { createHop, GRAVITY, type Hop, startHop, stepHop } from './hop';
import {
  blendExpression,
  EXPRESSIONS,
  type Expression,
  MOOD_SECONDS,
  type Mood,
  type MouthShape,
  mouthFor,
} from './moods';

export type Crumb = { x: number; y: number; vy: number; landed: boolean; eaten: number };

export type LevState = {
  now: number;
  mood: Mood;
  moodUntil: number;
  expr: Expression;
  mouth: MouthShape;
  mouthPop: number;
  mouthPopV: number;
  gaze: { x: number; y: number };
  gazeV: { x: number; y: number };
  cursorTarget: { x: number; y: number };
  cursorDist: number;
  hop: Hop;
  hopWait: number;
  stretch: number;
  squash: number;
  squashV: number;
  jiggle: number;
  jiggleTarget: number;
  breath: number;
  breathPhase: number;
  lean: { x: number; z: number };
  blink: number;
  nextBlinkIn: number;
  inBasket: boolean;
  bedtime: boolean;
  basketAmt: number;
  fullness: number;
  crumbs: Crumb[];
  lastMoveAt: number;
  samples: PointerSample[];
  clicks: number[];
  /** On his own floor at /explorations/lev: no basket, and idle hops stay near where he stands. */
  toy: boolean;
  steerUntil: number;
  bumps: number[];
  charging: boolean;
  charge: number;
};

export type Rng = () => number;

export const BASKET = { x: 1.3, z: -1.1, floor: 0.06 };
export const CRUMB_REST_Y = MIN_Y + 0.045;
export const CRUMB_Z = 0.45;
export const CRUMB_EAT_SECONDS = 0.18;
export const FULLNESS_SCALE = 0.035;
export const TOY_FLOOR = { x: [-4, 4], z: [-3, 1.6] } as const;
export const STEP = 0.9;

const MAX_DT = 0.05;
const SLEEP_AFTER = 9;
const CURIOUS_DISTANCE = 230;
const CURIOUS_RECENT = 4;
const MAX_CRUMBS = 5;
const MAX_FULLNESS = 5;
const FULLNESS_DECAY_SECONDS = 25;
const EAT_REACH = 1.05;
const CHASE_DELAY = 0.35;
const BLINK_SECONDS = 0.14;
const OUT_OF_BED = { x: -0.3, z: 0 };
const STEER_HOLD = 5;
const TAP_REACH = 1.8;
const BUMP_WINDOW = 4;
const BUMPS_TO_ANNOY = 3;
const CHARGE_SECONDS = 0.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function spring(x: number, v: number, target: number, k: number, damp: number, dt: number) {
  const nv = (v + (target - x) * k * dt) * Math.exp(-damp * dt);
  return [x + nv * dt, nv] as const;
}

export function createLevState(now: number, opts: { toy?: boolean } = {}): LevState {
  return {
    now,
    mood: 'content',
    moodUntil: MOOD_SECONDS.content,
    expr: { ...EXPRESSIONS.content },
    mouth: 'smile',
    mouthPop: 1,
    mouthPopV: 0,
    gaze: { x: 0, y: 0 },
    gazeV: { x: 0, y: 0 },
    cursorTarget: { x: 0, y: 0 },
    cursorDist: Number.POSITIVE_INFINITY,
    hop: createHop(),
    hopWait: 2.5,
    stretch: 0,
    squash: 0,
    squashV: 0,
    jiggle: 0,
    jiggleTarget: 0,
    breath: 0,
    breathPhase: 0,
    lean: { x: 0, z: 0 },
    blink: 0,
    nextBlinkIn: 2.5,
    inBasket: false,
    bedtime: false,
    basketAmt: 0,
    fullness: 0,
    crumbs: [],
    lastMoveAt: now,
    samples: [],
    clicks: [],
    toy: !!opts.toy,
    steerUntil: -1,
    bumps: [],
    charging: false,
    charge: 0,
  };
}

function setMood(s: LevState, mood: Mood) {
  s.mood = mood;
  s.moodUntil = s.now + MOOD_SECONDS[mood];
}

function hopTo(s: LevState, power: number, to: { x: number; z: number }) {
  s.bedtime = to === BASKET;
  startHop(s.hop, power, to);
}

function wake(s: LevState) {
  setMood(s, 'surprised');
  if (s.hop.phase !== 'air') hopTo(s, 1.5, OUT_OF_BED);
  s.jiggleTarget = 1;
}

function roamTarget(s: LevState, rng: Rng) {
  if (s.toy) {
    return {
      x: clamp(s.hop.x + (rng() - 0.5) * 0.6, TOY_FLOOR.x[0], TOY_FLOOR.x[1]),
      z: clamp(s.hop.z + (rng() - 0.5) * 0.3, TOY_FLOOR.z[0], TOY_FLOOR.z[1]),
    };
  }
  const toward = clamp(s.cursorTarget.x * 0.5 * Math.sign(s.expr.look || 1), -0.4, 0.3);
  return { x: clamp(toward + (rng() - 0.5) * 0.5, -0.7, 0.25), z: 0 };
}

function nearestCrumb(s: LevState): Crumb | null {
  let best: Crumb | null = null;
  for (const c of s.crumbs) {
    if (c.eaten > 0) continue;
    if (!best || Math.abs(c.x - s.hop.x) < Math.abs(best.x - s.hop.x)) best = c;
  }
  return best;
}

function updateMood(s: LevState) {
  if (s.now > s.moodUntil) setMood(s, 'content');
  const calm = s.mood === 'content' || s.mood === 'curious';
  if (calm && s.crumbs.length === 0 && s.now - s.lastMoveAt > SLEEP_AFTER) {
    setMood(s, 'sleepy');
    return;
  }
  if (calm && s.cursorDist < CURIOUS_DISTANCE && s.now - s.lastMoveAt < CURIOUS_RECENT) {
    if (s.mood === 'curious') s.moodUntil = s.now + MOOD_SECONDS.curious;
    else setMood(s, 'curious');
  }
}

function updateHop(s: LevState, dt: number, chase: Crumb | null, rng: Rng) {
  const hop = s.hop;
  if (s.toy && s.mood === 'sleepy' && hop.phase === 'rest') {
    hop.time = 0;
  } else if (s.mood === 'sleepy' && !s.inBasket && !s.bedtime && hop.phase === 'rest') {
    hopTo(s, 1.15, BASKET);
  } else if (hop.phase === 'rest' && chase && s.mood !== 'sleepy') {
    hop.time += dt;
    if (hop.time > CHASE_DELAY) {
      const x = clamp(chase.x, -0.7, 0.75);
      hopTo(s, Math.abs(x - hop.x) > 0.6 ? 1.1 : 0.8, { x, z: 0 });
    }
  } else if (hop.phase === 'rest' && (s.charging || s.now < s.steerUntil)) {
    hop.time = 0;
  } else if (hop.phase === 'rest') {
    hop.time += dt * s.expr.hopRate;
    if (hop.time > s.hopWait) hopTo(s, (0.8 + rng() * 0.5) * s.expr.hopPower, roamTarget(s, rng));
  }

  const { event, stretch } = stepHop(hop, dt);
  s.stretch = stretch;
  if (event?.kind === 'takeoff' && !s.bedtime) s.inBasket = false;
  if (event?.kind !== 'land') return;
  s.squashV += event.impact * 0.75;
  s.jiggleTarget = Math.max(s.jiggleTarget, Math.min(1, event.impact * 0.15));
  if (s.bedtime) {
    Object.assign(hop, {
      phase: 'rest',
      time: 0,
      x: BASKET.x,
      z: BASKET.z,
      y: 0,
      vx: 0,
      vy: 0,
      vz: 0,
    });
    s.inBasket = true;
    s.bedtime = false;
    if (s.mood !== 'sleepy') s.hopWait = 0.3;
    return;
  }
  if (event.settled) s.hopWait = s.mood === 'annoyed' ? 0.5 : 1.6 + rng() * 3;
}

function updateCrumbs(s: LevState, dt: number) {
  const airborne = s.hop.phase === 'air';
  for (const c of s.crumbs) {
    if (c.eaten > 0) {
      c.eaten += dt;
      continue;
    }
    if (!c.landed) {
      c.vy -= GRAVITY * dt;
      c.y += c.vy * dt;
      if (c.y <= CRUMB_REST_Y) {
        c.y = CRUMB_REST_Y;
        if (c.vy < -1.2) c.vy = -c.vy * 0.3;
        else c.landed = true;
      }
    }
    const nearFloor = c.y < CRUMB_REST_Y + 0.25;
    if (!airborne && !s.inBasket && nearFloor && Math.abs(c.x - s.hop.x) < EAT_REACH) {
      c.eaten = 1e-3;
      s.fullness = Math.min(MAX_FULLNESS, s.fullness + 1);
      s.squashV += 1.6;
      s.jiggleTarget = Math.max(s.jiggleTarget, 0.6);
      setMood(s, 'happy');
    }
  }
  s.crumbs = s.crumbs.filter((c) => c.eaten < CRUMB_EAT_SECONDS);
  s.fullness = Math.max(0, s.fullness - dt / FULLNESS_DECAY_SECONDS);
}

export function stepLev(s: LevState, rawDt: number, rng: Rng): void {
  const dt = Math.min(MAX_DT, rawDt);
  s.now += dt;

  updateMood(s);
  blendExpression(s.expr, EXPRESSIONS[s.mood], dt);

  const mouth = mouthFor(s.mood);
  if (mouth !== s.mouth) {
    s.mouth = mouth;
    s.mouthPop = 0.35;
    s.mouthPopV = 0;
  }
  [s.mouthPop, s.mouthPopV] = spring(s.mouthPop, s.mouthPopV, 1, 260, 14, dt);

  const chase = nearestCrumb(s);
  const lookX = chase ? clamp((chase.x - s.hop.x) / 1.4, -1, 1) : s.cursorTarget.x * s.expr.look;
  const lookY = chase ? -0.7 : s.cursorTarget.y * Math.abs(s.expr.look);
  [s.gaze.x, s.gazeV.x] = spring(s.gaze.x, s.gazeV.x, lookX, 60, 9, dt);
  [s.gaze.y, s.gazeV.y] = spring(s.gaze.y, s.gazeV.y, lookY, 60, 9, dt);
  if (s.charging) s.charge = Math.min(1, s.charge + dt / CHARGE_SECONDS);
  [s.squash, s.squashV] = spring(s.squash, s.squashV, s.expr.sleep * 0.06 + s.charge * 0.16, 180, 7, dt);

  s.jiggleTarget *= Math.exp(-2.5 * dt);
  s.jiggle += (s.jiggleTarget - s.jiggle) * Math.min(1, dt * 6);

  updateHop(s, dt, chase, rng);
  updateCrumbs(s, dt);
  // A landing's rebound must not carry him off his floor.
  if (s.toy && !s.inBasket && !s.bedtime) {
    s.hop.x = clamp(s.hop.x, TOY_FLOOR.x[0], TOY_FLOOR.x[1]);
    s.hop.z = clamp(s.hop.z, TOY_FLOOR.z[0], TOY_FLOOR.z[1]);
  }

  s.breathPhase += dt * (1.1 - 0.55 * s.expr.sleep);
  s.breath = 0.022 * (1 + 1.6 * s.expr.sleep) * Math.sin(s.breathPhase);
  s.lean.x = s.gaze.x * 0.16 * s.expr.lean + 0.04 * Math.sin(s.now * 0.45);
  s.lean.z = -s.gaze.y * 0.05 * s.expr.lean + 0.03 * Math.sin(s.now * 0.37 + 1);
  s.basketAmt += ((s.inBasket ? 1 : 0) - s.basketAmt) * Math.min(1, dt * 7);

  s.nextBlinkIn -= dt;
  if (s.nextBlinkIn <= 0) {
    s.blink = BLINK_SECONDS;
    s.nextBlinkIn = 2.5 + rng() * 3.5;
  }
  s.blink = Math.max(0, s.blink - dt);
}

export function pointerMoved(
  s: LevState,
  p: { x: number; y: number },
  levCentre: { x: number; y: number },
  viewport: { w: number; h: number }
): void {
  const last = s.samples[s.samples.length - 1];
  if (last) {
    const speed = Math.hypot(p.x - last.x, p.y - last.y) / Math.max(1e-3, s.now - last.t);
    s.jiggleTarget = Math.max(s.jiggleTarget, clamp((speed - 1500) / 3000, 0, 1));
  }
  s.samples = s.samples.filter((x) => s.now - x.t < SAMPLE_WINDOW);
  s.samples.push({ x: p.x, y: p.y, t: s.now });
  s.cursorTarget.x = clamp((p.x - levCentre.x) / (viewport.w * 0.45), -1, 1);
  s.cursorTarget.y = clamp(-(p.y - levCentre.y) / (viewport.h * 0.45), -1, 1);
  s.cursorDist = Math.hypot(p.x - levCentre.x, p.y - levCentre.y);
  s.lastMoveAt = s.now;

  if (s.mood === 'sleepy') {
    wake(s);
    return;
  }
  if (s.mood === 'annoyed') return;
  if (isShake(s.samples, s.now)) {
    s.samples = [];
    setMood(s, 'annoyed');
  } else if (s.mood !== 'dizzy' && isCircle(s.samples, levCentre, s.now)) {
    s.samples = [];
    setMood(s, 'dizzy');
  }
}

export function pointerLeft(s: LevState): void {
  s.cursorTarget.x = 0;
  s.cursorTarget.y = 0;
  s.cursorDist = Number.POSITIVE_INFINITY;
}

export function clickedLev(s: LevState, rng: Rng): void {
  s.clicks = [...s.clicks.filter((c) => s.now - c < SAMPLE_WINDOW), s.now];
  s.lastMoveAt = s.now;
  s.squashV += 2.4;
  s.jiggleTarget = Math.max(s.jiggleTarget, 0.7);
  if (s.mood === 'sleepy') {
    wake(s);
    return;
  }
  const resting = s.hop.phase === 'rest';
  if (isClickBurst(s.clicks, s.now) || s.mood === 'annoyed') {
    setMood(s, 'annoyed');
    if (resting) hopTo(s, 0.5, roamTarget(s, rng));
    return;
  }
  setMood(s, 'happy');
  if (resting) hopTo(s, 1.6, roamTarget(s, rng));
}

export function droppedCrumb(s: LevState, x: number, y: number): void {
  if (s.crumbs.length >= MAX_CRUMBS) return;
  s.crumbs.push({
    x: clamp(x, -1.65, 1.75),
    y: clamp(y, CRUMB_REST_Y + 0.2, 2),
    vy: 0,
    landed: false,
    eaten: 0,
  });
  s.lastMoveAt = s.now;
  if (s.mood === 'sleepy') wake(s);
  else if (s.mood !== 'dizzy') setMood(s, 'curious');
}

// Steering. A press while he is in the air is dropped: held keys repeat, so
// holding an arrow chains hops without queueing any.
function hopBy(s: LevState, d: { x: number; z: number }): void {
  s.lastMoveAt = s.now;
  s.steerUntil = s.now + STEER_HOLD;
  s.cursorDist = Number.POSITIVE_INFINITY;
  if (Math.hypot(d.x, d.z) > 1e-6) {
    s.cursorTarget.x = clamp(d.x / STEP, -1, 1);
    s.cursorTarget.y = clamp(-d.z / STEP, -1, 1) * 0.5;
  }
  if (s.mood === 'sleepy') {
    wake(s);
    return;
  }
  if (s.hop.phase !== 'rest' || s.charging) return;
  const want = { x: s.hop.x + d.x, z: s.hop.z + d.z };
  const to = {
    x: clamp(want.x, TOY_FLOOR.x[0], TOY_FLOOR.x[1]),
    z: clamp(want.z, TOY_FLOOR.z[0], TOY_FLOOR.z[1]),
  };
  if (Math.hypot(to.x - want.x, to.z - want.z) > 1e-3) {
    s.squashV += 2;
    s.jiggleTarget = Math.max(s.jiggleTarget, 0.6);
    s.bumps = [...s.bumps.filter((t) => s.now - t < BUMP_WINDOW), s.now];
    if (s.bumps.length >= BUMPS_TO_ANNOY) {
      s.bumps = [];
      setMood(s, 'annoyed');
    }
    hopTo(s, 0.6, to);
    return;
  }
  hopTo(s, 0.85, to);
}

export function steered(s: LevState, dir: { x: number; z: number }): void {
  hopBy(s, { x: dir.x * STEP, z: dir.z * STEP });
}

export function steerTo(s: LevState, p: { x: number; z: number }): void {
  const dx = p.x - s.hop.x, dz = p.z - s.hop.z, len = Math.hypot(dx, dz);
  const k = len > TAP_REACH ? TAP_REACH / len : 1;
  hopBy(s, { x: dx * k, z: dz * k });
}

export function chargeJump(s: LevState): void {
  s.lastMoveAt = s.now;
  if (s.mood === 'sleepy') {
    wake(s);
    return;
  }
  if (s.hop.phase !== 'rest' || s.inBasket) return;
  s.charging = true;
  s.charge = 0;
}

export function releaseJump(s: LevState): void {
  if (!s.charging) return;
  const power = 0.8 + s.charge * 2.4;
  s.charging = false;
  s.charge = 0;
  s.lastMoveAt = s.now;
  s.steerUntil = s.now + STEER_HOLD;
  setMood(s, power > 2.4 ? 'surprised' : 'happy');
  hopTo(s, power, { x: s.hop.x, z: s.hop.z });
}
