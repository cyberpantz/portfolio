# Homepage Sky Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the Starlight Sky behind the homepage with a star toggle in the masthead.

**Architecture:** `src/components/v2/sky/sky.ts` owns the canvas and the toggle; the
masthead renders a hidden `#sky-btn` that only the sky module unhides, so pages
without a sky never show it. The spike's `bg/` folder, switch and CSS are removed.

**Tech Stack:** Astro, TypeScript, Canvas 2D, Playwright for the suite.

**Spec:** `docs/superpowers/specs/2026-12-22-homepage-sky-design.md`

## Global Constraints
- Comments only for constraints and non-obvious "must nots" (CLAUDE.md).
- `localStorage` key `fy-sky`, values `on` | `off`; default on.
- Accessible names: "Hide the night sky" / "Show the night sky".
- Verify with `npx tsc --noEmit` and the site suite files.

## Review Focus
1. Storage unavailable (private mode): toggle still works for the visit.
2. Theme switch while the sky is off: nothing redraws.
3. Turning the sky back on after a hidden tab: one loop, not two.
4. Reduced motion plus toggle: off clears, on draws one frame.
5. Resize while off: canvas stays blank.

---

### Task 1: Sky module with its toggle

**Files:**
- Create: `src/components/v2/sky/sky.ts` (spike's `bg/sky.ts` + `bg/shared.ts` merged)
- Create: `src/components/v2/__tests__/sky.test.mjs`
- Delete: `src/components/v2/bg/`

**Interfaces:**
- Produces: `startSky(canvas: HTMLCanvasElement, button: HTMLButtonElement | null): void`

- [ ] **Step 1: Write the failing tests** — bundle `sky.ts` with esbuild, load it in chromium
  with a canvas and a hidden `#sky-btn`, `requestAnimationFrame` wrapped to count frames:
  - `the toggle hides the sky and remembers it`: button unhidden; click → canvas has no
    painted pixels, frames stop, `localStorage['fy-sky'] === 'off'`, label "Show the night
    sky", `aria-pressed="false"`; reload with `off` stored → blank, no frames.
  - `a hidden tab stops the sky, and showing it again runs one loop`: frames stop while
    hidden; after visible, frame rate matches a single loop.
  - `reduced motion draws one still sky`: stars painted, no frames requested after start.
  - `with storage blocked the toggle still works`.
- [ ] **Step 2: Run** `node src/components/v2/__tests__/sky.test.mjs` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement `startSky`.** Same constants as the spike. Off = stop loop, clear
  canvas, ignore theme/resize/scroll redraws.
- [ ] **Step 4: Run** the test — Expected: all ok.

### Task 2: Wire the homepage and masthead

**Files:**
- Modify: `src/components/v2/Masthead.astro` (hidden `#sky-btn` before `#theme-btn`, star icon)
- Modify: `src/styles/v2.css` (drop `.bg-switch`; star icon hover)
- Modify: `src/pages/index.astro` (canvas id `sky`, call `startSky`)
- Modify: `src/components/v2/__tests__/masthead.test.mjs`

- [ ] **Step 1: Failing test** in masthead suite: `the sky button is hidden on a page without a sky`.
- [ ] **Step 2: Implement**, run masthead, page, entrances, sky suites and `npx tsc --noEmit`.
- [ ] **Step 3: Check in the browser** both themes, toggle, reload.
