export type LevPalette = {
  dough: string;
  eye: string;
  outline: string;
  crust: string;
  wheat: string;
  warn: string;
};

const VARIABLES: Record<keyof LevPalette, [string, string]> = {
  dough: ['--levi-dough', '#f4e8ce'],
  eye: ['--levi-eye', '#6f4520'],
  outline: ['--crust-dark', '#6f4520'],
  crust: ['--crust', '#8b5a2b'],
  wheat: ['--wheat', '#d9b382'],
  warn: ['--warn', '#b6823b'],
};

export function readPalette(root: HTMLElement): LevPalette {
  const style = getComputedStyle(root);
  const read = ([name, fallback]: [string, string]) =>
    style.getPropertyValue(name).trim() || fallback;
  return {
    dough: read(VARIABLES.dough),
    eye: read(VARIABLES.eye),
    outline: read(VARIABLES.outline),
    crust: read(VARIABLES.crust),
    wheat: read(VARIABLES.wheat),
    warn: read(VARIABLES.warn),
  };
}

export const GLINT = '#ffffff';
export const SHADOW = { centre: 'rgba(31,27,23,0.55)', edge: 'rgba(31,27,23,0)' };
export const ANGRY_CHEEK = '#d9544a';
export const BLUSH_TINT = '#e08a7a';
export const LIGHTS = {
  hemiSky: '#fff6e8',
  hemiGround: '#b89a78',
  key: '#fff1dc',
  rim: '#ffe2b8',
};
