# Pattern Match polish — design

## Intent
Pattern Match is over a year old. Keep the game exactly as it plays, but make
the sound punchier, the look more polished, and winning an event. Clean,
minimal, editorial — visual impact only where it counts.

## Goals
- Notes that sound like an instrument, not a test tone.
- A lit pad is the loudest thing on screen.
- Winning is a full-screen takeover, scaled by difficulty.
- Losing tells you what went wrong.

## Non-goals
- No change to rules, round counts, speeds, shapes, colours, or start-screen layout.
- No change to the shared `src/lib/audio/toneGenerator.ts` (Kitchen Dodgeball uses it).
- No new test suite (explorations are checked by eye).

## Anti-goals
- Arcade noise: neon, glow everywhere, emoji, icon-library trophies.
- A celebration that blocks replaying for long.

## Approaches
- **Chosen:** existing stack — React, framer-motion, `canvas-confetti`
  (`shapeFromPath` for the six glyphs), hand-written Web Audio in
  `src/experiments/simon/voice.ts`. No new dependencies.
- Rejected: Tone.js — weight for six notes and a chord.
- Rejected: keeping end screens in `SimonSaysGame.tsx` — the wrapper unmounts
  the game on win, which is why the current confetti never shows.

## Design
1. **Voice** (`simon/voice.ts`): pentatonic C4 D4 E4 G4 A4 C5, one per pad.
   Each note: two detuned oscillators (triangle + sine), fast attack, low-pass
   filter envelope closing over the decay, shared short convolution reverb
   (generated impulse). Wrong press: low thud (pitched-down sine + noise burst).
   Win: fast run of the sequence, then a chord on the pad notes; Insane adds a
   sub-bass note. Respects `getVolumeEnabled()`; resumes context on gesture.
2. **Pads:** lit pad fills with its hue (strong tint + glyph at full opacity,
   scaled up), fading out over the note's decay. During playback the unlit pads
   dim; no `opacity-60` disabled look.
3. **Progress:** a row of slots under the board, one per note in the current
   sequence, filling with the tapped glyph. Round counter in the serif face,
   "3 / 8".
4. **Win takeover:** fixed full-viewport black layer. Beat of black, then the
   sequence glyphs appear large in one row one at a time in step with the run,
   chord, "Cleared." in the serif display size, shape confetti, then results
   (difficulty, Play again, Change difficulty).
   - Easy: ~2 s, one chord, light confetti.
   - Hard: longer run, fuller chord, more confetti.
   - Insane: bass under the chord, glyphs settle into a final arrangement,
     two waves of confetti.
5. **Loss:** the sequence row with the wrong slot marked — "You played ▲, it
   was ●" (glyphs, with spoken names for screen readers) — then Try again.
6. **Fixes:** playback runs with sound off; reduced motion keeps type and sound,
   drops movement and confetti; one button style across screens; old Frown /
   Crown / purple / red styles removed. `SimonSaysGame.tsx` becomes a thin shell.

## Left to the builder
Exact timings, gain levels, reverb length, glyph sizes in the takeover, confetti
counts — tune by ear and eye.

## Verification
`npx tsc --noEmit`, then play Easy, Hard, Insane and a loss in the browser, with
sound on and off.

## Added after review
- Start screen builds in order: glyphs light one by one, title rises from a
  mask, difficulty boxes draw their borders, then their contents.
- "Select difficulty" removed; box borders fainter until hover; quit is a
  text link.
- Glyph row plays two silent-until-unlocked demo sequences after the build,
  and on hover previews a sequence of that difficulty's length.
- Audio unlocks on the first click or key anywhere on the page.
- Round counter in mono ("ROUND 2 / 5"); each round opens with a short mono
  round card ("ROUND 2", accent rule, "3 NOTES") over the faded board.
