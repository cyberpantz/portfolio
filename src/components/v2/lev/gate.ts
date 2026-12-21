// Whether Lev runs live in 3D or sits as a still picture.

export interface LevEnv {
  wide: boolean;
  fine: boolean;
  reduced: boolean;
  webgl2: boolean;
}

// The case study's figure needs a wide screen and a mouse; the toy page is his
// whole stage and takes touch.
export function levMode(env: LevEnv, opts: { toy?: boolean } = {}): '3d' | 'still' {
  if (opts.toy) return !env.reduced && env.webgl2 ? '3d' : 'still';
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

// The WebGL2 probe runs only when the media queries already allow 3D.
export function readLevEnv(win: Window, opts: { toy?: boolean } = {}): LevEnv {
  const q = (m: string) => win.matchMedia(m).matches;
  const wide = q('(min-width: 768px)');
  const fine = q('(any-pointer: fine)');
  const reduced = q('(prefers-reduced-motion: reduce)');
  const webgl2 = (opts.toy || (wide && fine)) && !reduced && canWebGL2(win.document);
  return { wide, fine, reduced, webgl2 };
}
