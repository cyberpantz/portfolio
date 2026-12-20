// Motion for the Projects case studies: build-in steps, scroll reveals, the
// frame's expand and collapse, and scroll-linked progress and parallax.
// Every duration and delay is multiplied by `speed`.

export const EASE = 'cubic-bezier(0.19, 1, 0.22, 1)';
export const EXIT = 'cubic-bezier(0.65, 0, 0.35, 1)';
export const POP = 'cubic-bezier(0.34, 1.56, 0.64, 1)';

export type BuildKind = 'rise' | 'fade' | 'rule' | 'wipe' | 'pop' | 'stamp' | 'scan' | 'draw';

export interface StepSpec {
  keyframes: Keyframe[];
  duration: number;
  delay: number;
  easing: string;
}

export function prefersCalm(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function stepFor(kind: string, d: number, base: number, speed: number, length = 600): StepSpec | null {
  let keyframes: Keyframe[];
  let duration = 620;
  let easing = EASE;
  switch (kind) {
    case 'rise':
      keyframes = [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }];
      duration = 780;
      break;
    case 'fade':
      keyframes = [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ];
      break;
    case 'rule':
      keyframes = [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }];
      duration = 720;
      break;
    case 'wipe':
      keyframes = [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }];
      duration = 640;
      break;
    case 'pop':
      keyframes = [
        { opacity: 0, transform: 'scale(0.4)' },
        { opacity: 1, transform: 'scale(1)' },
      ];
      duration = 440;
      easing = POP;
      break;
    case 'stamp':
      keyframes = [
        { opacity: 0, transform: 'rotate(-16deg) scale(1.9)' },
        { opacity: 1, transform: 'rotate(-6deg) scale(1)' },
      ];
      duration = 360;
      easing = 'cubic-bezier(0.3, 1.4, 0.5, 1)';
      break;
    case 'scan':
      keyframes = [
        { top: '0%', opacity: 1 },
        { top: '100%', opacity: 1, offset: 0.92 },
        { top: '100%', opacity: 0 },
      ];
      duration = 1000;
      easing = 'linear';
      break;
    case 'draw':
      keyframes = [{ strokeDashoffset: length }, { strokeDashoffset: 0 }];
      easing = EXIT;
      break;
    default:
      return null;
  }
  return { keyframes, duration: duration * speed, delay: Math.max(0, base + d) * speed, easing };
}

export function playBuild(root: ParentNode, base: number, speed: number): void {
  root.querySelectorAll<HTMLElement>('[data-b]').forEach((el) => {
    const kind = el.getAttribute('data-b') ?? '';
    let length: number | undefined;
    if (kind === 'draw') {
      const path = el as unknown as SVGGeometryElement;
      length = path.getTotalLength ? Math.ceil(path.getTotalLength()) : 600;
      el.style.strokeDasharray = String(length);
    }
    const spec = stepFor(kind, Number(el.getAttribute('data-d') || 0), base, speed, length);
    if (!spec) return;
    const t = el.getAttribute('data-t');
    el.animate(spec.keyframes, {
      duration: t ? Number(t) * speed : spec.duration,
      delay: spec.delay,
      easing: spec.easing,
      fill: 'backwards',
    });
  });
}

// Each layer flies in from its own side of the stage, spinning, and lands where
// it rests; every landing knocks the ones already down. Layers keep their resting
// tilt in the `rotate` property, so the flight animates `transform` alone.
export function pileSpec(i: number, n: number, w: number, h: number, speed: number) {
  const gap = 190 * speed;
  const flight = 560 * speed;
  const start = 160 * speed;
  const angle = (i * 137.5 + 200) * (Math.PI / 180);
  const reach = Math.hypot(w, h) * 0.75;
  const spin = (i % 2 ? 1 : -1) * (18 + ((i * 7) % 4) * 6);
  return {
    from: `translate(${Math.round(Math.cos(angle) * reach)}px, ${Math.round(Math.sin(angle) * reach)}px) rotate(${spin}deg) scale(1.3)`,
    at: start + i * gap,
    flight,
    lands: start + i * gap + flight * 0.72,
    knock: `translate(${(i % 2 ? -1 : 1) * Math.round(w * 0.012)}px, ${Math.round(h * 0.014)}px) rotate(${i % 2 ? 1.6 : -1.6}deg)`,
  };
}

