// Brings Lev to life in a `[data-lev]` host when its figure is revealed, if
// the gate allows. The host's `img` is the still that stands in otherwise.

import { levMode, readLevEnv } from './gate';

export function watchLev(host: HTMLElement): () => void {
  const still = host.querySelector('img');
  let live: { dispose(): void } | null = null;
  let started = false;
  let disposed = false;

  const onReveal = async (e: Event) => {
    const win = host.ownerDocument.defaultView;
    if (started || !win || levMode(readLevEnv(win)) !== '3d') return;
    started = true;
    const delay = (e as CustomEvent<{ delay?: number }>).detail?.delay;
    let mount: typeof import('./mount').mount;
    try {
      ({ mount } = await import('./mount'));
    } catch {
      return;
    }
    // Disposed while the chunk loaded: the case study has already gone.
    if (disposed) return;
    live = mount(host, { dropAfter: delay });
    if (live && still) {
      // The canvas is aria-hidden and the still goes, so the host carries its alt.
      host.setAttribute('role', 'img');
      host.setAttribute('aria-label', still.alt);
      still.hidden = true;
    }
  };
  host.addEventListener('lev:reveal', onReveal);

  return () => {
    disposed = true;
    host.removeEventListener('lev:reveal', onReveal);
    if (live) {
      // The scene frees three's resources but leaves the context to GC; browsers cap live contexts.
      host.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      live.dispose();
      live = null;
    }
    host.removeAttribute('role');
    host.removeAttribute('aria-label');
    if (still) still.hidden = false;
  };
}
