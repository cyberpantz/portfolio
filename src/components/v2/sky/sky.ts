/**
 * The homepage night sky: a star field drifting toward the viewer as it
 * rolls, pushed forward for a moment by scrolling. Starlight on the dark
 * theme, graphite marks on the light. The masthead's star button turns it off.
 */

const AREA_PER_STAR = 2400;    // px² of screen per visible star
const NEAR = 0.06, FAR = 1;    // depth range, 1 = farthest
const DRIFT = 0.018;           // depth per second at rest
const BOOST_MAX = 0.35;        // extra depth per second from scrolling
const BOOST_PER_PX = 0.0009;
const BOOST_DECAY = 1.2;       // seconds for a push to settle
const TURN_S = 20 * 60;        // seconds per full roll
const TEXT_DIM = 0.33;         // brightness of stars behind text
const POINTER_R = 180;
const POINTER_EASE = 2;        // seconds to catch up with the pointer
const VP_PULL = 0.08;          // how far the vanishing point leans toward the pointer
const METEOR_S: [number, number] = [25, 60];
const KEY = 'fy-sky';

interface Star { x: number; y: number; z: number; mag: number; phase: number; rate: number; px: number; py: number }
interface Meteor { x: number; y: number; vx: number; vy: number; t: number }

export function startSky(canvas: HTMLCanvasElement, button: HTMLButtonElement | null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let on = read() !== 'off';
  let w = 0, h = 0, dpr = 1, focal = 600, half = 1;
  let ink = '#0d0d0c', dark = false;
  let blocks: DOMRect[] = [];
  const stars: Star[] = [];
  const pointer = { x: 0, y: 0, ex: 0, ey: 0, seen: false };
  let meteor: Meteor | null = null;
  let nextMeteor = rand(...METEOR_S) * 1000;
  let roll = Math.random() * Math.PI * 2;
  let boost = 0;
  let lastScroll = scrollY;
  let last = performance.now();
  let raf = 0;

  function theme() {
    const cs = getComputedStyle(document.documentElement);
    ink = cs.getPropertyValue('--ink').trim() || ink;
    dark = document.documentElement.getAttribute('data-theme') === 'dark';
  }

  /**
   * x, y in units where |x| = z reaches the screen edge at that depth; `half`
   * spans the diagonal so the roll never turns an empty corner into view.
   */
  function fresh(s: Partial<Star>, z: number): Star {
    return Object.assign(s, {
      x: (Math.random() * 2 - 1) * half * z, y: (Math.random() * 2 - 1) * half * z, z,
      mag: Math.random() ** 3, phase: Math.random() * 6.3, rate: 0.15 + Math.random() * 0.5, px: NaN, py: NaN,
    }) as Star;
  }

  function measure() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    focal = Math.max(w, h) * 0.5;
    half = (Math.hypot(w, h) / 2 / focal) * 1.02;
    const sy = scrollY;
    blocks = [...document.querySelectorAll('main :is(h1,h2,h3,h4,p,li,dt,dd,a,button,figure,img,label,blockquote)')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => new DOMRect(r.left - 6, r.top + sy - 6, r.width + 12, r.height + 12));
    const visibleShare = (w * h) / (4 * half * half * focal * focal);
    const want = Math.round((w * h) / AREA_PER_STAR / visibleShare);
    while (stars.length < want) stars.push(fresh({}, NEAR + Math.random() * (FAR - NEAR)));
    stars.length = want;
  }

  const behindText = (x: number, y: number) =>
    blocks.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom);

  /** 1 at the top, easing to 0.4 once you are reading. */
  function calm() {
    const op = document.querySelector('[data-build]');
    const bottom = op ? op.getBoundingClientRect().bottom + scrollY : 800;
    return Math.max(0.4, 1 - Math.max(0, scrollY - bottom * 0.4) / 900);
  }

  function draw(now: number, dt: number) {
    const sy = scrollY;
    const c = calm();
    const t = now / 1000;
    const vx = w / 2 + (pointer.seen ? (pointer.ex - w / 2) * VP_PULL : 0);
    const vy = h / 2 + (pointer.seen ? (pointer.ey - h / 2) * VP_PULL : 0);
    const cos = Math.cos(roll), sin = Math.sin(roll);
    const streak = boost > 0.04;

    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, w, h);

    for (const s of stars) {
      const rx = s.x * cos - s.y * sin, ry = s.x * sin + s.y * cos;
      const x = vx + (rx / s.z) * focal, y = vy + (ry / s.z) * focal;
      const prevX = s.px, prevY = s.py;
      s.px = x; s.py = y;
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) {
        if (Math.hypot(x - vx, y - vy) > Math.hypot(w, h) / 2) fresh(s, FAR);
        continue;
      }

      const depth = 1 - (s.z - NEAR) / (FAR - NEAR);
      const arrive = Math.min(1, (FAR - s.z) / 0.15);
      const twinkle = reduced ? 1 : 0.72 + 0.28 * Math.sin(t * s.rate * 2 + s.phase);
      const dim = behindText(x, y + sy) ? TEXT_DIM : 1;
      const near = pointer.seen ? Math.max(0, 1 - Math.hypot(x - pointer.ex, y - pointer.ey) / POINTER_R) : 0;
      const base = (dark ? 0.22 + s.mag * 0.6 : 0.2 + s.mag * 0.5) * (0.5 + depth * 0.7);
      const a = Math.min(1, base * twinkle * dim * c * arrive * (1 + near * 0.9));
      const size = Math.min(2.6, (0.35 + s.mag * 0.9) * (0.5 + depth * 1.6));

      if (streak && !Number.isNaN(prevX) && Math.hypot(x - prevX, y - prevY) > 1.5) {
        ctx!.strokeStyle = withAlpha(ink, a * 0.8);
        ctx!.lineWidth = size;
        ctx!.lineCap = 'round';
        ctx!.beginPath(); ctx!.moveTo(prevX, prevY); ctx!.lineTo(x, y); ctx!.stroke();
      } else if (!dark && s.mag > 0.7 && depth > 0.35) {
        ctx!.strokeStyle = withAlpha(ink, a);
        ctx!.lineWidth = 0.7;
        const k = 1.5 + size * 1.6;
        ctx!.beginPath(); ctx!.moveTo(x - k, y); ctx!.lineTo(x + k, y); ctx!.moveTo(x, y - k); ctx!.lineTo(x, y + k); ctx!.stroke();
      } else {
        ctx!.fillStyle = withAlpha(ink, a);
        ctx!.beginPath(); ctx!.arc(x, y, size, 0, Math.PI * 2); ctx!.fill();
        if (dark && s.mag > 0.7 && depth > 0.4) {
          ctx!.fillStyle = withAlpha(ink, a * 0.12);
          ctx!.beginPath(); ctx!.arc(x, y, size * 4, 0, Math.PI * 2); ctx!.fill();
        }
      }
    }

    if (meteor) {
      meteor.t += dt;
      const life = meteor.t / 900;
      const hx = meteor.x + meteor.vx * meteor.t, hy = meteor.y + meteor.vy * meteor.t;
      const tx = hx - meteor.vx * 140, ty = hy - meteor.vy * 140;
      const fade = Math.sin(Math.min(1, life) * Math.PI);
      const g = ctx!.createLinearGradient(hx, hy, tx, ty);
      g.addColorStop(0, withAlpha(ink, (dark ? 0.7 : 0.45) * fade));
      g.addColorStop(1, withAlpha(ink, 0));
      ctx!.strokeStyle = g; ctx!.lineWidth = 1;
      ctx!.beginPath(); ctx!.moveTo(hx, hy); ctx!.lineTo(tx, ty); ctx!.stroke();
      if (life >= 1) meteor = null;
    }
  }

  function frame(now: number) {
    const dt = Math.min(64, now - last); last = now;
    const sec = dt / 1000;

    const moved = Math.abs(scrollY - lastScroll); lastScroll = scrollY;
    boost = Math.min(BOOST_MAX, boost + moved * BOOST_PER_PX) * Math.exp(-sec / (BOOST_DECAY / 3));

    const dz = (DRIFT + boost) * sec;
    for (const s of stars) {
      s.z -= dz;
      if (s.z < NEAR) fresh(s, FAR);
    }
    roll -= ((Math.PI * 2) / TURN_S) * sec;

    const k = 1 - Math.exp(-sec / (POINTER_EASE / 3));
    if (pointer.seen) { pointer.ex += (pointer.x - pointer.ex) * k; pointer.ey += (pointer.y - pointer.ey) * k; }

    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      nextMeteor = rand(...METEOR_S) * 1000;
      if (scrollY < innerHeight * 0.8) {
        const ang = Math.PI * (0.62 + Math.random() * 0.16);
        meteor = { x: w * (0.3 + Math.random() * 0.7), y: h * Math.random() * 0.35, vx: Math.cos(ang) * 0.9, vy: Math.sin(ang) * 0.9, t: 0 };
      }
    }
    draw(now, dt);
    raf = requestAnimationFrame(frame);
  }

  // Never start a second loop: visibility and the toggle can both call run().
  const run = () => {
    if (raf || !on || reduced || document.hidden) return;
    last = performance.now(); lastScroll = scrollY;
    raf = requestAnimationFrame(frame);
  };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };
  const still = () => { if (on && reduced) draw(performance.now(), 0); };
  const clear = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); };

  function set(next: boolean) {
    on = next;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* remembered for this visit only */ }
    label();
    if (on) { still(); run(); } else { halt(); clear(); }
  }

  function label() {
    if (!button) return;
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'Hide the night sky' : 'Show the night sky');
  }

  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (!pointer.seen) { pointer.ex = e.clientX; pointer.ey = e.clientY; pointer.seen = true; }
  }, { passive: true });
  new MutationObserver(() => { theme(); still(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', () => { measure(); still(); });
  addEventListener('scroll', still, { passive: true });
  // Entrances and fonts move text after load; measure again once they settle.
  setTimeout(measure, 1500); setTimeout(measure, 4000);
  document.addEventListener('visibilitychange', () => (document.hidden ? halt() : run()));

  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => set(!on));
  }
  theme(); measure(); label();
  still(); run();
}

function read() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

function rand(a: number, b: number) { return a + Math.random() * (b - a); }

function withAlpha(hex: string, a: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return `rgba(0,0,0,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}
