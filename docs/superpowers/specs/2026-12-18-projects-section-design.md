# Projects section: design

**Status:** approved on the board, 2026-12-18
**Reference build:** the "4 · Hybrid" artboard on the design canvas
(claude.ai artifact `e1f9d2be-9aad-482d-b08f-38cfbe25c2e4`, version `1797634356-e5d0`).
Its source, with every capture and render script, is in
`../projects-section-source/` (next to this repo): `board/project/Hybrid.dc.html`,
`shots/` (raw captures, `compose.cjs`, rendered `out/*.png`), `lev/` (the Lev
bundle and its entry).

## Intent

The homepage Projects section should show four products as products, each in
its own look, and open each into a full-screen case study with considered
motion. A visitor should be able to see what each thing is, how it was made,
and go and use it.

## Goals

- A 2 × 2 grid, in this order: **Vittles, The Crumb, Sizer, MealTrip**, numbered
  01–04. Hover lifts the cover (scale 1.035 over 1.3 s) and shows the custom
  cursor.
- Clicking a card expands its cover to full screen in about 0.8 s, then plays a
  build: the black name panel wipes in, its contents rise and fade, and the
  project's signature panel plays its own moment.
- Ways out: "All projects" and "Esc" fixed at the top, Escape, previous / next
  project at the end, and "Back to all projects". Every exit plays the same
  closing animation. Previous / next wraps.
- Inside a case study: intro paragraph, notes, stack, a link to the live
  product, then figures that reveal on scroll (rise, fade, the Crumb "deal").
- Each cover is a poster in the product's own type and colour:
  - Vittles: the night photo of the lit tent, "Eat well. / Go far. /
    Together." in Manrope 800, "Together." in sage `#b4d49c`. Framed at
    `object-position: 50% 60%` when open. Signature panel top-right.
  - The Crumb: the cut raisin loaf, "This is a well-fermented, well-executed
    loaf." in Fraunces italic, label in wheat `#d9b382`.
  - Sizer: the app's own hero art (a graphite carry-on in a brushed-metal
    sizing frame, marked 21.7 × 13.8 in) on its beige ground, with "Measure
    twice. / Fly once." in Instrument Sans 400 and the label in the logo's
    rust `#a44e32`. Figures: the trip checker answering "Tight"; the same trip
    on easyJet Basic ("No cabin bag") beside Plus ("Tight"); the bag in 3D
    inside Lufthansa's frame; the airline compatibility list; the guide's
    three bags drawn to scale.
  - MealTrip: the current composed screen.
- **Visit the project:** a link in the name panel, under the stack, and beside
  "Back to all projects". Vittles → `https://getvittles.com` ("Visit
  getvittles.com"), The Crumb → `https://thecrumb.app` ("Visit thecrumb.app"),
  Sizer → `https://sizer.phranque-y.workers.dev` ("Visit Sizer"). MealTrip has
  none. Opens in a new tab and says so to screen readers.
- **Palette & type** (Vittles, The Crumb and Sizer): a lead paragraph, then a
  plate in the product's own ground with two type specimens and seven swatches
  (name, hex, role). Values come from each product's own design source
  (below), not from screenshots.
- **The admin** (Vittles only): a section after the figures and before
  Palette & type, eyebrow "Running the alpha", title "The admin", two
  paragraphs on how the closed alpha is run (access, recipe review, AI cost,
  email), a wide overview image and three panels: AI flows, model pricing and
  email templates. Dark Vittles ground (`#111f1b`, rule `#2c4436`) behind each
  image. Captures are read-only, show no member's name or email, and use the
  app's own sample address (`camper@example.com`) where one appears.
- **Lev** (The Crumb only): a section after Palette & type — "The character",
  two paragraphs on why he exists, a live 3D figure, and three panels showing
  him on the dashboard, in Ask Lev, and in a reply.
- Routed pages at `/work/<id>` keep working and carry the same content.

## Non-goals

- Redesigning the Sizer app. That was its own project in `luggage-finder`;
  the captures here come from the redesigned build.
- A theme for the whole case-study page per product. Only covers, figure
  grounds and the Palette & type plates carry product colour; the frame (black
  panels, Bodoni titles, controls) stays the portfolio's.
- Video.

## Anti-goals

- Motion that delays reading: nothing waits more than 1.9 s; reduced motion
  shows the finished state at once.
- Shipping three.js to visitors who never open The Crumb.
- Anything typed by hand that the source can supply: hex values, font names,
  URLs.

## Constraints

- Astro 6, React islands, Tailwind v4, pnpm. `astro build` / `astro check`
  cannot run in the sandbox; verify with `npx tsc --noEmit` and the render
  suite.
- Keep the native `<dialog>` per project (focus trap, Escape, restoration) and
  the progressive-enhancement links to `/work/<id>`.
- Images go through `astro:assets` from `src/assets/projects/`.
- Lev: 3D only when `(min-width: 768px)`, `(any-pointer: fine)`, not
  `prefers-reduced-motion`, and WebGL2 is available. Otherwise a still frame.
  three is imported dynamically and only when the Lev figure nears the
  viewport. The canvas is `aria-hidden`.
- Copy follows CLAUDE.md "Prose on the site".

## Design sources

| Product | Palette | Type |
|---|---|---|
| The Crumb | `bread/apps/web/src/index.css` `:root` | Fraunces (display), Inter (UI) — `bread/docs/design.md` |
| Sizer | `luggage-finder/src/styles/app.css` `@theme`; verdict colours from `src/ui/verdict.mjs` `BAND_COPY` | Instrument Sans (text), Instrument Serif (figures), IBM Plex Mono (dimensions) |
| Vittles | Deep forest + Parchment & pine, `vittles-mvp/docs/design/aesthetic.md` | Manrope 800 (display), Inter (UI) |

Swatches as on the board:

- The Crumb: Paper `#faf7f2`, Cream `#f4e8ce`, Wheat `#d9b382`, Crust
  `#8b5a2b`, Crust dark `#6f4520`, Glaze `#5c7a8c`, Ink `#1f1b17`.
- Vittles: Deep forest `#111f1b`, Surface `#172921`, Heading `#e8eee2`, Sage
  `#b4d49c`, Amber `#d9a862`, Parchment `#f6f3ea`, Pine `#276244`.
- Sizer (plate ground Paper `#f8f6f1`): Ink `#202720`, Blue `#1d4e89`, Fits
  `#14713d`, Tight `#5c7000`, Probably fine `#8a5d00`, Risky `#b4530f`, Over
  `#b3261e`.

## Approaches considered

1. **Port the board's motion into the existing Astro dialog** — data-driven
   build steps in a small TS controller, WAAPI, one controller module shared by
   all four projects. *Chosen:* keeps the dialog's accessibility and the routed
   pages, and the motion is testable on its own.
2. **A single React island for the whole section.** Rejected: hydrates the
   whole grid for motion that WAAPI handles, and loses the no-JS links.
3. **View Transitions API for the expand.** Rejected for now: no Firefox
   support for cross-element morphs into a `<dialog>`; can replace the FLIP
   step later without touching the rest.

## Left to the builder

Exact easing constants and per-kind durations (copy the board's), the
custom-cursor art, and mobile spacing below 900 px (signature panels are hidden
there, as on the board).
