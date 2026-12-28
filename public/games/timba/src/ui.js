// Menus, scores and floating labels. All plain DOM on top of the canvas.
import * as THREE from 'three';
import { LEVELS, ANIMALS, PAINT } from './config.js';
const $ = (id) => document.getElementById(id);
const COL = ['yellow', 'coral', 'mint', 'orange', 'aqua', 'pink'];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** Lettering where every character gets its own paint and tilt. */
export function letters(node, text) {
  node.replaceChildren(); node.setAttribute('aria-label', text); let n = 0;
  for (const word of text.split(' ')) { const w = el('span', 'word'); w.ariaHidden = 'true'; for (const ch of word) { const s = el('span', 'ch', ch); s.style.setProperty('--c', PAINT[COL[n % COL.length]]); s.style.setProperty('--r', `${((n * 37) % 11) - 5}deg`); s.style.setProperty('--i', n++); w.append(s); } node.append(w, ' '); }
}
const store = { get: () => { try { return JSON.parse(localStorage.getItem('timba-1')) || {}; } catch { return {}; } }, set: (v) => { try { localStorage.setItem('timba-1', JSON.stringify(v)); } catch { /* private mode */ } } };

export class UI {
  /** Remembered between visits. */
  keep(what) { if (!this.saved[what]) { this.saved[what] = true; store.set(this.saved); } }
  constructor(cam) { this.cam = cam; this.icons = {}; this.saved = store.get(); this.ordering = false; this.anchors = []; }
  ready(icons, handlers) {
    this.icons = icons; this.on = handlers; letters($('title'), '¡Timba!'); this.cards();
    for (const r of document.querySelectorAll('input[name=mode]')) r.onchange = () => handlers.mode(r.value);
    $('home').onclick = () => handlers.menu(); $('again').onclick = () => handlers.play(this.index); $('next').onclick = () => handlers.play((this.index + 1) % LEVELS.length, $('next')); $('levels').onclick = () => handlers.menu();
    $('recenter').onclick = () => handlers.recenter(); $('fix').onclick = (e) => { handlers.fix(); if (e.detail) $('fix').blur(); }; $('full').onclick = () => this.fullScreen(); $('full').hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled); // iPhones have no full screen for pages
    for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { const on = Boolean(document.fullscreenElement || document.webkitFullscreenElement), b = $('full'); b.setAttribute('aria-pressed', on); b.title = b.ariaLabel = on ? 'Leave full screen' : 'Full screen'; handlers.layout(); });
    $('music').onclick = (e) => this.toggle(e.currentTarget, 'musicOn'); $('sound').onclick = (e) => this.toggle(e.currentTarget, 'fxOn');
    for (const b of document.querySelectorAll('nav .tool')) b.addEventListener('click', (e) => { if (e.detail) b.blur(); }); // after a mouse click, the keyboard goes back to the game
    document.body.classList.remove('loading');
  }
  async fullScreen() {
    const d = document, r = d.documentElement;
    try { if (d.fullscreenElement || d.webkitFullscreenElement) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else await (r.requestFullscreen || r.webkitRequestFullscreen).call(r); }
    catch { this.toast('Full screen is blocked here', 1.6); }
  }
  toggle(b, k) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); this.on.audio(k, on); }
  cards() {
    $('cards').replaceChildren(...LEVELS.map((l, i) => {
      const b = el('button', 'card'); b.id = `level-${i + 1}`; b.style.setProperty('--paint', PAINT[l.trim]); b.style.setProperty('--sky', `linear-gradient(${l.sky[0]}, ${l.sky[1]})`);
      // The era itself in soft focus. Pointing at the card brings it sharp, pans across it and the tower steps aside to show it off.
      const still = (cls, src) => { const im = el('img', cls); im.src = src; im.alt = ''; im.draggable = false; return im; }, pic = el('span', 'pic');
      pic.append(still('view', `./pics/${l.style}-view.jpg`), still('stack', `./pics/${l.style}-tower.webp`), el('span', 'tune', l.tune));
      const st = this.saved[i]?.stars || 0, stars = el('span', 'stars'); stars.ariaLabel = `${st} of 3 stars`; stars.setAttribute('role', 'img'); stars.append(...[0, 1, 2].map((k) => el('i', k < st ? 'on' : '')));
      const words = el('span', 'words'); words.append(el('b', 'era', l.era), el('span', 'twist', l.twist), stars); b.append(pic, words); b.onclick = () => this.on.play(i, pic); b.onpointerenter = b.onfocus = () => this.on.warm(i); return b;
    }));
  }
  /** The level's own picture lifts off its card and fills the screen, with a little tower that grows as the level is built. Resolves once nothing shows behind it. */
  curtain(i, from) {
    const l = LEVELS[i], c = $('curtain'), shot = c.querySelector('img'), r = from?.getBoundingClientRect(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; for (const a of c.getAnimations({ subtree: true })) a.cancel();
    shot.src = `./pics/${l.style}-view.jpg`; c.querySelector('b').textContent = l.era; c.querySelector('span').textContent = l.tune; c.style.setProperty('--sky', `linear-gradient(${l.sky[0]}, ${l.sky[1]})`); this.pile = 0;
    c.querySelector('.pile').replaceChildren(...Array.from({ length: 7 }, (_, k) => { const e = el('i'); e.style.setProperty('--c', PAINT[l.paints[k % l.paints.length]]); e.style.setProperty('--x', `${[0, 3, -2, 2, -3, 1, 0][k]}px`); return e; })); c.hidden = false;
    const scale = r ? Math.max(r.width / innerWidth, r.height / innerHeight, 0.12) : 0.7, dx = r ? r.left + r.width / 2 - innerWidth / 2 : 0, dy = r ? r.top + r.height / 2 - innerHeight / 2 : 0, ease = 'cubic-bezier(.3, .9, .25, 1)', pane = c.querySelector('.pane');
    c.querySelector('.name').animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 170, easing: ease, fill: 'both' });
    if (calm) return pane.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'both' }).finished;
    shot.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }], { duration: 7000, easing: 'ease-out', fill: 'both' }); pane.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, fill: 'both' });
    return pane.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }], { duration: 480, easing: ease, fill: 'both' }).finished;
  }
  /** How far the level has got, 0 to 1: another block for the little tower. */
  built(k) { const all = $('curtain').querySelectorAll('.pile i'), n = Math.min(all.length, Math.floor(k * all.length + 0.001)); for (let j = this.pile; j < n; j++) { all[j].style.transitionDelay = `${(j - this.pile) * 55}ms`; all[j].classList.add('on'); } this.pile = Math.max(this.pile, n); }
  reveal() { const c = $('curtain'); c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in-out' }).finished.then(() => { c.hidden = true; }, () => {}); }
  /** The first level without a star: the one most likely to be opened. */
  get likely() { const i = LEVELS.findIndex((_, k) => !this.saved[k]?.stars); return i < 0 ? 0 : i; }
  menu() { this.cards(); this.on.warm(this.likely); document.body.dataset.view = 'menu'; $('result').hidden = true; this.coach(''); this.tag(null); this.order(null); }

  level(g) {
    this.index = g.index; this.toBeat = this.saved[g.index]?.best || 0; const l = g.level, r = document.documentElement.style; document.body.dataset.view = 'play'; $('result').hidden = true;
    r.setProperty('--trim', PAINT[l.trim]); $('place').textContent = l.name;
    $('goal').replaceChildren(...Array.from({ length: l.goal }, () => el('i'))); $('who-0').firstElementChild.textContent = g.name(0); $('who-1').firstElementChild.textContent = g.name(1);
    this.score(g); this.basket(g); this.order(null);
  }
  score(g, bump) { [0, 1].forEach((w) => { const e = $(`who-${w}`); e.querySelector('strong').textContent = g.score[w].toLocaleString('en-US'); const x = e.querySelector('em'); x.textContent = `×${g.groove[w]}`; x.hidden = g.groove[w] < 2; if (w === bump) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }); [...$('goal').children].forEach((d, i) => d.classList.toggle('on', i < g.placed)); const n = g.placed, all = g.level.goal, tall = n >= all; $('progress').classList.toggle('tall', tall); $('count').textContent = tall ? `${n} blocks` : `${n} of ${all}`; $('goal').ariaLabel = tall ? `${n} blocks added, star earned` : `${n} of ${all} blocks added`; }
  turn(g) { [0, 1].forEach((w) => $(`who-${w}`).classList.toggle('now', g.who === w)); this.toast(g.mode === 'solo' ? (g.who ? 'Don Bongó' : 'Your turn') : g.name(), 0.95); }
  /** The once-a-game "Straighten up" button: only there while it is still to be used, and it perks up when the tower gets crooked. */
  fixer(g) {
    const b = $('fix'), left = !['menu', 'visit'].includes(g.state) && g.placed > 0 && !g.aiTurn && g.fixes?.[g.who] > 0; if (b.hidden === Boolean(left)) b.hidden = !left; if (!left) return; const off = !g.canFix; if (b.disabled !== off) b.disabled = off;
    if (!off && g.time > (this.looked || 0) + 0.4 || g.time < (this.looked || 0)) { this.looked = g.time; b.classList.toggle('nudge', g.tower.crooked() > 0.3); }
  }
  coach(t) { const c = $('coach'); if (t) c.textContent = t; c.classList.toggle('show', Boolean(t)); }
  toast(text, secs) { const t = $('toast'); letters(t, text); t.classList.toggle('long', text.length > 14); t.classList.remove('show'); void t.offsetWidth; t.style.setProperty('--d', `${secs + 0.5}s`); t.classList.add('show'); }
  joined(name) { const j = $('joined'); j.textContent = `${name} join${name.endsWith('s') ? '' : 's'} the band`; j.classList.remove('show'); void j.offsetWidth; j.classList.add('show'); }
  basket(g, bump, live = false) {
    const box = $('basket'); box.classList.toggle('live', live);
    box.replaceChildren(...Object.entries(g.basket).map(([f, n], i) => { const b = el('button', 'food'); b.id = `food-${f}`; b.disabled = !live || !n; b.classList.toggle('none', !n); b.classList.toggle('bump', f === bump); const im = el('img'); im.src = this.icons[f]; im.alt = f; b.append(im, el('b', '', n)); b.ariaLabel = `${f}, ${n} left`; b.title = `${f} (${i + 1})`; b.onclick = () => g.feed(f); return b; }));
  }
  /** Where a food button sits, in the camera's -1..1 screen coordinates. */
  buttonAt(f) { const r = $(`food-${f}`).getBoundingClientRect(); return [((r.left + r.width / 2) / innerWidth) * 2 - 1, 1 - ((r.top + r.height / 2) / innerHeight) * 2]; }
  order(g) {
    const b = $('bubble'); this.ordering = Boolean(g); b.hidden = !g; $('dusk').classList.toggle('on', this.ordering); if (!g) return; this.mouthOf = () => g.animal && g.mouth();
    b.querySelector('.wants').replaceChildren(...g.order.map((f, i) => { const im = el('img', i < g.fed ? 'eaten' : i === g.fed ? 'next' : ''); im.src = this.icons[f]; im.alt = f; return im; })); this.coach(`Feed ${ANIMALS[g.level.animal].name.replace(/^The /, 'the ')} before it charges!`); this.half = b.firstElementChild.offsetWidth / 2 + 14; this.tall = b.firstElementChild.offsetHeight + 72;
  }
  patience(k) { const p = $('bubble').querySelector('.patience'); p.style.setProperty('--k', Math.max(0, k)); p.classList.toggle('low', k < 0.35); }
  /** Small label pinned to a block. */
  tag(b, grip) { const t = $('tag'); this.tagged = b; t.hidden = !b; if (b) { t.textContent = grip[0]; t.dataset.grip = grip[1]; } }
  pop(p, text, big) { const e = el('div', `pop${big ? ' big' : ''}`); big ? letters(e, text) : (e.textContent = text); $('floats').append(e); this.anchors.push({ e, big, p: p.clone() }); setTimeout(() => { e.remove(); this.anchors = this.anchors.filter((a) => a.e !== e); }, 1400); }
  /** Stars and best score survive whatever happens next, even leaving halfway. */
  save(g, stars) { if (g.mode !== 'solo') return; const s = this.saved[g.index]; this.saved[g.index] = { stars: Math.max(stars, s?.stars || 0), best: Math.max(g.score[0], s?.best || 0) }; store.set(this.saved); }
  milestone(g) { this.save(g, g.mistakes ? 1 : 2); this.toast(`${g.level.goal} blocks! Keep going!`, 1.9); }
  result(g, { won, cause, earned }) {
    setTimeout(() => this.on.warm((g.index + 1) % LEVELS.length), 2500);
    const solo = g.mode === 'solo', l = g.level, best = this.toBeat, top = solo ? (won ? 0 : 1) : 1 - g.culprit, high = `after ${g.placed} block${g.placed === 1 ? '' : 's'}`;
    // The headline says who won, in plain words. The line under it says how.
    const head = !solo ? `${g.name(top)} wins!` : won ? 'You won!' : 'You lost';
    const line = cause === 'animal' ? `${ANIMALS[l.animal].name} never got its snack and knocked the tower over ${high}.` : `${g.name(g.culprit)} knocked the tower over ${high}.`;
    // The card is set in the era's own colours.
    const [paper, ink, accent] = l.card, css = $('result').style, num = (n) => n.toLocaleString('en-US'), record = solo && best && g.score[0] > best;
    css.setProperty('--paper', paper); css.setProperty('--ink2', ink); css.setProperty('--accent', accent);
    $('card-era').textContent = record ? `${l.era}, new best score` : l.era; $('shout').textContent = won || !solo ? '¡Eso!' : '¡Timba!'; $('verdict').textContent = head; $('line').textContent = line;
    [...$('scores').children].forEach((d, w) => { d.firstElementChild.textContent = g.name(w); d.lastElementChild.textContent = num(g.score[w]); d.classList.toggle('lead', g.score[w] > g.score[1 - w]); });
    const goals = [`Added ${l.goal} blocks`, 'Fed every animal without a mistake', 'Outlasted Don Bongó'].map((t, i) => [t, earned[i]]);
    $('goals').hidden = !solo; $('goals').replaceChildren(...goals.map(([t, ok]) => { const li = el('li', ok ? 'on' : ''); li.append(el('i'), t); li.ariaLabel = `${t}: ${ok ? 'star earned' : 'not this time'}`; return li; }));
    this.save(g, earned.filter(Boolean).length); const on = won || !solo;
    $('next').textContent = g.index + 1 < LEVELS.length ? `Next era: ${LEVELS[g.index + 1].era}` : 'Back to the toy shop'; $('next').classList.toggle('main', on); $('again').classList.toggle('main', !on); $('result').hidden = false; this.on.layout(); (on ? $('next') : $('again')).focus({ preventScroll: true, focusVisible: false });
  }
  project(p) { const v = p.clone().project(this.cam); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }
  /** Keep the order over the animal's head, its tail on the mouth even at the edge of the screen, and the light on the animal. */
  ask() {
    const p = this.mouthOf(); if (!p) return; const [mx, my] = this.project(p), [, y] = this.project(p.setY(p.y + 1.1)), x = Math.min(innerWidth - this.half, Math.max(this.half, mx)), d = $('dusk').style;
    $('bubble').style.transform = `translate(${x}px, ${Math.min(innerHeight - 190, Math.max(this.tall, y))}px)`; $('bubble').firstElementChild.style.setProperty('--side', `${Math.max(34 - this.half, Math.min(this.half - 34, mx - x))}px`);
    if (Math.hypot(mx - this.lit?.[0], my - this.lit?.[1]) < 3) return; this.lit = [mx, my]; d.setProperty('--x', `${Math.round(mx)}px`); d.setProperty('--y', `${Math.round(my)}px`);
  }
  tick() {
    const put = (e, p, w = 90, up = 0) => { const [x, y] = this.project(p); e.style.transform = `translate(${Math.min(innerWidth - w, Math.max(w, x))}px, ${Math.min(innerHeight - 190, Math.max(150, y - up))}px)`; };
    this.anchors.forEach((a) => put(a.e, a.p, a.big ? 165 : 90)); if (this.tagged) put($('tag'), this.tagged.mesh.position, 70, 46);
    if (this.ordering) this.ask();
  }
}
