// The Crumb's Lev behind one mount call so a page without React can host him.
// From The Crumb: src/lib/lev-3d/{colors,hop,gestures,lev-state,body,moods}.ts and
// src/components/app/lev-3d/{lev-scene,lev-face,lev-props}.ts, flattened into this folder.
import { readPalette } from './colors';
import {
  clickedLev,
  createLevState,
  droppedCrumb,
  pointerLeft,
  pointerMoved,
  stepLev,
} from './lev-state';
import { MOOD_SECONDS } from './moods';
import { createLevScene, type LevScene } from './lev-scene';

const isMouse = (e: Event) => (e as PointerEvent).pointerType === 'mouse';

// Above the top of the camera's view, so the fall starts out of frame.
const DROP_FROM = 3.4;

export function mount(host: HTMLElement, opts: { calm?: boolean; dropAfter?: number } = {}) {
  let scene: LevScene;
  try {
    // The portfolio does not carry The Crumb's variables; the host does.
    scene = createLevScene(host, readPalette(host));
  } catch {
    return null;
  }
  const state = createLevState(0);

  // Calm: settle him into his resting pose and draw that one frame.
  if (opts.calm) {
    for (let i = 0; i < 60; i++) stepLev(state, 1 / 60, () => 0.5);
    scene.render(state);
    return { dispose: () => scene.dispose() };
  }

  let frame = 0;
  let last = 0;
  let waiting = opts.dropAfter != null;
  const dropAt = performance.now() + (opts.dropAfter ?? 0);
  const canvas = host.querySelector('canvas');
  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    if (waiting) {
      if (time < dropAt) return;
      waiting = false;
      Object.assign(state.hop, { phase: 'air', y: DROP_FROM, vy: -1.5, vx: 0, vz: 0 });
      state.mood = 'surprised';
      state.moodUntil = state.now + MOOD_SECONDS.surprised;
      canvas?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      last = 0;
    }
    if (last) stepLev(state, Math.min(0.05, (time - last) / 1000), Math.random);
    last = time;
    scene.render(state);
  };
  const start = () => {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
  visibility.observe(host);

  const onMove = (e: PointerEvent) => {
    if (!frame || !isMouse(e)) return;
    const r = host.getBoundingClientRect();
    pointerMoved(
      state,
      { x: e.clientX, y: e.clientY },
      { x: r.left + r.width / 2, y: r.top + r.height / 2 },
      { w: window.innerWidth, h: window.innerHeight }
    );
  };
  const onLeave = (e: MouseEvent) => {
    if (!e.relatedTarget) pointerLeft(state);
  };
  const onClick = (e: MouseEvent) => {
    if (waiting || ('pointerType' in e && !isMouse(e))) return;
    const hit = scene.hitTest(e.clientX, e.clientY);
    if (hit.kind === 'lev') clickedLev(state, Math.random);
    else droppedCrumb(state, hit.x, hit.y);
  };
  window.addEventListener('pointermove', onMove);
  document.addEventListener('mouseout', onLeave);
  host.addEventListener('click', onClick);
  if (!waiting) scene.render(state);
  start();

  return {
    dispose() {
      stop();
      visibility.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseout', onLeave);
      host.removeEventListener('click', onClick);
      scene.dispose();
    },
  };
}