function pile(stage: HTMLElement, layers: NodeListOf<HTMLElement>, delay: number, speed: number): void {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const specs = [...layers].map((_, i) => pileSpec(i, layers.length, w, h, speed));
  layers.forEach((l, i) => {
    l.style.opacity = '';
    const s = specs[i];
    l.animate([{ transform: s.from }, { transform: 'none' }], {
      duration: s.flight, delay: delay + s.at, easing: POP, fill: 'backwards',
    });
    for (let j = 0; j < i; j++) {
      layers[j].animate([{ transform: 'none' }, { transform: specs[j].knock }, { transform: 'none' }], {
        duration: 300 * speed, delay: delay + s.lands, easing: EASE,
      });
    }
  });
}

// Phones rise one at a time into a stack tipped back in perspective, hold, then
// all spread out flat together to where they rest. `dx`/`dy` move a phone onto
// the middle one's spot; the stage's CSS perspective gives the depth.
export function phoneStack(i: number, n: number, dx: number, dy: number, w: number, h: number, speed: number) {
  const rise = 520 * speed;
  const gap = 240 * speed;
  const start = 150 * speed;
  const hold = 380 * speed;
  const spread = 1000 * speed;
  const at = start + i * gap;
  const spreadAt = start + (n - 1) * gap + rise + hold;
  const T = spreadAt + spread;
  const depth = Math.round((i - (n - 1) / 2) * w * 0.07);
  const pose = (lift: number) =>
    `translate(${dx}px, ${dy + lift}px) rotateX(56deg) rotateZ(-32deg) translateZ(${depth}px)`;
  return {
    keyframes: [
      { offset: 0, transform: pose(Math.round(h * 0.35)), opacity: 0 },
      { offset: at / T, transform: pose(Math.round(h * 0.35)), opacity: 0, easing: EASE },
      { offset: (at + rise) / T, transform: pose(0), opacity: 1 },
      { offset: spreadAt / T, transform: pose(0), opacity: 1, easing: EASE },
      { offset: 1, transform: 'none', opacity: 1 },
    ] as Keyframe[],
    duration: T,
  };
}

function phones(stage: HTMLElement, layers: NodeListOf<HTMLElement>, delay: number, speed: number): void {
  const mid = layers[Math.floor(layers.length / 2)];
  layers.forEach((l, i) => {
    l.style.opacity = '';
    const s = phoneStack(i, layers.length, mid.offsetLeft - l.offsetLeft, mid.offsetTop - l.offsetTop,
      stage.clientWidth, stage.clientHeight, speed);
    l.animate(s.keyframes, { duration: s.duration, delay, fill: 'backwards' });
  });
}

// Screens arrive one at a time on a single spot, then fan out to the layout the CSS gives them.
export function deal(stage: HTMLElement, delay: number, speed: number): void {
  const layers = stage.querySelectorAll<HTMLElement>('[data-l]');
  if (layers.length < 2) return;
  if (stage.dataset.deal === 'pile') return pile(stage, layers, delay, speed);
  if (stage.dataset.deal === 'phones') return phones(stage, layers, delay, speed);
  const mid = layers[Math.floor(layers.length / 2)];
  const H = stage.clientHeight;
  const gap = 480 * speed;
  const land = 700 * speed;
  const fan = 1100 * speed;
  const start = 200 * speed;
  const fanAt = start + (layers.length - 1) * gap + land + 220 * speed;
  const T = fanAt + fan;
  layers.forEach((l, i) => {
    l.style.opacity = '';
    const dx = mid.offsetLeft - l.offsetLeft;
    const dy = mid.offsetTop - l.offsetTop;
    const at = start + i * gap;
    const tilt = i % 2 ? 2.5 : -2.5;
    const hide = { transform: `translate(${dx}px,${dy + H * 0.2}px) rotate(${tilt}deg) scale(.94)`, opacity: 0 };
    const stack = { transform: `translate(${dx}px,${dy}px) rotate(0deg) scale(1)`, opacity: 1 };
    l.animate(
      [
        { offset: 0, ...hide },
        { offset: at / T, easing: EASE, ...hide },
        { offset: (at + land) / T, ...stack },
        { offset: fanAt / T, easing: EASE, ...stack },
        { offset: 1, transform: 'none', opacity: 1 },
      ],
      { duration: T, delay, fill: 'backwards' },
    );
  });
}

