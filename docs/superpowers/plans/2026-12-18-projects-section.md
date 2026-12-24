# Projects Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the homepage Projects section and its case studies to match the approved "4 · Hybrid" board: product posters, a 0.8 s expand with per-project builds, palette & type plates, Lev, and links to each live product.

**Architecture:** Content stays in `src/data/projectsV2.ts`; the native `<dialog>` per project and the `/work/<id>` routes stay. Motion moves into a small TypeScript module driven by `data-b` / `data-in` attributes (the board's vocabulary), so one controller serves all four projects. The parts with no images (signature panels, palette & type plates) are React components rendered static by Astro, so the existing esbuild render-suite pattern can test them.

**Tech Stack:** Astro 6, React 19 (static render, no hydration except Lev), Tailwind v4, Web Animations API, three 0.184 (Lev only, dynamically imported), esbuild + node + Playwright for tests, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-18-projects-section-design.md`
**Board source:** `../projects-section-source/` — `board/project/Hybrid.dc.html` is the reference build for every value below. `shots/out/*.png` and `shots/raw/*.png` are the rendered images; `lev/src/` is the Lev port.

## Global Constraints

- pnpm only. Never `npm`.
- Order and numbering: Vittles `01`, The Crumb `02`, Sizer `03`, MealTrip `04`.
- Easing: `EASE = cubic-bezier(0.19, 1, 0.22, 1)`, `EXIT = cubic-bezier(0.65, 0, 0.35, 1)`, `POP = cubic-bezier(0.34, 1.56, 0.64, 1)`.
- Expand 580 ms (EASE); collapse 400 ms (EXIT); step fade 220 ms; build base on step −200 ms; reduced-motion open 240 ms fade, close 200 ms fade.
- Lev in 3D only when `(min-width: 768px)` and `(any-pointer: fine)` match, `(prefers-reduced-motion: reduce)` does not, and a WebGL2 context can be created. `three` is reachable only through a dynamic `import()`.
- Visit links open in a new tab with `rel="noopener"` and the screen-reader text " (opens in a new tab)".
- Copy: CLAUDE.md "Prose on the site". Captions, leads and alt text are taken verbatim from the board.
- Comments: CLAUDE.md "Comments". No change history, no "the board did X".
- Verification: `npx tsc --noEmit` and `sh src/components/v2/__tests__/run.sh`. `astro build` / `astro check` cannot run in the sandbox.
- Git: stage explicit paths only. `package.json`, `pnpm-lock.yaml` and `scripts/decode-secret-message.ts` carry unrelated uncommitted work and stay out of every commit. Commit only with the user's go-ahead for this run; never chain a push.

## Review Focus

1. **Rapid input during motion** — double-clicking a card, pressing Escape mid-expand, or clicking Next twice: the second input is ignored and the section never sticks in a locked state (Task 4 test `ignores input while busy`).
2. **Back / forward buttons** — after open → next → next, Back returns to the previous project, and Back from the first closes the dialog with the URL at `/` (Task 4 test `history follows steps`).
3. **Reduced motion** — every element visible at once, no animation longer than 240 ms, Lev a still image, no three request (Task 4 `reduced motion`, Task 7 `levMode`).
4. **WebGL context leaks** — stepping through the four projects ten times disposes Lev each time; never more than one live canvas (Task 7 test `one canvas after ten laps`).
5. **Narrow screens** — below 900 px the signature panel is hidden and the swatches fall to two columns; the visit link stays in the name panel (Task 6 test `narrow layout`).

---

### Task 1: Test harness and project assets

**Files:**
- Create: `src/components/v2/__tests__/run.sh`, `src/components/v2/__tests__/assets.test.mjs`
- Create (copied): `src/assets/projects/` — see table
- Modify: `package.json` scripts — add `"test:projects": "sh src/components/v2/__tests__/run.sh"` (stage only this line's hunk with `git add -p`)

| Source (`../projects-section-source/shots/`) | Destination (`src/assets/projects/`) |
|---|---|
| `out/vittles-poster.png` | `vittles-poster.png` |
| `out/vittles-chapters.png` | `vittles-chapters.png` |
| `out/vittles-elevation.png` | `vittles-elevation.png` |
| `out/vittles-readiness.png` | `vittles-readiness.png` |
| `out/vittles-wizard.png` | `vittles-wizard.png` |
| `out/vittles-map.png` | `vittles-map.png` |
| `out/vittles-phones.png` | `vittles-phones.png` |
| `out/vittles-trip-meals.png` | `vittles-trip-meals.png` |
| `out/vittles-emails.png` | `vittles-emails.png` |
| `out/crumb-poster.png` | `crumb-poster.png` |
| `out/crumb-progression.png` | `crumb-progression.png` (still of the three layers) |
| `raw/crumb-l0.png`, `raw/crumb-l1.png`, `raw/crumb-l2.png` | same names |
| `out/crumb-diagnosis.png` | `crumb-diagnosis.png` |
| `out/crumb-cover.png` | `crumb-ecosystem.png` |
| `out/crumb-detail.png` | `crumb-dish.png` |
| `raw/lev-dashboard.png`, `raw/lev-chat-empty.png`, `raw/lev-chat-chart.png` | same names |
| `raw/vt-admin-overview.png`, `raw/vt-admin-flows.png`, `raw/vt-admin-models.png`, `raw/vt-admin-email.png` | same names |
| `out/sizer-poster.png` | `sizer-poster.png` |
| `out/sizer-trip.png`, `out/sizer-fares.png`, `out/sizer-bag.png`, `out/sizer-compat.png`, `out/sizer-guide.png` | same names |

MealTrip keeps its existing `mealtrip-*.png`.

- [ ] **Step 1: Write `assets.test.mjs`.** It bundles `src/data/projectsV2.ts` with esbuild (`--loader:.png=empty`, `bundle: true`, `write: false`) and fails with the unresolved path if any image import is missing. It also lists `src/assets/projects/*.png` and fails on any file no import in `projectsV2.ts` references, naming the file. Print `  FAIL  <message>` per failure and exit 1 if any.
- [ ] **Step 2: Write `run.sh`** in the shape of `src/experiments/cap/__tests__/run.sh`, running each `*.test.mjs` with `node` and each `*.test.ts` with `node --experimental-strip-types`, then `echo "PROJECTS SUITE PASSED"`.
- [ ] **Step 3: Run `sh src/components/v2/__tests__/run.sh`.** Expected: PASS today, because nothing is unreferenced yet.
- [ ] **Step 4: Copy the files in the table.** Run the suite. Expected: FAIL listing each new file as unreferenced. That failure is cleared in Task 2.
- [ ] **Step 5: Commit** (with the go-ahead): `git add src/components/v2/__tests__ src/assets/projects` and the `package.json` hunk; `git commit -m "Projects: test harness and board renders"`.

### Task 2: Data model

**Files:**
- Modify: `src/data/projectsV2.ts`
- Create: `src/components/v2/__tests__/data.test.ts`
- Delete: `src/assets/projects/` files left unreferenced (the suite names them; delete only those)

**Interfaces — Produces** (exported from `projectsV2.ts`):

```ts
export interface Layer { src: ImageMetadata; label: string; x: string; y: string }
export interface Figure {
  src: ImageMetadata;          // the still; for layered figures, the composed still
  caption: string;
  alt: string;
  layers?: Layer[];            // present → the "deal" stage
}
export interface Swatch { name: string; hex: `#${string}`; role: string }
export interface Specimen {
  name: string; role: 'Display' | 'Interface'; family: string; weight: 400 | 800;
  track: string; glyphColor: `#${string}`; use: string; sample: string;
  sampleStyle: 'normal' | 'italic'; sampleSize: string;
}
export interface Identity {
  bg: `#${string}`; ink: `#${string}`; muted: `#${string}`; rule: `#${string}`;
  lead: string; type: [Specimen, Specimen]; colors: Swatch[];
}
export interface CharacterPanel { src: ImageMetadata; label: string; caption: string; alt: string }
export interface Character {
  name: string; eyebrow: string; paragraphs: string[];
  liveCaption: string; liveLabel: string; panels: CharacterPanel[];
}
export interface Backstage {
  eyebrow: string; title: string; paragraphs: string[];
  hero: CharacterPanel; panels: CharacterPanel[];
}
export type Signature = 'vittles' | 'crumb' | 'sizer' | 'mealtrip';
// ProjectV2 gains:
//   coverPos: string            — CSS object-position for the open cover
//   sigAt: 'top' | 'bottom'
//   signature: Signature
//   shots: Figure[]             — replaces Shot[]
//   identity?: Identity
//   character?: Character
//   backstage?: Backstage        — Vittles' admin section
```

- [ ] **Step 1: Write `data.test.ts`** asserting:
  - `PROJECTS_V2.map(p => p.id)` deep-equals `['vittles','the-crumb','sizer','mealtrip']` and `n` is `'01'…'04'` in that order.
  - URLs and CTAs: vittles `https://getvittles.com` / `Visit getvittles.com`; the-crumb `https://thecrumb.app` / `Visit thecrumb.app`; sizer `https://sizer.phranque-y.workers.dev` / `Visit Sizer`; mealtrip `null` / `null`.
  - `identity` present on vittles, the-crumb and sizer, and not on mealtrip; each has 7 swatches, every `hex` matches `/^#[0-9a-f]{6}$/`, and the swatch hex lists equal the spec's lists exactly, in order.
  - `character` present only on the-crumb, with 3 panels labelled `Dashboard`, `Ask Lev`, `A reply`.
  - `backstage` present only on vittles: eyebrow `Running the alpha`, title `The admin`, hero labelled `Overview`, 3 panels labelled `Flows`, `Models`, `Email`.
  - No caption, alt or paragraph in `backstage` contains `@` other than `camper@example.com`.
  - vittles `coverPos === '50% 60%'` and `sigAt === 'top'`; every other project `coverPos === 'top'` and `sigAt === 'bottom'`.
  - Every figure and panel has a non-empty `caption` and `alt`; the Crumb's first figure has 3 layers labelled `Day one`, `Three loaves`, `Six loaves`.
  It imports the data through an esbuild bundle with `--loader:.png=empty` (same helper as Task 1).
- [ ] **Step 2: Run the suite.** Expected: FAIL on order.
- [ ] **Step 3: Rewrite the data.** Order and fields as above. Figures, captions, alts, cover alts, identity, character and backstage copy come verbatim from `PROJECTS`, `IDENTITY`, `LEV_SHOTS`, `ADMIN_HERO`, `ADMIN_SHOTS` and the admin section's two paragraphs in the board source. Backstage captions quote figures shown in their own screenshot ("87% less"); they describe the image, so they stay as typed text and must be re-read against the image if a capture is replaced. Layer positions: `Day one` (5%, 5.83%), `Three loaves` (23.13%, 29.17%), `Six loaves` (41.25%, 52.5%). `para`, `notes` and `stack` also come from the board, including The Crumb's shorter paragraph (approved by Frank, 2026-12-18). Remove the old `Shot` type.
- [ ] **Step 4: Run the suite and `npx tsc --noEmit`.** Expected: data PASS; tsc errors only in `CaseStudy.astro` and `CaseStudyLightbox.tsx` where `Shot` was used. Fix those two by switching to `Figure` (the lightbox uses `figure.src`, which for layered figures is the composed still).
- [ ] **Step 5: Delete the files the asset test reports as unreferenced.** Run the suite. Expected: PASS.
- [ ] **Step 6: Commit:** `Projects: Vittles first, posters, figures, palette and character data`.

### Task 3: Motion module

**Files:**
- Create: `src/components/v2/projects/motion.ts`
- Test: `src/components/v2/__tests__/motion.test.ts`

**Interfaces — Produces:**

```ts
export const EASE: string; export const EXIT: string; export const POP: string;
export type BuildKind = 'rise'|'fade'|'rule'|'wipe'|'pop'|'stamp'|'scan'|'draw';
export interface StepSpec { keyframes: Keyframe[]; duration: number; delay: number; easing: string }
export function stepFor(kind: string, d: number, base: number, speed: number, length?: number): StepSpec | null;
export function playBuild(root: ParentNode, base: number, speed: number): void;     // [data-b], [data-d], [data-t]
export function armReveals(scroller: HTMLElement, speed: number): () => void;     // [data-in="rise"|"fig"], [data-dl]; returns disconnect
export function deal(stage: HTMLElement, delay: number, speed: number): void;    // [data-l] children
export function expand(frame: HTMLElement, from: DOMRect, speed: number): Animation;
export function collapse(frame: HTMLElement, to: DOMRect, scrollTop: number, speed: number): Animation;
export function prefersCalm(): boolean;
export function onScroll(scroller: HTMLElement, frame: HTMLElement | null): void; // [data-prog] scaleX = progress; cover img translateY = min(scrollTop, vh) * 0.32; [data-par] imgs ±5%
```

The controller calls `onScroll` once per animation frame from the scroller's `scroll` event. Add to Step 1: `onScroll` on a 1000 px scroller at `scrollTop = 500` with `clientHeight = 500` sets `[data-prog]` to `scaleX(1)`, and does nothing under `prefersCalm()`.

- [ ] **Step 1: Write `motion.test.ts`** for the pure part, `stepFor`:
  - `stepFor('rise', 420, 0, 1)` → duration 780, delay 420, easing EASE, first keyframe `transform: 'translateY(105%)'`.
  - fade 620 / EASE; rule 720; wipe 640 with `clipPath: 'inset(100% 0 0 0)'` first; pop 440 / POP; stamp 360 / `cubic-bezier(0.3, 1.4, 0.5, 1)` ending `rotate(-6deg) scale(1)`; scan 1000 / `linear`; draw uses `length` for `strokeDashoffset` and EXIT.
  - `stepFor('rise', 100, -200, 1).delay === 0` (clamped); `stepFor('fade', 600, 0, 0.5)` halves duration and delay; `stepFor('nope', 0, 0, 1) === null`.
- [ ] **Step 2: Run.** Expected: FAIL, module missing.
- [ ] **Step 3: Implement `motion.ts`.** Port `build`, `arm`, `reveal`, `deal` and the frame animations from the board's component. `armReveals` hides `[data-in]` elements, observes with `rootMargin: '0px 0px -10% 0px'`, and on entry runs the board's `reveal` (figures: clip from `inset(10% 7% 10% 7%)` over 1200 ms, image from scale 1.14 over 1600 ms, caption after +320 ms; others: rise 26 px over 900 ms). It calls `deal` on `[data-stage]`, and dispatches a `lev:reveal` CustomEvent on any `[data-lev]` host with `detail.delay = d + 650 * speed`. It does nothing under `prefersCalm()`.
- [ ] **Step 4: Run the suite.** Expected: PASS.
- [ ] **Step 5: Commit:** `Projects: motion module`.

### Task 4: Dialog controller

**Files:**
- Create: `src/components/v2/projects/controller.ts`
- Modify: `src/components/v2/Projects.astro` — replace the inline script with `<script>import { initProjects } from './projects/controller'; initProjects();</script>`
- Create: `src/components/v2/__tests__/harness/index.html`, `src/components/v2/__tests__/controller.test.mjs`

**Interfaces:**
- Consumes: `motion.ts` (Task 3).
- Produces: `export function initProjects(doc?: Document): { open(id: string): Promise<void>; close(): Promise<void>; step(dir: 1 | -1): Promise<void>; isBusy(): boolean }`. Markup contract: card `a[data-case=<id>]` holding `[data-cover]`; `dialog#case-<id>` holding `[data-cs-scroll]`, `[data-frame]` (the cover), `[data-x]` (panels that fade out on close), `[data-close]`, `[data-step="1"|"-1"]`.

- [ ] **Step 1: Write the harness.** `harness/index.html` holds four cards and four dialogs using the markup contract, each dialog with a `[data-b]` element and a tall body. The test serves `__tests__/harness` and an esbuild bundle of `controller.ts` (IIFE) over a node `http` server on a free port.
- [ ] **Step 2: Write `controller.test.mjs`** (Playwright chromium) with these tests:
  - `opens with expand`: click the vittles card → `dialog#case-vittles[open]`, `location.pathname === '/work/vittles'`, the frame's running animation lasts 580 ms.
  - `every exit animates`: the close button, the Escape key, and `[data-step]` to the end then "Back to all projects" each produce a collapse or fade animation before `open` is removed, and focus returns to the card.
  - `steps wrap`: from vittles, `-1` opens mealtrip and `+1` opens the-crumb.
  - `ignores input while busy`: two clicks 50 ms apart open one dialog; Escape during the expand leaves it open; afterwards `isBusy()` is false.
  - `history follows steps`: open vittles → step → step; Back shows the-crumb; Back shows vittles; Back closes and the path is `/`.
  - `reduced motion`: with `emulateMedia({ reducedMotion: 'reduce' })`, no animation runs over 240 ms and every `[data-in]` element is visible.
- [ ] **Step 3: Run.** Expected: FAIL, controller missing.
- [ ] **Step 4: Implement `controller.ts`.** Keep the existing behaviour: `showModal`, the body lock, pushState to `/work/<id>`, popstate, backdrop click, and modified clicks left alone. Add the board's choreography: on open, `expand` from the card cover's rect, then `playBuild(dialog, 0)` and `armReveals`. On close, fade `[data-x]` over 140 ms. If scrolled past half the frame, scroll to top first, then `collapse` to the card rect, then `dialog.close()`. Intercept the dialog's `cancel` event so Escape runs the same animated close. On step, fade 220 ms, swap dialogs, `playBuild(next, -200)`, and fade the cover in from scale 1.08 over 1100 ms. One `busy` flag guards all three.
- [ ] **Step 5: Run the suite.** Expected: PASS.
- [ ] **Step 6: Commit:** `Projects: animated dialog controller`.

### Task 5: Grid and cover

**Files:**
- Modify: `src/components/v2/Projects.astro`, `src/styles/v2.css`
- Create: `src/components/v2/projects/cursor.ts`

- [ ] **Step 1: Add to `controller.test.mjs`:** `custom cursor` — hovering a card with a fine pointer shows `[data-cursor]` following the pointer; with `(any-pointer: coarse)` emulated it never shows.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Grid `grid-cols-2` above `lg`, one column below. Cover `aspect-4/3`, `object-position` from `p.coverPos`, hover scale 1.035 over 1300 ms (`ease-editorial`). The cursor is a 72 px disc reading "View" that follows the pointer inside a card's cover only, hidden for coarse pointers and under reduced motion. Copy the hover / recede styles from the board's `.well` rules.
- [ ] **Step 4: Run the suite and tsc.** Expected: PASS.
- [ ] **Step 5: Commit:** `Projects: two-column grid, posters, cursor`.

### Task 6: Case study page

**Files:**
- Modify: `src/components/v2/CaseStudy.astro`, `src/pages/work/[id].astro`
- Create: `src/components/v2/projects/SignaturePanel.tsx`, `src/components/v2/projects/IdentityPlate.tsx`, `src/components/v2/projects/VisitLink.tsx`
- Create: `src/components/v2/__tests__/render.test.tsx` (bundled by esbuild like `src/experiments/chatbots/__tests__/run.sh`)

**Interfaces:**
- `SignaturePanel({ signature: Signature; at: 'top' | 'bottom' })` — the board's four `.sig` panels, keeping their `data-b` / `data-d` attributes and copy exactly.
- `IdentityPlate({ identity: Identity })` — the board's Palette & type section.
- `VisitLink({ url: string; cta: string; tone: 'on-dark' | 'on-light' })`.

- [ ] **Step 1: Write `render.test.tsx`** using `renderToStaticMarkup`:
  - each signature renders. Crumb lists `Crust`, `Alveoli`, `Cell walls`, `Air pockets`, `Verdict ready`. Vittles lists `Group essentials` with four `Peanut butter` rows and `Coffee`. MealTrip has `Stopped before launch`. Every animated child carries `data-b`.
  - `IdentityPlate` for each identity renders 2 specimens and 7 swatches, and each swatch's `background` equals its hex.
  - `VisitLink` has `target="_blank"`, `rel="noopener"` and the text ` (opens in a new tab)`.
  - `narrow layout`: the CSS for `.idc` contains `grid-template-columns:repeat(2` inside `@media (max-width:860px)`, and `.sig` is `display:none` under 900 px (read from `v2.css`).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Build the components and restructure `CaseStudy.astro`** to the board's order:
  1. Full-bleed cover `[data-frame]`.
  2. Name panel `[data-x][data-b="wipe"]` with number, year, status, title, rule, tag, and `VisitLink on-dark`.
  3. `SignaturePanel`.
  4. Intro grid: para, notes, stack, `VisitLink on-light`.
  5. Figures: layered figures render a `[data-stage]` of `[data-l]` windows, with the composed still as the `<noscript>` and lightbox source.
  6. Backstage section (Vittles): eyebrow and title grid like the character section, a 16:9 hero on `#111f1b` with 4% padding and `object-fit: contain`, then three 16:10 panels with `object-fit: cover; object-position: left top`, border `#2c4436`. Panels stack to one column under 860 px.
  7. `IdentityPlate`.
  8. Character section.
  9. Previous / next and "Back to all projects" with `VisitLink`.

  In the dialog, previous / next are `button[data-step]`. On `/work/<id>` they are links to the neighbouring routes, and "All projects" links to `/#projects`. Load Fraunces, Inter and Manrope only where a plate is rendered (`<link rel="stylesheet">` in the case-study head).
- [ ] **Step 4: Run the suite and tsc.** Expected: PASS.
- [ ] **Step 5: Commit:** `Projects: case study layout, signatures, palette and type, visit links`.

### Task 7: Lev

**Files:**
- Create: `src/components/v2/lev/` — copy `../projects-section-source/lev/src/` (`lib/lev-3d/*`, `components/lev-3d/*`, `mount.ts`), changing only imports from `@/` to relative paths
- Create: `src/components/v2/lev/gate.ts`, `src/components/v2/lev/host.ts`, `src/assets/projects/lev-still.png`
- Modify: `CaseStudy.astro` (character section host)
- Test: `src/components/v2/__tests__/lev.test.ts`, additions to `controller.test.mjs`

**Interfaces:**
- `export function levMode(env: { wide: boolean; fine: boolean; reduced: boolean; webgl2: boolean }): '3d' | 'still'`
- `host.ts`: `export function watchLev(host: HTMLElement): () => void`. It listens for `lev:reveal`, checks `levMode`, then `await import('./mount')` and calls `mount(host, { dropAfter: detail.delay })`. It returns a dispose function that the controller calls on close and on every step.

- [ ] **Step 1: Write the tests.**
  - `lev.test.ts`: `levMode` returns `'3d'` only for all-true input and `'still'` for each single false.
  - `lev.test.ts`: no file outside `src/components/v2/lev/` imports `three` or `./mount` statically (grep the import lines).
  - `controller.test.mjs` `one canvas after ten laps`: step forward 40 times. `document.querySelectorAll('canvas').length` is at most 1 throughout and 0 after close.
  - `controller.test.mjs` `no three under reduced motion`: no request URL contains `three` and the still `<img>` is visible.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Render `lev-still.png` once from `mount(host, { calm: true })` with Playwright, save it, and use it as the still image. Check that three 0.184 runs the bread code; if it doesn't, pin the version the code needs and say so in the commit. Add an attribution line at the top of `mount.ts` naming the bread source paths.
- [ ] **Step 4: Run the suite and tsc.** Expected: PASS.
- [ ] **Step 5: Commit:** `Projects: Lev, live on The Crumb`.

### Task 8: Sizer after its redesign

The redesigned app was captured on 2026-12-18 from a local build and composed on the board; Sizer's identity plate is in the board's `IDENTITY.sizer`. This task checks the live site matches before shipping.

- [ ] **Step 1:** Once the redesign is deployed, open `https://sizer.phranque-y.workers.dev` and confirm the home hero, `/check/`, `/bags/calpak-luka/` and `/guide/` match the captures. If they differ, re-run `shots/sizer-cap.cjs` and `sizer-cap2.cjs` against the live URL and recompose with `compose.cjs '^sizer-'`.
- [ ] **Step 2:** Confirm the para's figures against the live guide ("17 distinct cabin envelopes across 83 airlines, from 40 × 30 × 20 … to 56 × 45 × 25"). If the guide's numbers change, change the para to match.
- [ ] **Step 3:** Run the suite (the asset test catches the old `sizer-cover`, `sizer-pair` and `sizer-detail` if anything still references them, and they are deleted).
- [ ] **Step 4: Commit:** `Projects: Sizer after its redesign`.
