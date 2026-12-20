// Section entrances on the homepage. entrances-arm.js has already armed the
// page and shown what was on screen at load; this staggers groups, plays the
// rest once as they scroll in, and marks each done so its own transitions
// (hover and the like) take back over.

const STEP = 70;
const CAP = 7 * STEP;
const DEFAULT_MS = { wipe: 700, unmask: 900, rise: 700 } as Record<string, number>;

const ms = (v: string) => (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;

function stagger(group: HTMLElement): void {
  const kids = [...group.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.hasAttribute('data-enter'));
  let delay: (el: HTMLElement, i: number) => number = (_, i) => Math.min(i * STEP, CAP);
  if (group.dataset.stagger === 'diagonal') {
    const cols = [...new Set(kids.map((k) => k.offsetLeft))].sort((a, b) => a - b);
    const rows = [...new Set(kids.map((k) => k.offsetTop))].sort((a, b) => a - b);
    delay = (el) => Math.min((cols.indexOf(el.offsetLeft) + rows.indexOf(el.offsetTop)) * STEP, CAP);
  }
  kids.forEach((k, i) => {
    if (!k.style.getPropertyValue('--d')) k.style.setProperty('--d', `${delay(k, i)}ms`);
  });
}

function enter(el: HTMLElement): void {
  if (el.hasAttribute('data-in')) return;
  el.setAttribute('data-in', '');
  const cs = getComputedStyle(el);
  const total = ms(cs.getPropertyValue('--d')) + (ms(cs.getPropertyValue('--dur')) || DEFAULT_MS[el.dataset.enter ?? ''] || 0);
  setTimeout(() => el.setAttribute('data-done', ''), total + 50);
}

// Two frames, so the hidden start state is painted before the build plays.
function build(doc: Document): void {
  const root = doc.documentElement;
  if (!root.hasAttribute('data-building')) return;
  root.removeAttribute('data-building');
  try { sessionStorage.setItem('fy-build', '1'); } catch {}
  const els = doc.querySelectorAll<HTMLElement>('[data-build] [data-enter]');
  els.forEach((el) => el.setAttribute('data-in-pending', ''));
  requestAnimationFrame(() => requestAnimationFrame(() => els.forEach((el) => {
    el.removeAttribute('data-in-pending');
    enter(el);
  })));
}

export function finishEntrances(doc: Document = document): void {
  doc.querySelectorAll<HTMLElement>('[data-enter]:not([data-in])').forEach((el) => {
    el.setAttribute('data-in', '');
    el.setAttribute('data-still', '');
    el.setAttribute('data-done', '');
  });
  doc.querySelectorAll<HTMLElement>('[data-enter]:not([data-done])').forEach((el) => {
    el.setAttribute('data-still', '');
    el.setAttribute('data-done', '');
  });
}

export function initEntrances(doc: Document = document): () => void {
  if (!doc.documentElement.hasAttribute('data-anim')) return () => {};
  doc.querySelectorAll<HTMLElement>('[data-stagger]').forEach(stagger);
  build(doc);

  const members = (t: Element) =>
    t.hasAttribute('data-stagger')
      ? [...t.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.hasAttribute('data-enter'))
      : [t as HTMLElement];
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      members(e.target).forEach(enter);
      io.unobserve(e.target);
    }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
  );
  // A wipe or unmask starts clipped to nothing, and the observer ignores a
  // target with no area: those are watched through their parent instead.
  const proxied = new Map<Element, HTMLElement[]>();
  const viaParent = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      proxied.get(e.target)?.forEach(enter);
      viaParent.unobserve(e.target);
    }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  doc.querySelectorAll<HTMLElement>('[data-enter]:not([data-in]):not([data-in-pending])').forEach((el) => {
    const group = el.parentElement?.closest('[data-stagger]');
    if (group && members(group).includes(el)) return io.observe(group);
    if (el.dataset.enter === 'rise' || !el.parentElement) return io.observe(el);
    const list = proxied.get(el.parentElement) ?? [];
    if (!list.length) viaParent.observe(el.parentElement);
    proxied.set(el.parentElement, [...list, el]);
  });
  return () => {
    io.disconnect();
    viaParent.disconnect();
  };
}
