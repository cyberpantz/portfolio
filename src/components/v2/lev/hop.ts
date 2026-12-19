export const GRAVITY = 16;

const HOP_HEIGHT = 0.32;
const REBOUND_IMPACT = 2.2;
const REBOUND_KEEP = 0.22;
const REBOUND_DRIFT = 0.4;

export type Hop = {
  phase: 'rest' | 'crouch' | 'air';
  time: number;
  power: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  toX: number;
  toZ: number;
};

export type HopEvent = { kind: 'takeoff' } | { kind: 'land'; impact: number; settled: boolean };

export function createHop(): Hop {
  return {
    phase: 'rest',
    time: 0,
    power: 1,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    toX: 0,
    toZ: 0,
  };
}

export function startHop(hop: Hop, power: number, to: { x: number; z: number }): void {
  hop.phase = 'crouch';
  hop.time = 0;
  hop.power = power;
  hop.toX = to.x;
  hop.toZ = to.z;
}

export function stepHop(hop: Hop, dt: number): { event: HopEvent | null; stretch: number } {
  if (hop.phase === 'crouch') {
    hop.time += dt;
    const crouchTime = 0.16 + 0.06 * hop.power;
    const stretch = -0.1 * hop.power * Math.sin((Math.min(1, hop.time / crouchTime) * Math.PI) / 2);
    if (hop.time <= crouchTime) return { event: null, stretch };
    hop.phase = 'air';
    hop.vy = Math.sqrt(2 * GRAVITY * HOP_HEIGHT * hop.power);
    const airTime = (2 * hop.vy) / GRAVITY;
    hop.vx = (hop.toX - hop.x) / airTime;
    hop.vz = (hop.toZ - hop.z) / airTime;
    return { event: { kind: 'takeoff' }, stretch };
  }
  if (hop.phase === 'air') {
    hop.vy -= GRAVITY * dt;
    hop.y += hop.vy * dt;
    hop.x += hop.vx * dt;
    hop.z += hop.vz * dt;
    const stretch = Math.max(-0.04, Math.min(0.12, hop.vy * 0.022));
    if (hop.y > 0) return { event: null, stretch };
    const impact = -hop.vy;
    hop.y = 0;
    if (impact > REBOUND_IMPACT) {
      hop.vy = impact * REBOUND_KEEP;
      hop.vx *= REBOUND_DRIFT;
      hop.vz *= REBOUND_DRIFT;
      return { event: { kind: 'land', impact, settled: false }, stretch };
    }
    hop.phase = 'rest';
    hop.time = 0;
    hop.vx = 0;
    hop.vy = 0;
    hop.vz = 0;
    return { event: { kind: 'land', impact, settled: true }, stretch: 0 };
  }
  return { event: null, stretch: 0 };
}
