# Homepage Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A page build for the Opening and one entrance per homepage section, from a four-move vocabulary, each played once.

**Architecture:** Blocks name their entrance with `data-enter="wipe|unmask|rise"`, optionally staggered by a `data-stagger` parent. A small module arms the page (`<html data-anim>`), watches blocks with an IntersectionObserver and sets `data-in` once. CSS transitions do the motion, with per-element delay `--d` and duration `--dur`. The page build is the same mechanism with fixed delays, armed once per tab session.

**Tech Stack:** Astro, Tailwind 4, plain TypeScript, CSS transitions. Tests: Astro container API, Playwright, the existing suite runner.

**Spec:** `docs/superpowers/specs/2026-12-20-homepage-motion-design.md`

## Global Constraints

- One easing: `var(--ease-editorial)`. Only `opacity`, `translate` and `clip-path` animate. Never `transform`, because cards and the cursor own it.
- Durations: wipe 700ms, unmask 900ms, rise 700ms. Stagger 70ms per child, capped at eight children, so the last starts at 490ms.
- Distances: rise 14px; unmask lifts 0.35em.
- Page build delays: eyebrow 0, headline 120ms, rule 500ms, standfirst 620ms, meta rows from 700ms at 70ms each.
- The page build plays once per tab session (`sessionStorage` key `fy-build`).
- Reduced motion or no JS: nothing is hidden and nothing moves.
- On screen at load, outside the Opening: shown at rest, with no transition.
- Each entrance plays at most once per page view.
- No layout shift: element boxes are identical before and after.
- A project card click finishes every running entrance at once.
- No copy changes. No move may depend on text length or line count.
- pnpm only. Commit to `main` locally, never push. Never commit `docs/superpowers/` or `scripts/decode-secret-message.ts`.
- Verification: `npx tsc --noEmit` and `sh src/components/v2/__tests__/run.sh` printing `PROJECTS SUITE PASSED`.

## Review Focus

1. Printing the page: every block visible. Pinned in Task 1.
2. Clicking a nav link that smooth-scrolls past several sections: each passed section ends visible, and nothing is left hidden. Pinned in Task 3.
3. A card clicked mid-entrance: the dialog opens normally, and the card's recede still works afterwards. Pinned in Task 3.
4. A reload in the same tab, scrolled to the top: Opening at rest with no flash of the hidden state. Pinned in Task 2.
5. Landing on `/#work`: Experience visible at rest immediately. Pinned in Task 1.

---

### Task 1: The entrance engine and its vocabulary

**Files:**
- Create: `src/components/v2/entrances.ts`
- Modify: `src/styles/v2.css` (the reveal block near line 403)
- Modify: `src/pages/index.astro`: replace the inline reveal script with an inline bootstrap that imports `entrances.ts`
- Modify: every homepage `class="reveal"` block in `src/components/v2/*.astro`: becomes `data-enter="rise"` (the visual baseline, refined in Task 3)
- Test: `src/components/v2/__tests__/entrances.test.mjs`

`hire.astro` and `explorations/index.astro` keep `.reveal` and its CSS untouched.

**Interfaces:**
- Produces: `initEntrances(doc?: Document): () => void` (a teardown function). Sets `data-anim` on `<html>` unless reduced motion is on or IntersectionObserver is missing. Applies stagger delays. Sets `data-in` on each `[data-enter]` once it intersects. Exposes `finishEntrances(doc?: Document): void`, which sets `data-in` on all of them.
- Produces: stagger contract. For a `[data-stagger]` element, its direct `[data-enter]` children get `--d: min(i,7)*70ms`. `data-stagger="diagonal"` uses `(col+row)*70ms`, capped at 490ms, where col and row come from distinct `offsetLeft` and `offsetTop` values.
- Produces: CSS contract. Each move has its own start state under `:root[data-anim] [data-enter=…]:not([data-in])`:
  - wipe: `clip-path: inset(-1em 100% -1em -1em)`;
  - unmask: `clip-path: inset(100% -1em -1em -1em)` plus `translate: 0 0.35em`;
  - rise: `opacity: 0` plus `translate: 0 14px`.

  The rest state for wipe and unmask is `clip-path: inset(-1em)`. Transitions use `var(--dur)` and `var(--d, 0ms)`. `[data-still]` sets `transition: none`.

- [ ] **Step 1: Write the failing test.** Model the harness on `page.test.mjs`: Astro container, compiled CSS from `/src/styles/v2.css?inline`, and esbuild bundles served over HTTP.
  1. Render Opening, About, Projects, Work, Explorations and Colophon, plus a bootstrap that calls `initEntrances()`.
  2. Assert that every `[data-enter]` value is one of `wipe`, `unmask` or `rise`.
  3. **at rest after scrolling:** scroll through the whole page and wait 1.5s. Every `[data-enter]` has `data-in`, computed opacity `1`, translate `none` or `0px`, and clip-path either `none` or `inset(-1em)`.
  4. **never replays:** a MutationObserver records zero removals of `data-in` across scrolling down, up and down again.
  5. **no layout shift:** each element's `offsetTop` and `offsetLeft` are equal before arming and at rest.
  6. **reduced motion** (`reducedMotion: 'reduce'`): no `data-anim`, and every block has opacity 1 at t=0.
  7. **no JS** (`javaScriptEnabled: false`): every block has opacity 1.
  8. **print** (`page.emulateMedia({ media: 'print' })` while armed and unscrolled): every block has opacity 1 and clip-path none.
  9. **landing mid-page:** `goto('/#work')`. At the first evaluate, the Work rows have `data-in` and `data-still`, and opacity 1.
  10. **stagger:** a `data-stagger` list of 10 gives delays 0, 70, … 490, 490, 490. A 3×2 diagonal grid gives 0, 70, 140 / 70, 140, 210.
