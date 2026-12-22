# Homepage background: Starlight Sky

## Why
The homepage should feel alive without getting in the way. The hire page has
its contour field; the homepage gets its own.

## Approaches
- **Current** — a dot grid with pulses travelling it like charge. Spiked; good,
  but less exciting.
- **Starlight Sky** — chosen. A star field that drifts toward the viewer.
- Window light, caustics, ink bloom — discussed, not spiked.

## Design
- A 3D star field behind the page, homepage only. Stars appear far away, grow
  and brighten as they approach, and leave past the edges in about 50 s.
- The whole field rolls once every 20 minutes.
- Scrolling pushes it forward briefly, with short streaks; the push decays in
  about a second and is capped.
- The vanishing point leans gently toward a resting pointer; stars near it
  brighten a little.
- A shooting star every 25–60 s, only near the top of the page.
- Stars behind text, links and images dim to a third; the sky quiets as you
  scroll into the content.
- Dark theme: pale starlight. Light theme: graphite dots, bright near stars as
  small crosses.
- Reduced motion: one still frame. Hidden tab: stopped. No canvas: plain paper.

## Toggle
A square star icon beside the theme button in the masthead, same size and
style. It turns the sky off and on and remembers the choice
(`localStorage fy-sky`). Accessible name: "Hide the night sky" / "Show the
night sky". On by default. Only present on pages that have a sky.

## Out of scope
Current, the spike's text switch, the `?bg=` option.
