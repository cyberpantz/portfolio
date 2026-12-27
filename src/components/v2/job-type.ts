// The company names in Selected experience. Arriving on a row decodes its name:
// letters lock in from the left behind a few scrambled ones, while a wave
// crawls through them and dies away. Mouse and keyboard only, and never with
// reduced motion.

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_';
const DURATION = 320;
/** How many scrambled letters run ahead of the locked ones. */
const AHEAD = 5;
/** How long each scramble holds. Changing every frame, it blurs on fast screens. */
const HOLD = 32;

/** The crawl: how long it lasts, how high it lifts (em), radians per letter and per ms. */
const CRAWL = 800;
const LIFT = 0.13;
const BEND = 0.85;
const PACE = 0.017;

/** One span per letter, each word kept whole so a long name still wraps between words. */
function split(heading: HTMLElement, name: string): (HTMLElement | null)[] {
  const letters: (HTMLElement | null)[] = [];
  heading.setAttribute('aria-label', name);
  heading.replaceChildren();
  name.split(' ').forEach((word, n) => {
    if (n) {
      heading.append(' ');
      letters.push(null);
    }
    const whole = document.createElement('span');
    whole.className = 'job-word';
    whole.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const el = document.createElement('span');
      el.textContent = ch;
      whole.append(el);
      letters.push(el);
    }
    heading.append(whole);
  });
  return letters;
}

function wire(row: HTMLElement): void {
  const summary = row.querySelector('summary');
  const heading = row.querySelector('h3');
  if (!summary || !heading) return;

  const name = (heading.textContent ?? '').trim();
  const letters = split(heading, name);

  let running = false;
  const decode = (): void => {
    if (running) return;
    running = true;
    // A name that wraps would drop to one line mid-way and move the row off the pointer.
    heading.style.height = `${heading.offsetHeight}px`;
    const start = performance.now();
    let step = -1;
    const frame = (now: number): void => {
      const elapsed = Math.max(0, now - start);
      const done = elapsed >= DURATION;
      const tick = done ? Infinity : Math.floor(elapsed / HOLD);
      if (tick !== step) {
        step = tick;
        // The first letter never scrambles.
        const count = done ? name.length : 1 + Math.floor((elapsed / DURATION) * (name.length - 1));
        letters.forEach((el, i) => {
          if (!el) return;
          const loose = i >= count;
          el.classList.toggle('job-loose', loose);
          el.textContent = !loose ? name[i]
            : i < count + AHEAD ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : '';
        });
      }
      const over = elapsed >= CRAWL;
      const life = Math.min(1, elapsed / 90) * Math.max(0, 1 - elapsed / CRAWL) ** 1.4;
      letters.forEach((el, i) => {
        if (!el) return;
        const at = i * BEND - elapsed * PACE;
        // Sideways a quarter-turn behind the lift, so letters bunch and stretch as it passes.
        el.style.transform = over ? '' :
          `translate(${(Math.cos(at) * LIFT * 0.45 * life).toFixed(3)}em, ${(Math.sin(at) * LIFT * life).toFixed(3)}em) rotate(${(Math.cos(at) * 9 * life).toFixed(2)}deg)`;
      });
      if (over) {
        heading.style.height = '';
        running = false;
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const lineFrom = (x: number): void => {
    const r = summary.getBoundingClientRect();
    summary.style.setProperty('--from', `${Math.round(x - r.left)}px`);
  };
  summary.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    lineFrom(e.clientX);
    decode();
  });
  summary.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') lineFrom(e.clientX);
  });
  summary.addEventListener('focus', () => {
    if (summary.matches(':focus-visible')) decode();
  });
}

export function initJobType(doc: Document = document): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  doc.querySelectorAll<HTMLElement>('details.job').forEach(wire);
}
