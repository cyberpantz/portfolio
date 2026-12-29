// Opens, closes and switches the process panel. The markup is Process.astro's.
export function initProcess(root: HTMLElement | null = document.querySelector('.processFlow')) {
  // Without panels the section is plain text.
  if (!root?.querySelector('.pf-panel')) return;
  const all = <T extends HTMLElement>(q: string, from: HTMLElement = root) => [...from.querySelectorAll<T>(q)];
  const stage = root.querySelector<HTMLElement>('.processStage')!;
  const items = all('.processStep');
  const steps = all<HTMLButtonElement>('.processStep h4 button');
  const panes = all('.pf-pane');
  const panel = root.querySelector<HTMLElement>('.pf-panel')!;
  const phone = matchMedia('(max-width: 767px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let open = -1;
  let view = '';
  let timer = 0;
  let frame = 0;

  const pane = () => panes.find((p) => p.classList.contains('pf-on'));
  const examples = () => { const p = pane(); return p ? all<HTMLButtonElement>('.pf-examples button', p) : []; };

  // On a phone the panel sits under the stage that was tapped.
  // Moving it restarts its animations, so only when the parent changes.
  function place() {
    const home = phone.matches && open >= 0 ? items[open] : stage;
    if (panel.parentElement !== home) home.append(panel);
    if (open >= 0) stage.style.setProperty('--tab', `${items[open].offsetLeft}px`);
  }

  function wipe(trip: HTMLElement) {
    cancelAnimationFrame(frame);
    if (calm.matches) return void trip.style.setProperty('--x', '45%');
    const from = performance.now() + 500;
    const go = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - from) / 1500));
      trip.style.setProperty('--x', `${100 - 55 * (1 - (1 - k) ** 3)}%`);
      if (k < 1) frame = requestAnimationFrame(go);
    };
    go(performance.now());
  }

  function draw() {
    const need = root!.dataset.need;
    for (const p of panes) {
      const on = p.dataset.need === need && Number(p.dataset.stage) === open;
      p.classList.toggle('pf-on', on);
      const views = all('.pf-view', p);
      const show = views.some((v) => v.dataset.view === view) ? view : '';
      for (const v of views) {
        const shown = on && v.dataset.view === show;
        const trip = v.querySelector<HTMLElement>('.pf-trip');
        if (trip && shown && !v.classList.contains('pf-on')) wipe(trip);
        v.classList.toggle('pf-on', shown);
      }
      for (const b of all('.pf-examples button', p)) b.setAttribute('aria-pressed', String(b.dataset.view === show));
    }
  }

  function show(i: number) {
    clearTimeout(timer);
    timer = 0;
    if (i === open) return;
    const top = steps[i]?.getBoundingClientRect().top ?? 0;
    stage.style.setProperty('--from', i > open ? '1' : '-1');
    // The panel needs a moment to open before there is room for the text.
    stage.style.setProperty('--lag', open < 0 ? '180ms' : '0ms');
    open = i;
    steps.forEach((b, k) => b.setAttribute('aria-expanded', String(k === i)));
    stage.classList.toggle('pf-open', i >= 0);
    stage.classList.toggle('pf-last', i === steps.length - 1);
    stage.style.setProperty('--p', String(Math.max(0, i) / (steps.length - 1)));
    place();
    draw();
    // Closing the panel above a tapped stage must not carry the stage away.
    if (phone.matches && i >= 0) window.scrollBy({ top: steps[i].getBoundingClientRect().top - top, behavior: 'instant' });
  }

  steps.forEach((b, i) => {
    // Only real movement counts: a page scrolled under a still pointer must not open anything.
    // Moving down keeps putting it off, so the way to the panel can cross other stages.
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || phone.matches || i === open || !(e.movementX || e.movementY)) return;
      if (timer && !(open >= 0 && e.movementY > 0)) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => show(i), open < 0 ? 60 : e.movementY > 0 ? 160 : 110);
    });
    b.addEventListener('pointerleave', () => { clearTimeout(timer); timer = 0; });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(i); });
    b.addEventListener('click', () => show(phone.matches && i === open ? -1 : i));
  });

  stage.addEventListener('keydown', (e) => {
    const at = e.target as HTMLElement;
    if (e.key === 'Escape' && open >= 0) {
      if (panel.contains(at)) steps[open].focus();
      show(-1);
    }
    // Tab goes stage, its examples, next stage. The panel follows all five in the
    // markup, so without this the examples are only reachable from the last one.
    if (e.key !== 'Tab' || open < 0) return;
    const ex = examples();
    if (!ex.length) return;
    let to: HTMLElement | undefined;
    if (!e.shiftKey) to = at === steps[open] ? ex[0] : at === ex[ex.length - 1] ? steps[open + 1] : undefined;
    else if (at === ex[0]) to = steps[open];
    if (to) { e.preventDefault(); to.focus(); }
  });

  for (const b of all('[data-pick]')) {
    b.addEventListener('click', () => {
      root.dataset.need = b.dataset.pick;
      for (const o of all('[data-pick]')) o.setAttribute('aria-pressed', String(o === b));
      for (const t of all('[data-for]')) t.hidden = t.dataset.for !== b.dataset.pick;
      draw();
    });
  }
  for (const b of all('.pf-examples button')) b.addEventListener('click', () => { view = b.dataset.view ?? ''; draw(); });
  for (const t of all('.pf-trip')) {
    t.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(frame);
      const r = t.getBoundingClientRect();
      t.style.setProperty('--x', `${Math.min(98, Math.max(2, ((e.clientX - r.left) / r.width) * 100))}%`);
    });
  }
  window.addEventListener('resize', place);
}
