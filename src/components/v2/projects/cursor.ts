// A dot with two rings pulsing out of it that follows the pointer while it is
// inside a card's `[data-cover]`. Decorative: aria-hidden, pointer-events none, and never
// created for coarse pointers or reduced motion.

export function initCursor(doc: Document = document): (() => void) | null {
  const win = doc.defaultView!;
  if (win.matchMedia('(any-pointer: coarse)').matches) return null;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  const dot = doc.createElement('span');
  dot.dataset.cursor = '';
  dot.setAttribute('aria-hidden', 'true');
  dot.append(doc.createElement('i'), doc.createElement('i'));
  doc.body.append(dot);
  doc.documentElement.toggleAttribute('data-cursor-on', true);

  const set = (on: boolean) => dot.toggleAttribute('data-show', on);

  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const over = e.target instanceof Element && e.target.closest('a[data-case] [data-cover]');
    if (!over) return set(false);
    dot.style.translate = `${e.clientX}px ${e.clientY}px`;
    set(true);
  };
  const down = () => dot.toggleAttribute('data-down', true);
  const up = () => dot.toggleAttribute('data-down', false);
  const leave = () => set(false);

  doc.addEventListener('pointermove', move, { passive: true });
  doc.addEventListener('pointerdown', down, { passive: true });
  doc.addEventListener('pointerup', up, { passive: true });
  doc.documentElement.addEventListener('pointerleave', leave);

  return () => {
    doc.removeEventListener('pointermove', move);
    doc.removeEventListener('pointerdown', down);
    doc.removeEventListener('pointerup', up);
    doc.documentElement.removeEventListener('pointerleave', leave);
    dot.remove();
    doc.documentElement.removeAttribute('data-cursor-on');
  };
}
