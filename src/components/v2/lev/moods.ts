export type Mood = 'content' | 'curious' | 'happy' | 'annoyed' | 'dizzy' | 'sleepy' | 'surprised';

export type MouthShape = 'smile' | 'grin' | 'flat' | 'oh';

export type Expression = {
  eyeOpen: number;
  eyeSize: number;
  browY: number;
  browTilt: number;
  browArch: number;
  tilt: number;
  smile: number;
  grin: number;
  flat: number;
  oh: number;
  spiral: number;
  cheek: number;
  puff: number;
  look: number;
  lean: number;
  hopRate: number;
  hopPower: number;
  wobble: number;
  sleep: number;
};

const CONTENT: Expression = {
  eyeOpen: 1,
  eyeSize: 1,
  browY: 0,
  browTilt: 0,
  browArch: 0,
  tilt: 0,
  smile: 1,
  grin: 0,
  flat: 0,
  oh: 0,
  spiral: 0,
  cheek: 0.35,
  puff: 0,
  look: 1,
  lean: 1,
  hopRate: 1,
  hopPower: 1,
  wobble: 0,
  sleep: 0,
};

export const EXPRESSIONS: Record<Mood, Expression> = {
  content: CONTENT,
  curious: {
    ...CONTENT,
    eyeOpen: 1.1,
    eyeSize: 1.2,
    browY: 0.01,
    browArch: 0.05,
    tilt: 0.09,
    look: 1.4,
    lean: 2,
    hopRate: 0.25,
    hopPower: 0.7,
  },
  happy: {
    ...CONTENT,
    eyeOpen: 0.3,
    eyeSize: 1.05,
    browY: 0.02,
    smile: 0,
    grin: 1,
    cheek: 0.6,
    hopRate: 2.5,
    hopPower: 1.3,
  },
  annoyed: {
    ...CONTENT,
    eyeOpen: 0.62,
    eyeSize: 0.95,
    browY: -0.06,
    browTilt: 0.6,
    smile: 0,
    flat: 1,
    cheek: 0.65,
    puff: 0.07,
    look: -0.7,
    lean: -0.5,
    hopRate: 2.2,
    hopPower: 0.4,
  },
  dizzy: {
    ...CONTENT,
    eyeSize: 0,
    spiral: 1,
    browY: 0.03,
    browTilt: -0.25,
    smile: 0.2,
    oh: 0.6,
    look: 0,
    lean: 0,
    hopRate: 0,
    wobble: 1,
  },
  sleepy: {
    ...CONTENT,
    eyeOpen: 0.06,
    browY: -0.01,
    smile: 0.6,
    cheek: 0.3,
    look: 0,
    lean: 0,
    hopRate: 0,
    sleep: 1,
  },
  surprised: {
    ...CONTENT,
    eyeOpen: 1.2,
    eyeSize: 1.35,
    browY: 0.06,
    smile: 0,
    oh: 1,
    hopRate: 0,
  },
};

export const MOOD_SECONDS: Record<Mood, number> = {
  content: Number.POSITIVE_INFINITY,
  curious: 1.2,
  happy: 2,
  annoyed: 3.2,
  dizzy: 3.6,
  sleepy: Number.POSITIVE_INFINITY,
  surprised: 1.1,
};

const MOUTHS: MouthShape[] = ['smile', 'grin', 'flat', 'oh'];

export function mouthFor(mood: Mood): MouthShape {
  const e = EXPRESSIONS[mood];
  return MOUTHS.reduce((best, m) => (e[m] > e[best] ? m : best));
}

const BLEND_RATE = 7;

export function blendExpression(current: Expression, target: Expression, dt: number): void {
  const k = Math.min(1, dt * BLEND_RATE);
  for (const key of Object.keys(current) as (keyof Expression)[]) {
    current[key] += (target[key] - current[key]) * k;
  }
}
