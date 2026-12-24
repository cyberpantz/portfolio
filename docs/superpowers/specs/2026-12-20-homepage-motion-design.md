# Homepage motion: a page build and section entrances

## Intent

The homepage arrives with care: a short build on load, then each section
entering as it scrolls into view. One motion language throughout, varied by
direction and rhythm, so it reads as control rather than decoration. The
reader is judging craft; nothing should slow them down or repeat itself.

## Goals, non-goals, anti-goals

- Goal: a page build for the Opening, and a section-specific entrance for
  every other homepage section, all from one small vocabulary.
- Non-goal: case studies, the explorations index, the hire page. Their
  motion stays as it is.
- Anti-goals: motion that replays when scrolling back up; motion tied to
  scroll position; anything that delays reading by more than about a second;
  layout shift; a page that is blank or half-drawn without JS or under
  reduced motion.

## Approaches

1. **Play once on arrival (chosen).** Extend the existing
   IntersectionObserver; each block names its entrance; it plays once and
   rests. The page build uses the same moves, sequenced with the Web
   Animations API. No dependency.
2. Scroll-linked (`animation-timeline: view()`): scrubs and replays, reads as
   a gimmick, patchy in Firefox. Rejected.
3. A motion library (GSAP, Motion): a runtime for effects CSS already does.
   Rejected.

## The vocabulary

One easing (`--ease-editorial`), short distances, transform/opacity/clip only.

| Move | What it does | Duration |
|------|--------------|----------|
| **wipe** | Revealed left to right by a clip, rule and text together | 700ms |
| **unmask** | Rises from behind its own baseline (clip from below plus a 0.35em lift) | 900ms |
| **rise** | Fades up 14px | 700ms |
| **stagger** | Children of a group start 70ms apart, capped at eight | — |

## Section by section

- **Page build (Opening), on load, about 1.3 s end to end:**
  1. The eyebrow rises.
  2. At 120ms the headline unmasks.
  3. At 500ms the rule under it wipes.
  4. At 620ms the standfirst rises.
  5. From 700ms the meta rows wipe one after another, ending on Status.

  The build plays once per tab session. A reload in the same tab, or a
  return from a case study, shows the page at rest.
- **Every section head:** the number, label and ink rule wipe in together. This
  is the shared signature.
- **About:** the paragraphs rise one after another. The pull quote unmasks
  slower, at 1100ms, and last.
- **Projects:** the standfirst rises, then the cards rise in reading order.
- **Experience:** the role rows wipe in top to bottom. The open role's details
  rise after its row.
- **Explorations:** the cards rise on a diagonal, column plus row.
- **Contact:** the heading unmasks, then the form and links rise.

## Constraints

- With reduced motion or no JS, the page renders complete and still, exactly
  as it does now.
- Anything already on screen when the page loads, other than the Opening
  build, is shown at rest. Example: landing mid-page from an anchor.
- Each entrance plays at most once per page view.
- Hover effects, the cover cursor and the case-study dialog are unaffected.
  Opening a case study is never delayed by an entrance still running.
- It works in light and dark.
- It works whatever the copy says. Frank is rewriting the headline and About,
  so no move depends on line count or text length.

## Left to the builder

How each move is attached (data attributes on the existing `reveal` blocks),
how rules become wipeable where they are borders today, and the suite checks:
end states are fully visible, reduced motion and no-JS show everything at
once, and nothing replays on scroll back.