- [ ] **Step 2: Run it.** `node src/components/v2/__tests__/entrances.test.mjs`. Expected: FAIL, because `entrances.ts` doesn't exist yet.
- [ ] **Step 3: Implement** `initEntrances` and `finishEntrances`, the CSS vocabulary, and a print rule that shows everything. Then switch the homepage blocks to `data-enter="rise"`. On screen at load means `top < innerHeight * 0.92`, the same rule as today. Those blocks get `data-in` and `data-still`, synchronously, before first paint.
- [ ] **Step 4: Run it and the suite.** The test prints `entrances ok`. `run.sh` prints `PROJECTS SUITE PASSED`, and `tsc` is clean.
- [ ] **Step 5: Commit.** "Homepage: entrances named per block, played once, from one vocabulary"

### Task 2: The page build

**Files:**
- Modify: `src/components/v2/Opening.astro`. Move the meta grid's `border-t` onto its own `<span data-enter="wipe" class="block h-px bg-rule">` above the grid, so the rule wipes without clipping the standfirst. Give the eyebrow, headline, rule, standfirst and each meta row their move and their `--d` from Global Constraints. Use `--dur` only where it differs from the default.
- Modify: `src/components/v2/entrances.ts`. Opening blocks (`[data-build]` on the section) are exempt from the on-screen-at-load rule. On first load in a session, they get `data-in` on the next animation frame, so their transitions run, and the session key is written. Later loads give them `data-in` and `data-still` before first paint.
- Test: `entrances.test.mjs`

**Interfaces:**
- Consumes: Task 1's contracts.
- Produces: a `data-build` attribute on the Opening section.

- [ ] **Step 1: Write the failing tests.**
  - **page build runs:** at 60ms after load, the headline's computed clip-path is not the rest value. At 1500ms every Opening block is at rest. The meta rows' `--d` values are 700, 770, 840 and 910ms.
  - **page build once:** reload in the same context, and at the first evaluate every Opening block has `data-still` and opacity 1. A new context runs it again.
  - **no flash on reload:** sample the headline's opacity in a `requestAnimationFrame` before first paint, via `addInitScript`. It is never below 1.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** as listed under Files.
- [ ] **Step 4: Run** the test and the suite, and `tsc`.
- [ ] **Step 5: Commit.** "Homepage: the Opening builds once per visit"

### Task 3: Section entrances

**Files:**
- Modify: `SectionHead.astro` and the Contact label in `Colophon.astro`: `data-enter="wipe"`, so the rule, number and label wipe together.
- Modify: `About.astro`:
  - the paragraphs column gets `data-stagger`, with each paragraph `rise`;
  - the pull quote is `unmask` with `--dur:1100ms` and `--d:280ms`;
  - the rest of the aside rises after it.
- Modify: `Projects.astro`:
  - the standfirst rises;
  - the grid gets `data-stagger`, and each card rises.

  The entrance must not sit on `a[data-case]` itself, because that element owns the opacity and transform transitions for `data-recede`. Put it on a wrapper or an inner element, keeping the grid placement intact.
- Modify: `Work.astro`:
  - the list gets `data-stagger`, and each `details.job` wipes;
  - the open role's body rises with `--d` 300ms after its row;
  - the "Other roles" line rises last.
- Modify: `Explorations.astro`: the standfirst rises, and the grid gets `data-stagger="diagonal"` with each cell rising.
- Modify: `Colophon.astro`: the heading unmasks, and the form, the links and the CV row rise in order.
- Modify: `src/components/v2/projects/controller.ts`: call `finishEntrances()` at the start of opening a case study.
- Test: `entrances.test.mjs`, `controller.test.mjs` and `page.test.mjs` unchanged and passing.

**Interfaces:**
- Consumes: `finishEntrances` and the stagger contract from Task 1.

- [ ] **Step 1: Write the failing tests.**
  - **each section has its move:** every section head's block is `wipe`; the About quote and the Contact heading are `unmask`; Work's rows are `wipe` under a `data-stagger`; Explorations' grid is `diagonal`.
  - **nav jump:** click the Explorations nav link, wait for scrolling to settle plus 1s, then scroll the whole page. Every block is at rest.
  - **card mid-entrance:** scroll Projects into view, click the first card within 100ms, and wait until idle. The dialog is open and every `[data-enter]` has `data-in`. Close it, open another, and the first card's `data-recede` transition still runs: its `getAnimations()` or its computed opacity changes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** as listed under Files.
- [ ] **Step 4: Run** the test, the suite and `tsc`. Then check in a browser at 1280 and 390 wide, light and dark.
- [ ] **Step 5: Commit.** "Homepage: each section enters in its own rhythm"