function reveal(el: HTMLElement, speed: number): void {
  const d = Number(el.getAttribute('data-dl') || 0) * speed;
  if (el.getAttribute('data-in') === 'fig') {
    const w = el.querySelector<HTMLElement>('.fw');
    const stage = w?.querySelector<HTMLElement>('[data-stage]') ?? null;
    const img = w && !stage ? w.querySelector<HTMLElement>('img') : null;
    const cap = el.querySelector<HTMLElement>('figcaption');
    if (stage) deal(stage, d, speed);
    const host = w?.querySelector<HTMLElement>('[data-lev]');
    if (host) host.dispatchEvent(new CustomEvent('lev:reveal', { detail: { delay: d + 650 * speed } }));
    if (w) {
      w.style.clipPath = '';
      w.animate([{ clipPath: 'inset(10% 7% 10% 7%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }], {
        duration: 1200 * speed, delay: d, easing: EASE, fill: 'backwards',
      });
    }
    img?.animate([{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }], {
      duration: 1600 * speed, delay: d, easing: EASE, fill: 'backwards',
    });
    if (cap) {
      cap.style.opacity = '';
      cap.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], {
        duration: 700 * speed, delay: d + 320 * speed, easing: EASE, fill: 'backwards',
      });
    }
    return;
  }
  el.style.opacity = '';
  el.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], {
    duration: 900 * speed, delay: d, easing: EASE, fill: 'backwards',
  });
}

export function armReveals(scroller: HTMLElement, speed: number): () => void {
  if (prefersCalm() || typeof IntersectionObserver === 'undefined') return () => {};
  const io = new IntersectionObserver(
    (list) => {
      list.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        reveal(en.target as HTMLElement, speed);
      });
    },
    { root: scroller, rootMargin: '0px 0px -10% 0px', threshold: 0.01 },
  );
  scroller.querySelectorAll<HTMLElement>('[data-in]').forEach((el) => {
    if (el.getAttribute('data-in') === 'fig') {
      const w = el.querySelector<HTMLElement>('.fw');
      if (w) w.style.clipPath = 'inset(10% 7% 10% 7%)';
      const cap = el.querySelector<HTMLElement>('figcaption');
      if (cap) cap.style.opacity = '0';
      el.querySelectorAll<HTMLElement>('[data-l]').forEach((l) => { l.style.opacity = '0'; });
    } else {
      el.style.opacity = '0';
    }
    io.observe(el);
  });
  return () => io.disconnect();
}

export function expand(frame: HTMLElement, from: DOMRect, speed: number): Animation {
  return frame.animate(
    [
      { top: `${from.top}px`, left: `${from.left}px`, width: `${from.width}px`, height: `${from.height}px` },
      { top: '0px', left: '0px', width: `${frame.offsetWidth}px`, height: `${frame.offsetHeight}px` },
    ],
    { duration: 580 * speed, easing: EASE },
  );
}

// `to` is viewport-relative; the frame scrolls with the scroller, so scrollTop is added back.
export function collapse(frame: HTMLElement, to: DOMRect, scrollTop: number, speed: number): Animation {
  return frame.animate(
    [
      { top: '0px', left: '0px', width: `${frame.offsetWidth}px`, height: `${frame.offsetHeight}px` },
      { top: `${to.top + scrollTop}px`, left: `${to.left}px`, width: `${to.width}px`, height: `${to.height}px` },
    ],
    { duration: 400 * speed, easing: EXIT, fill: 'forwards' },
  );
}

