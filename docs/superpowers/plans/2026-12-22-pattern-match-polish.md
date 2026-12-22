# Pattern Match Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Punchier sound, stronger pad states, a difficulty-scaled full-screen win, and an informative loss — rules unchanged.

**Architecture:** A new Web Audio voice module owns all Pattern Match sound. `SimonSays.tsx` owns every screen (play, win takeover, loss); `SimonSaysGame.tsx` becomes a thin shell. New presentational pieces live in `src/experiments/simon/`.

**Tech Stack:** React, framer-motion, canvas-confetti (`shapeFromPath`), Web Audio, Tailwind tokens from `src/styles`.

**Spec:** `docs/superpowers/specs/2026-12-22-pattern-match-polish-design.md`

## Global Constraints
- No change to rules: rounds 3 / 5 / 8, sequence length `round + 1`, speeds from `getSequenceSpeed`, six shapes and `PAD_COLORS`.
- Do not modify `src/lib/audio/toneGenerator.ts` (Kitchen Dodgeball depends on it).
- No new dependencies. No new test suites (experiments are checked by eye).
- All sound gated on `getVolumeEnabled()`; game flow must never depend on sound.
- `useReducedMotion()` true → no movement, no confetti; type and sound stay.
- Comments per CLAUDE.md: constraints only, no history.
- Commits only when the user asks; never chain commit and push.

## Review Focus
- Sound off: sequence still plays visually and the turn advances.
- Quit / Play again mid-sequence or mid-takeover: pending timeouts must be cleared (no ghost highlights, no state set after unmount).
- Rapid taps during the 280 ms highlight: a correct fast tap must not be swallowed or mis-scored.
- Repeated pad in sequence (e.g. ●●): playback must visibly blink between the two.
- Mobile width: takeover row of 9 glyphs must fit at 375 px.

Each is checked in Task 5's browser pass.

---

### Task 1: Voice module

**Files:**
- Create: `src/experiments/simon/voice.ts`

**Interfaces:**
- Produces:
  - `unlockVoice(): void` — create/resume AudioContext; call inside a gesture.
  - `playPad(index: number, opts?: { duration?: number; velocity?: number }): number` — returns note length in ms (used to time the visual fade).
  - `playWrong(): void`
  - `playWinRun(sequence: number[], level: 1 | 2 | 3, onStep: (i: number) => void): number` — schedules the run (step ≈ 110 ms) then the chord; calls `onStep(i)` in sync with each note (via setTimeout from the schedule, also when muted); returns total ms until the chord has rung out.
  - `PAD_NOTES: number[]` — Hz for C4 D4 E4 G4 A4 C5.

- [ ] **Step 1:** Implement. One shared context, master gain → dry + convolver (impulse generated: 1.2 s decaying noise) at ~0.18 wet. Pad note: triangle + sine detuned +6 cents, attack 4 ms, low-pass from 4 kHz to 600 Hz over the decay, decay ~0.9 s. Wrong: sine 90→45 Hz over 0.25 s plus 40 ms filtered noise burst. Chord: all distinct pad notes in the sequence (level 1: root + fifth only; level 2: full; level 3: full + C2 sub at 65.41 Hz, longer tail). Every function returns early on `!getVolumeEnabled()` except that `playWinRun` still fires `onStep` and returns its duration.
- [ ] **Step 2:** `npx tsc --noEmit` — no new errors.

### Task 2: Pads, progress slots, sound-off fix

**Files:**
- Modify: `src/experiments/SimonSays.tsx` (play screen, `playSimonSequence`, `handleCardClick`, `startGame`)
- Create: `src/experiments/simon/SequenceSlots.tsx`

**Interfaces:**
- Consumes: Task 1 `unlockVoice`, `playPad`, `playWrong`.
- Produces: `SequenceSlots({ sequence, entered, wrongAt? }: { sequence: number[]; entered: number[]; wrongAt?: number })` — reused by Tasks 3 and 4.

