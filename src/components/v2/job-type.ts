// The company names in Selected experience. Each letter gains weight and its
// role's colour by how close the pointer is; arriving on a row sends one swell
// through the name first. Mouse and keyboard only, and never with reduced motion.

const REST = 400;
const SWELL = 430;
const REACH = 78;
const SWEEP_MS = 620;

interface Letter { el: HTMLElement; x: number; v: number; dv: number }

function split(h: HTMLElement): Letter[] {
  const text = (h.textContent ?? '').trim();
  h.setAttribute('aria-label', text);
  h.replaceChildren(...[...text].map((ch) => {
    const s = document.createElement('span');
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch;
    return s;
  }));
  return ([...h.children] as HTMLElement[]).map((el) => ({ el, x: 0, v: 0, dv: 0 }));
}

function wire(row: HTMLElement): void {
  const summary = row.querySelector('summary');
  const heading = row.querySelector('h3');
  if (!summary || !heading) return;
  const letters = split(heading);
  let pointer: number | null = null;
  let sweepFrom = -1;
  let last = 0;
  let raf = 0;

  const near = (d: number) => Math.exp(-((d / REACH) ** 2));

  const frame = (now: number): void => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    const start = letters[0].x;
    const end = letters[letters.length - 1].x;
    const t = sweepFrom < 0 ? 1 : (now - sweepFrom) / SWEEP_MS;
    if (t >= 1) sweepFrom = -1;
    const crest = start - REACH * 1.6 + (end - start + REACH * 3.2) * t;
    let moving = sweepFrom >= 0;
    for (const l of letters) {
      const target = Math.max(t < 1 ? near(l.x - crest) : 0, pointer === null ? 0 : near(l.x - pointer));
      l.dv += ((target - l.v) * 210 - l.dv * 21) * dt;
      l.v += l.dv * dt;
      if (Math.abs(target - l.v) > 0.002 || Math.abs(l.dv) > 0.01) moving = true;
      else l.v = target;
      const v = Math.min(1, Math.max(0, l.v));
      l.el.style.fontWeight = String(Math.round(REST + SWELL * v));
      l.el.style.setProperty('--near', `${(v * 100).toFixed(1)}%`);
    }
    raf = moving ? requestAnimationFrame(frame) : 0;
  };
  const wake = (): void => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  // Centres are taken at rest: measured mid-swell, letters would chase their own widths.
  const measure = (): void => {
    if (letters.some((l) => l.v > 0.02)) return;
    for (const l of letters) {
      const r = l.el.getBoundingClientRect();
      l.x = r.left + r.width / 2;
    }
  };
  const lineFrom = (x: number): void => {
    const r = summary.getBoundingClientRect();
    summary.style.setProperty('--from', `${Math.round(x - r.left)}px`);
  };
  const arrive = (): void => {
    measure();
    sweepFrom = performance.now();
    wake();
  };

  summary.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    lineFrom(e.clientX);
    arrive();
  });
  summary.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer = e.clientX;
    wake();
  });
  summary.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') lineFrom(e.clientX);
    pointer = null;
    wake();
  });
  summary.addEventListener('focus', () => {
    if (summary.matches(':focus-visible')) arrive();
  });
}

export function initJobType(doc: Document = document): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  doc.querySelectorAll<HTMLElement>('details.job').forEach(wire);
}