export function onScroll(scroller: HTMLElement, frame: HTMLElement | null): void {
  if (prefersCalm()) return;
  const st = scroller.scrollTop;
  const vh = scroller.clientHeight;
  const max = scroller.scrollHeight - vh;
  const bar = scroller.querySelector<HTMLElement>('[data-prog]');
  if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, st / max) : 0})`;
  const cover = frame?.querySelector<HTMLElement>('img');
  if (cover) cover.style.translate = `0 ${Math.round(Math.min(st, vh) * 0.32)}px`;
  scroller.querySelectorAll<HTMLElement>('[data-par]').forEach((img) => {
    const r = img.parentElement!.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const t = (r.top + r.height / 2 - vh / 2) / vh;
    img.style.translate = `0 ${(t * -5).toFixed(2)}%`;
  });
}

export interface Lift {
  lift: number;
  scale: number;
}

const TOP_CLEAR = 72;
const PANEL_GAP = 32;
const MIN_SCALE = 0.6;

// Where a centred object-cover image puts `box` (fractions of the image) in a
// frame, and how far it must rise, shrinking about the frame's top edge only
// when rising alone would push it under TOP_CLEAR, to end PANEL_GAP above a
// panel whose top edge and right edge are given in frame pixels.
export function coverLift(
  fw: number, fh: number, iw: number, ih: number,
  box: readonly number[], panelTop: number, panelRight: number,
): Lift {
  const k = Math.max(fw / iw, fh / ih);
  const w = iw * k;
  const h = ih * k;
  const ox = (fw - w) / 2;
  const oy = (fh - h) / 2;
  const left = ox + box[0] * w;
  const top = oy + box[1] * h;
  const bottom = oy + box[3] * h;
  const floor = panelTop - PANEL_GAP;
  if (left >= panelRight + PANEL_GAP || bottom <= floor) return { lift: 0, scale: 1 };
  if (top - (bottom - floor) >= TOP_CLEAR) return { lift: Math.round(bottom - floor), scale: 1 };
  const scale = Math.max(MIN_SCALE, (floor - TOP_CLEAR) / (bottom - top));
  return { lift: Math.round(scale * top - TOP_CLEAR), scale: Math.round(scale * 1000) / 1000 };
}

const liftCss = ({ lift, scale }: Lift) =>
  lift === 0 && scale === 1 ? '' : `translateY(${-lift}px) scale(${scale})`;

// Moves a case study's cover out from under its title panel. `animate` plays
// the move with the panel's wipe; "drop" plays it back to rest for the collapse.
export function fitCover(frame: HTMLElement | null, mode: 'set' | 'animate' | 'drop' = 'set', delay = 300): void {
  const wrap = frame?.querySelector<HTMLElement>('[data-lift]');
  const box = wrap?.dataset.lift?.split(' ').map(Number);
  const img = wrap?.querySelector<HTMLImageElement>('img');
  const stage = frame?.parentElement;
  const panel = stage?.querySelector<HTMLElement>('[data-x]');
  if (!wrap || !box || box.length !== 4 || !img || !stage || !panel) return;
  const iw = img.naturalWidth || Number(img.getAttribute('width'));
  const ih = img.naturalHeight || Number(img.getAttribute('height'));
  if (!iw || !ih) return;
  const to = liftCss(coverLift(
    stage.offsetWidth, stage.offsetHeight, iw, ih, box,
    panel.offsetTop, panel.offsetLeft + panel.offsetWidth,
  ));
  if (mode === 'drop') {
    const from = wrap.style.transform;
    wrap.style.transform = '';
    if (from && !prefersCalm()) wrap.animate([{ transform: from }, { transform: 'none' }], { duration: 400, easing: EXIT });
    return;
  }
  wrap.style.transform = to;
  if (mode === 'animate' && to && !prefersCalm()) {
    wrap.animate([{ transform: 'none' }, { transform: to }], { duration: 640, delay, easing: EASE, fill: 'backwards' });
  }
}
