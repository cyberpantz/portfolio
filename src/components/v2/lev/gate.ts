// Whether Lev runs live in 3D or sits as a still picture.

export interface LevEnv {
  wide: boolean;
  fine: boolean;
  reduced: boolean;
  webgl2: boolean;
}

export function levMode(env: LevEnv): '3d' | 'still' {
  return env.wide && env.fine && !env.reduced && env.webgl2 ? '3d' : 'still';
}

function canWebGL2(doc: Document): boolean {
  try {
    const gl = doc.createElement('canvas').getContext('webgl2');
    // Browsers cap live contexts; the probe must not hold one.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function readLevEnv(win: Window): LevEnv {
  const q = (m: string) => win.matchMedia(m).matches;
  return {
    wide: q('(min-width: 768px)'),
    fine: q('(any-pointer: fine)'),
    reduced: q('(prefers-reduced-motion: reduce)'),
    webgl2: canWebGL2(win.document),
  };
}
