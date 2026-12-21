// Lev on his own page. Loads him, behind the same gate and dynamic import as
// the case study, into a `[data-lev-toy]` host; the host's still stays
// otherwise.
import { levMode, readLevEnv } from './gate';

export async function startToy(host: HTMLElement): Promise<void> {
  const win = host.ownerDocument.defaultView;
  if (!win || levMode(readLevEnv(win, { toy: true }), { toy: true }) !== '3d') return;
  let mount: typeof import('./mount').mount;
  try {
    ({ mount } = await import('./mount'));
  } catch {
    return;
  }
  const still = host.querySelector('img');
  if (still) still.hidden = true;
  const live = mount(host, { toy: true, dropAfter: 300 });
  if (!live) {
    if (still) still.hidden = false;
    return;
  }
  host.dataset.live = '';
  host.focus({ preventScroll: true });
}
