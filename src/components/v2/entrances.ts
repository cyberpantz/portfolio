// Section entrances on the homepage. entrances-arm.js has already armed the
// page and shown what was on screen at load; this plays the rest once as they
// scroll in, staggering items that arrive together, and marks each done so
// its own transitions (hover and the like) take back over.

const STEP = 70;
const CAP = 7 * STEP;
const DEFAULT_MS = { wipe: 700, unmask: 900, rise: 700 } as Record<string, number>;
// Read by entrances-arm.js on reload, to stand where the browser will restore to.
export const SCROLL_KEY = 'fy-y';

const ms = (v: string) => (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;

const groupOf = (el: HTMLElement) =>
  el.parentElement?.hasAttribute('data-stagger') ? el.parentElement : null;

// Delays for items of one group arriving in the same batch: by order, or on a
// diagonal of the columns and rows they occupy now.
function stagger(group: HTMLElement, items: HTMLElement[]): void {
  const order = [...group.children];
  items.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (group.dataset.stagger === 'diagonal') {
    const cols = [...new Set(items.map((k) => k.offsetLeft))].sort((a, b) => a - b);
    const rows = [...new Set(items.map((k) => k.offsetTop))].sort((a, b) => a - b);
    items.forEach((k) => k.style.setProperty('--d', `${Math.min((cols.indexOf(k.offsetLeft) + rows.indexOf(k.offsetTop)) * STEP, CAP)}ms`));
  } else {
    items.forEach((k, i) => k.style.setProperty('--d', `${Math.min(i * STEP, CAP)}ms`));
  }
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
  doc.querySelectorAll<HTMLElement>('[data-enter]:not([data-done])').forEach((el) => {
    el.setAttribute('data-in', '');
    el.setAttribute('data-still', '');
    el.setAttribute('data-done', '');
  });
}

export function initEntrances(doc: Document = document): () => void {
  const win = doc.defaultView as Window & { __fyEntrances?: boolean };
  win.__fyEntrances = true;
  if (!doc.documentElement.hasAttribute('data-anim')) return () => {};
  build(doc);

  const io = new IntersectionObserver(
    (entries) => {
      const batches = new Map<HTMLElement, HTMLElement[]>();
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        const group = groupOf(el);
        if (group) batches.set(group, [...(batches.get(group) ?? []), el]);
        else enter(el);
      }
      batches.forEach((items, group) => {
        stagger(group, items);
        items.forEach(enter);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  doc.querySelectorAll<HTMLElement>('[data-enter]:not([data-in]):not([data-in-pending])').forEach((el) => io.observe(el));

  const save = () => {
    try { sessionStorage.setItem(SCROLL_KEY, `${location.pathname}|${Math.round(win.scrollY)}`); } catch {}
  };
  win.addEventListener('pagehide', save);
  return () => {
    io.disconnect();
    win.removeEventListener('pagehide', save);
  };
}
