// Opens the Projects case studies as modal dialogs over the homepage: the card's
// cover grows into the dialog's frame, steps swap dialogs in place, and every
// way out plays the collapse back to the card. Each open has a URL in history.
//
// Markup: card `a[data-case=<id>]` holding `[data-cover]`; `dialog#case-<id>`
// holding `[data-cs-scroll]`, `[data-frame]`, `[data-x]`, `[data-close]` and
// `[data-step="1"|"-1"]`. Only the card and the dialog are required.

import { finishEntrances } from '../entrances';
import { watchLev } from '../lev/host';
import { EASE, armReveals, collapse, expand, fitCover, onScroll, playBuild, prefersCalm } from './motion';

export interface ProjectsController {
  open(id: string): Promise<void>;
  close(): Promise<void>;
  step(dir: 1 | -1): Promise<void>;
  isBusy(): boolean;
}

interface CaseState {
  caseId: string;
  depth: number;
}

const disposers: Array<() => void> = [];

// Runs `fn` when the open case study closes or is stepped away from.
export function onDispose(fn: () => void): void {
  disposers.push(fn);
}

function dispose(): void {
  for (const fn of disposers.splice(0).reverse()) {
    try {
      fn();
    } catch (err) {
      console.error(err);
    }
  }
}

const settle = (a: Animation) => a.finished.then(() => {}, () => {});
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function initProjects(doc: Document = document): ProjectsController {
  const win = doc.defaultView!;
  const cards = [...doc.querySelectorAll<HTMLAnchorElement>('a[data-case]')];
  const ids = cards.map((c) => c.dataset.case!);
  const dialogFor = (id: string) => doc.getElementById(`case-${id}`) as HTMLDialogElement | null;
  const cardFor = (id: string) => cards.find((c) => c.dataset.case === id) ?? null;

  let currentId: string | null = null;
  let busy = false;
  let pendingSync = false;
  let ownTraversal = 0;
  // The page's scroll under the lock. Only the controller moves it there.
  let held: { left: number; top: number } | null = null;
  const hold = () => { held = { left: win.scrollX, top: win.scrollY }; };

  const api: ProjectsController = {
    open: (id) => run(() => openTo(id, true)),
    close: () => run(() => closeTo(true)),
    step: (dir) => run(() => stepBy(dir)),
    isBusy: () => busy,
  };

  const calmFades = new WeakMap<HTMLDialogElement, Animation>();
  const dialogs = ids.map(dialogFor).filter((d): d is HTMLDialogElement => !!d);
  if (!dialogs.length || typeof dialogs[0].showModal !== 'function') {
    const idle = async () => {};
    return { open: idle, close: idle, step: idle, isBusy: () => false };
  }

  const caseState = (): CaseState | null => {
    const s = win.history.state as Partial<CaseState> | null;
    return s && typeof s.caseId === 'string' ? { caseId: s.caseId, depth: s.depth ?? 1 } : null;
  };

  async function run(op: () => Promise<boolean>): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      await op();
    } finally {
      busy = false;
    }
    if (pendingSync) sync();
  }

  // Brings the dialogs in line with history after Back or Forward.
  function sync(): void {
    pendingSync = false;
    const id = caseState()?.caseId ?? null;
    if (id === currentId) return;
    if (!id) void run(() => closeTo(false));
    else if (!currentId) void run(() => openTo(id, false));
    else void run(() => swapTo(id, false));
  }

  function arm(dlg: HTMLDialogElement): void {
    const scroller = dlg.querySelector<HTMLElement>('[data-cs-scroll]');
    if (!scroller) return;
    const frame = dlg.querySelector<HTMLElement>('[data-frame]');
    dlg.querySelectorAll<HTMLElement>('[data-lev]').forEach((host) => onDispose(watchLev(host)));
    onDispose(armReveals(scroller, 1));
    onScroll(scroller, frame);
    let queued = 0;
    const handler = () => {
      if (queued) return;
      queued = win.requestAnimationFrame(() => {
        queued = 0;
        onScroll(scroller, frame);
      });
    };
    scroller.addEventListener('scroll', handler, { passive: true });
    onDispose(() => {
      scroller.removeEventListener('scroll', handler);
      if (queued) win.cancelAnimationFrame(queued);
    });
  }

  const coverOf = (dlg: HTMLDialogElement) => dlg.querySelector<HTMLImageElement>('[data-frame] img');

  // A closed dialog's cover is lazy and shares no URL with the card's, so it is
  // usually still loading on open. Until it is decoded the frame shows the
  // card's own image, which is already on screen.
  function primeCover(dlg: HTMLDialogElement, id: string): void {
    const big = coverOf(dlg);
    const frame = big?.closest<HTMLElement>('[data-frame]');
    if (!big || !frame) return;
    big.loading = 'eager';
    if (big.complete && big.naturalWidth) return;
    const small = cardFor(id)?.querySelector<HTMLImageElement>('[data-cover] img');
    if (!small?.complete || !small.naturalWidth || !small.currentSrc) return;
    frame.style.backgroundImage = `url("${small.currentSrc}")`;
    frame.style.backgroundSize = 'cover';
    frame.style.backgroundPosition = big.style.objectPosition || 'top';
    const clear = () => { frame.style.backgroundImage = ''; };
    big.decode().then(clear, () => {});
  }

  function show(dlg: HTMLDialogElement, id: string): void {
    dlg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    dlg.showModal();
    currentId = id;
    doc.body.dataset.lock = '1';
    hold();
    const scroller = dlg.querySelector<HTMLElement>('[data-cs-scroll]');
    if (scroller) scroller.scrollTop = 0;
  }

  function shut(dlg: HTMLDialogElement): void {
    calmFades.delete(dlg);
    delete dlg.dataset.stepping;
    dlg.close();
    dlg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  }

  function recede(id: string | null): void {
    for (const c of cards) {
      if (id && !prefersCalm() && c.dataset.case !== id) c.dataset.recede = 'true';
      else delete c.dataset.recede;
    }
  }

  // Takes the card out of its recede with no transition and scrolls it into
  // view, unseen under the open dialog.
  function settleCard(id: string): void {
    const card = cardFor(id);
    if (!card) return;
    card.style.transition = 'none';
    delete card.dataset.recede;
    card.getBoundingClientRect();
    card.style.transition = '';
    card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    hold();
  }

  function finishClose(id: string, navigate: boolean): void {
    dispose();
    recede(null);
    currentId = null;
    delete doc.body.dataset.lock;
    cardFor(id)?.focus({ preventScroll: true });
    const s = caseState();
    if (navigate && s) {
      hold();
      win.clearTimeout(ownTraversal);
      ownTraversal = win.setTimeout(() => { ownTraversal = 0; }, 500);
      win.history.go(-s.depth);
    }
  }

  async function openTo(id: string, push: boolean): Promise<boolean> {
    if (currentId) return false;
    const dlg = dialogFor(id);
    if (!dlg) return false;
    const card = cardFor(id);
    // The card is measured below; an entrance still moving it would skew the grow.
    finishEntrances();
    show(dlg, id);
    // Measured under the lock: a classic scrollbar has gone and the grid moved.
    const from = (card?.querySelector<HTMLElement>('[data-cover]') ?? card)?.getBoundingClientRect();
    primeCover(dlg, id);
    recede(id);
    if (push) win.history.pushState({ caseId: id, depth: 1 } satisfies CaseState, '', `/work/${id}`);
    const frame = dlg.querySelector<HTMLElement>('[data-frame]');
    let a: Animation;
    if (!prefersCalm() && frame && from) {
      a = expand(frame, from, 1);
      playBuild(dlg, 0, 1);
      fitCover(frame, 'animate');
    } else {
      fitCover(frame);
      a = dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }
    arm(dlg);
    await settle(a);
    return true;
  }

  async function closeTo(navigate: boolean): Promise<boolean> {
    const id = currentId;
    const dlg = id && dialogFor(id);
    if (!id || !dlg) return false;
    delete dlg.dataset.stepping;
    dispose();
    recede(null);
    const frame = dlg.querySelector<HTMLElement>('[data-frame]');
    const card = cardFor(id);
    const well = card?.querySelector<HTMLElement>('[data-cover]') ?? card;
    const scroller = dlg.querySelector<HTMLElement>('[data-cs-scroll]');

    if (prefersCalm() || !frame || !well) {
      await settle(dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
    } else {
      const cover = frame.querySelector<HTMLElement>('img');
      if (cover) cover.style.translate = '';
      fitCover(frame, 'drop');
      dlg.querySelectorAll<HTMLElement>('[data-x]').forEach((el) => {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
      });
      let st = scroller?.scrollTop ?? 0;
      const far = st > frame.offsetHeight * 0.5;
      if (far) {
        await sleep(140);
        scroller!.scrollTop = 0;
        st = 0;
      }
      const a = collapse(frame, well.getBoundingClientRect(), st, 1);
      if (far) frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      await settle(a);
    }
    if (currentId !== id) return true;
    shut(dlg);
    finishClose(id, navigate);
    return true;
  }

  async function swapTo(next: string, push: boolean): Promise<boolean> {
    const id = currentId;
    const from = id && dialogFor(id);
    const to = dialogFor(next);
    if (!id || !from || !to || next === id) return false;
    const calm = prefersCalm();
    // The backdrop is clear for the grow and the collapse; here it hides the page.
    calmFades.delete(from);
    from.dataset.stepping = '';
    await settle(from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }));
    delete from.dataset.stepping;
    if (currentId !== id) return true;
    dispose();
    shut(from);
    show(to, next);
    primeCover(to, next);
    // Close may measure this card at once, so it must already be at rest and in view.
    settleCard(next);
    recede(next);
    if (push) {
      const depth = (caseState()?.depth ?? 0) + 1;
      win.history.pushState({ caseId: next, depth } satisfies CaseState, '', `/work/${next}`);
    }
    if (calm) {
      fitCover(to.querySelector<HTMLElement>('[data-frame]'));
      to.dataset.stepping = '';
      const fade = to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      calmFades.set(to, fade);
      void settle(fade).then(() => {
        if (calmFades.get(to) !== fade) return;
        calmFades.delete(to);
        delete to.dataset.stepping;
      });
    } else {
      to.querySelector<HTMLElement>('[data-frame] img')?.animate(
        [{ transform: 'scale(1.08)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 1100, easing: EASE },
      );
      playBuild(to, -200, 1);
      fitCover(to.querySelector<HTMLElement>('[data-frame]'), 'animate', 100);
    }
    arm(to);
    return true;
  }

  function stepBy(dir: 1 | -1): Promise<boolean> {
    if (!currentId) return Promise.resolve(false);
    const next = ids[(ids.indexOf(currentId) + dir + ids.length) % ids.length];
    return swapTo(next, true);
  }

  cards.forEach((card) => {
    // Start the cover's fetch as soon as the card is a likely click.
    const warm = () => {
      const dlg = dialogFor(card.dataset.case!);
      const big = dlg && coverOf(dlg);
      if (big) big.loading = 'eager';
    };
    card.addEventListener('pointerenter', warm, { once: true });
    card.addEventListener('focus', warm, { once: true });
    card.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const id = card.dataset.case!;
      if (!dialogFor(id)) return;
      e.preventDefault();
      void api.open(id);
    });
  });

  dialogs.forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      const t = e.target as Element;
      const step = t.closest<HTMLElement>('[data-step]');
      if (step) {
        e.preventDefault();
        void api.step(step.dataset.step === '-1' ? -1 : 1);
      } else if (t.closest('[data-close]') || t === dlg) {
        e.preventDefault();
        void api.close();
      }
    });
    // The lightbox portals into the dialog and closes itself on Escape; its
    // listener sits on this same element, so stopPropagation cannot reach us.
    const lightboxOpen = () => !!dlg.querySelector('.yarl__root');
    dlg.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (!lightboxOpen()) void api.close();
    });
    dlg.addEventListener('cancel', (e) => {
      if (!e.cancelable) return;
      e.preventDefault();
      if (!lightboxOpen()) void api.close();
    });
    // The browser can still close a dialog itself (a form with method="dialog",
    // a cancel it will not let us prevent); clean up after it. `close` is a queued
    // task that fires after our own finishClose() has cleared `currentId`, so the
    // `currentId` check is what keeps our closes out of this path.
    dlg.addEventListener('close', () => {
      if (!currentId || dialogFor(currentId) !== dlg) return;
      dlg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      finishClose(currentId, true);
      busy = false;
    });
  });

  // Under a case study, or on the way out of one, the page stays where the
  // controller put it: a step may have scrolled its card into view. The spec
  // restores the entry's scroll before popstate, chromium after it, so the
  // place comes from `held`, never from the window here, and is applied on
  // both sides of the restore.
  win.addEventListener('resize', () => {
    const dlg = currentId && dialogFor(currentId);
    if (dlg) fitCover(dlg.querySelector<HTMLElement>('[data-frame]'));
  });

  win.addEventListener('popstate', () => {
    const place = held;
    if (place && (currentId || ownTraversal)) {
      const put = () => win.scrollTo({ ...place, behavior: 'instant' });
      put();
      win.requestAnimationFrame(() => {
        put();
        win.requestAnimationFrame(() => {
          put();
          if (!currentId && held === place) held = null;
        });
      });
    }
    win.clearTimeout(ownTraversal);
    ownTraversal = 0;
    if (busy) pendingSync = true;
    else sync();
  });

  return api;
}