- [ ] **Step 1:** Remove the `getVolumeEnabled()` early return from `playSimonSequence`; swap `playNote` for `playPad`, `resumeAudioContext` for `unlockVoice`. Keep every timeout id in a `useRef<number[]>` and clear them on unmount and on quit/restart.
- [ ] **Step 2:** Lit pad: background `${hue}` at ~30% with a fade to transparent over the note length, glyph scale 1.15 and full opacity. While `gamePhase !== 'player-turn'`, unlit pads go to opacity 0.35; drop `opacity-60` and `cursor-not-allowed` look (keep `disabled`). Keep the rings, skip under reduced motion.
- [ ] **Step 3:** `SequenceSlots`: one 1px-ruled square per note, filled with the entered `PadGlyph` (size 18); `wrongAt` slot drawn in the entered glyph with a strike rule. Render under the board during play. Header: round as serif `3 / 8` (`font-serif`, ~40px) left, phase label right.
- [ ] **Step 4:** Unify buttons: one `btn` class string (mono 11px, `border-rule-strong`, accent variant) used everywhere in the file; quit uses it.
- [ ] **Step 5:** `npx tsc --noEmit`; play a round with sound on and with sound off.

### Task 3: Win takeover

**Files:**
- Create: `src/experiments/simon/WinTakeover.tsx`, `src/experiments/simon/shapeConfetti.ts`
- Modify: `src/experiments/SimonSays.tsx` (victory branch; remove Crown/Sparkles/PartyPopper and old confetti effect)

**Interfaces:**
- Consumes: Task 1 `playWinRun`; Task 2 `SequenceSlots` not needed here.
- Produces:
  - `WinTakeover({ sequence, difficulty, onPlayAgain, onChangeDifficulty }: { sequence: number[]; difficulty: Difficulty; onPlayAgain(): void; onChangeDifficulty(): void })`
  - `fireShapeConfetti(level: 1 | 2 | 3): () => void` — returns cleanup.

- [ ] **Step 1:** `shapeConfetti.ts`: build six `confetti.shapeFromPath` shapes from the glyph paths in `glyphs.tsx` (export the path strings from there; ring as a thick-stroke approximation path), each fired in its own `PAD_COLORS` hue. Counts: level 1 ≈ 80, level 2 ≈ 160, level 3 two waves ≈ 160 + 220 at +900 ms. Own canvas, `pointer-events:none`, removed on cleanup.
- [ ] **Step 2:** `WinTakeover`: `fixed inset-0 z-[60] bg-ink` portal to `document.body`. Timeline: 400 ms black → glyphs appear in one centred row (size `clamp(28px, 7vw, 96px)`, wraps cleanly at 375 px) lit one by one via `playWinRun`'s `onStep` → on chord, "Cleared." in serif `clamp(56px,10vw,140px)` → confetti → after run ends + 600 ms, results line (`Insane · 9-note sequence`) and two buttons. Level 3 only: after the chord the glyph row re-sets as a 3×3 grid with a spring. Esc or either button exits. Reduced motion: everything appears at once, no confetti.
- [ ] **Step 3:** Victory branch renders `WinTakeover` with the final `simonSequence`; `onWin` still called.
- [ ] **Step 4:** `npx tsc --noEmit`.

### Task 4: Loss screen and thin wrapper

**Files:**
- Modify: `src/experiments/SimonSays.tsx` (game-over branch; store the wrong tap)
- Modify: `src/components/games/SimonSaysGame.tsx`

**Interfaces:**
- Consumes: Task 2 `SequenceSlots`, `PAD_NAMES`.

- [ ] **Step 1:** On a wrong tap, store `{ expected, played, at }`; call `playWrong()`. Game-over branch: serif headline "Not quite." , `SequenceSlots` of the round with `wrongAt`, a line "You played <glyph>, it was <glyph>." with `aria-label` "You played Triangle, it was Circle.", round reached in mono, buttons Try again / Change difficulty. Remove Frown and red/purple classes.
- [ ] **Step 2:** `SimonSaysGame.tsx`: drop its win/lose screens; render `SimonSays` with `onCancel` only (`onWin` no-op).
- [ ] **Step 3:** `npx tsc --noEmit`.

### Task 5: Browser pass

- [ ] **Step 1:** `pnpm dev`, open `/explorations/pattern-match`. Play Easy, Hard, Insane to a win and one loss, each once with sound off. Check every Review Focus line, plus a 375 px width and reduced motion (DevTools emulation).
- [ ] **Step 2:** Fix what turns up; `npx tsc --noEmit` clean. Report to user; commit only on request.
