/**
 * Captures the exploration thumbnails from the REAL experiments.
 *
 *   pnpm build && pnpm preview     # in one terminal
 *   pnpm shots                     # in another
 *
 * Against the BUILT site, not the dev server. Two reasons, both learned
 * the hard way: Vite's dependency cache goes stale after a long editing
 * session and starts answering 504 (Outdated Optimize Dep), which makes
 * an island fail to hydrate and screenshots a blank page; and the dev
 * server is not what visitors get anyway.
 *
 * Most of these experiments open on a menu — a difficulty picker, a
 * category list, a start button — so a naive screenshot captures a
 * chooser rather than the thing itself. Each recipe below therefore
 * drives the experiment to its most characteristic MOMENT first.
 *
 * Output: src/assets/explorations/{id}.png at 1600x1200 (4:3 at 2x), which
 * is the ratio the project covers already use. They go in src/assets
 * rather than public/ so astro:assets optimises them into responsive webp
 * at build time.
 *
 * Every recipe fails loudly. A selector that stops matching is this
 * experiment having been restructured, and a thumbnail quietly showing
 * the wrong thing is worse than a build that stops.
 */

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'src/assets/explorations');
const BASE = process.env.BASE ?? 'http://localhost:4321';

/** 4:3 at 2x. The grid renders these around 330px wide, so this is ample. */
const RATIO = 4 / 3;

const click = async (page, text) => {
  const el = page.getByRole('button', { name: text, exact: false }).first();
  await el.waitFor({ state: 'visible', timeout: 15000 });
  await el.click();
};

/**
 * A 4:3 clip built around a real element box, clamped to the viewport.
 *
 * The first version of this used fixed pixel clips, on the assumption
 * that each experiment centres its content in the viewport. Four of the
 * six do not, and the thumbnails came back sliced mid-word or looking at
 * empty background. Framing from getBoundingClientRect is the difference
 * between composing a picture and cropping a guess.
 */
function clipAround(box, view, { pad = 0, shiftY = 0, height, fitWidth = false } = {}) {
  /*
   * Fit INSIDE the content box, never grow past it.
   *
   * This used to take the larger of the box's height and the height a
   * 4:3 crop of its full width would need — which for anything wide made
   * the crop taller than the content itself, so the frame reached past
   * the experiment and pulled in the site header. A thumbnail with the
   * page chrome in it is a screenshot, not a composition.
   */
  /*
   * fitWidth derives the height from the MEASURED box width, so the
   * window covers the content exactly. Hand-picking a height means
   * hand-guessing how wide the column reflows to at a given viewport,
   * and three guesses in a row all sliced the headline.
   */
  let h = fitWidth ? (box.width + pad * 2) / RATIO : (height ?? box.height + pad * 2);
  h = Math.min(h, view.height);
  let w = Math.min(h * RATIO, view.width);
  h = w / RATIO;
  let x = box.x + box.width / 2 - w / 2;
  let y = box.y + box.height / 2 - h / 2 + shiftY;
  x = Math.max(0, Math.min(view.width - w, x));
  y = Math.max(0, Math.min(view.height - h, y));
  return { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
}

/**
 * Waits until Fowl Play's field is actually worth photographing.
 *
 * A fixed sleep does not work here: the chef takes three hits and the run
 * length is not deterministic, so the same wait captured a busy field on
 * one attempt and a game-over screen on the next. This polls for a field
 * that still exists AND has enough sprites in it to read as chaos, and
 * gives up honestly so the caller can restart rather than shoot a defeat
 * message.
 */
/**
 * One recipe per exploration: how to reach the moment, and what to frame.
 *
 * `frame` names the element the picture is composed around — the play
 * field, the device, the question card — not the page.
 */
const RECIPES = {
  lazers: {
    note: 'The cat sitting, head turned to the dot.',
    /*
     * Framed on the stage, and driven entirely by where the pointer is
     * parked — which in this piece decides the whole pose. Up and to the
     * right of centre makes the cat lift its head toward the dot rather
     * than drop its chin: ears up, the line of the back and tail
     * unbroken. Low and the skull hides the face and the animal reads as
     * a hunched lump; far off to the side and it stands up and stalks,
     * which photographs as a blur of legs.
     *
     * The numbers are fractions of the stage, so this survives the stage
     * being resized. They match SHOT in scripts/lazers-cover.mjs, which
     * renders the same frame without a browser.
     */
    frame: '[class*="_stage_"]',
    viewport: { width: 1280, height: 900 },
    pad: 0,
    async drive(page) {
      const stage = await page.waitForSelector('[class*="_stage_"]', { timeout: 20000 });
      const box = await stage.boundingBox();
      /* The cat is lazy-loaded behind three.js and a 215KB rig, and it
         settles into the pose over a second or two. Both waits are the
         difference between a photograph and an empty black rectangle. */
      await page.waitForTimeout(2500);
      await page.mouse.move(box.x + box.width * 0.775, box.y + box.height * 0.35);
      await page.waitForTimeout(3000);
    },
  },

  lev: {
    note: 'Lev in the air over his floor, facing the camera, surprised.',
    /*
     * The whole floor in frame, so it reads as a tabletop rather than a
     * stripe. He is hopped once toward the camera, which turns him to face
     * it, and shot near the top of a short jump: in the air he reads as
     * alive, at rest as a still life. SHOT_AT is ms after Space is released.
     */
    frame: '[data-lev-toy]',
    // A stage close to 4:3, so the window is the whole stage and the floor's corners stay in.
    viewport: { width: 1000, height: 850 },
    // Inside the stage's border; the 984x738 window at 1.626x lands on the set's 1600x1200.
    pad: -4,
    scale: 1.626,
    async drive(page) {
      const stage = page.locator('[data-lev-toy][data-live]');
      await stage.waitFor({ timeout: 20000 });
      await page.waitForTimeout(2600);
      await stage.press('ArrowDown');
      await page.waitForTimeout(1300);
      await page.keyboard.down('Space');
      await page.waitForTimeout(500);
      // Blurred first, or the stage's focus ring is in the picture.
      await stage.evaluate((el) => el.addEventListener('keyup', () => el.blur(), { once: true }));
      await page.keyboard.up('Space');
      await page.waitForTimeout(Number(process.env.SHOT_AT ?? 180));
    },
  },

  clickwheel: {
    note: 'The device leaning, screen lit, on Now Playing.',
    frame: '[class*="_mount_"]',
    pad: 54,
    // Up off the wall label, which sits below the device in the stage.
    shiftY: -34,
    async drive(page) {
      await page.waitForTimeout(3400);                   // boot sequence
      const pod = await page.locator('[class*="_pod_"]').boundingBox();
      /*
       * The pointer must stay INSIDE the pod. useWheelInput arms the
       * keyboard on hover, so parking it outside — which the first
       * version did, to get a stronger lean — silently disabled every
       * key press and the shot came back on the menu.
       */
      await page.mouse.move(pod.x + pod.width * 0.86, pod.y + pod.height * 0.22);
      await page.waitForTimeout(500);
      await page.keyboard.press('Enter');                // Music
      await page.waitForTimeout(300);
      await page.keyboard.press('Enter');                // first track -> Now Playing
      await page.waitForTimeout(1400);
    },
  },

  luna: {
    note: 'The title screen. Its colours are shuffled each visit, so retake until one suits.',
    // The game draws itself inside a frame; the frame is what gets cropped.
    frame: 'iframe[data-luna]',
    // The game lays itself out to its window, so the frame is made 4:3
    // (1000x750 under the 56px bar and its border) rather than cropped.
    viewport: { width: 1000, height: 807 },
    scale: 1.6,
    async drive(page) {
      await page.waitForTimeout(3000);                   // fonts and the first frames
      // The dev server's toolbar floats over the frame; the built site has none.
      await page.evaluate(() => document.querySelector('astro-dev-toolbar')?.remove());
    },
  },

  ondral: {
    note: 'The title screen.',
    frame: 'iframe[data-ondral]',
    viewport: { width: 1000, height: 807 },
    scale: 1.6,
    async drive(page) {
      await page.waitForTimeout(4000);                   // fonts, the first frames and the song
      await page.evaluate(() => document.querySelector('astro-dev-toolbar')?.remove());
    },
  },

  'weather-vibe': {
    note: 'The street canyon and the vanishing point.',
    frame: 'canvas',
    // Inside the canvas, below the location readout along its top edge and
    // above the sound prompt along its bottom.
    height: 600,
    shiftY: 20,
    async drive(page) {
      await page.waitForSelector('canvas', { timeout: 20000 });
      await page.waitForTimeout(6000);                   // let the scene settle
    },
  },

  'kitchen-dodgeball': {
    note: 'The title card — the one vivid thing in the grid.',
    /*
     * The TITLE screen, not the game.
     *
     * Every other recipe here drives past the menu on the principle that
     * a chooser is not the work. This one is the exception, and the
     * reason is honest: the playfield is a black rectangle with a few
     * sprites on it, and at 330px wide that reads as an empty card no
     * matter how busy the board gets. The title screen is a designed
     * thing — an emoji row, the wordmark, and the premise in one line —
     * and it is the only vivid colour in a grid of dark tiles.
     *
     * It also deletes the most fragile machinery in this file. Capturing
     * play meant polling sprite density and restarting runs that died
     * early, because nobody is holding the arrow keys. A title card is
     * just there.
     */
    frame: 'main div.text-center.mb-12',
    /*
     * 320x240, landed between two hard edges.
     *
     * The block is 304 wide, so the window cannot be narrower without
     * clipping the emoji row — which sets the height at 4:3. Vertically
     * it has to start below the site header (page y 84) and stop before
     * the difficulty cards (page y 328), or the card tops get sliced and
     * the thumbnail looks unfinished. 240 tall shifted 30 down lands at
     * 84..324: header gone, cards excluded, and SELECT DIFFICULTY sits
     * whole on the bottom line.
     */
    height: 240,
    shiftY: 30,
    // 320x240 at 5x = 1600x1200, matching the rest of the set.
    scale: 5,
    async drive(page) {
      await page.waitForTimeout(1200);
    },
  },

  'wage-gap': {
    note: 'The ticker climbing beside the comparison figures.',
    /*
     * Framed on the TICKER COLUMN, not the row.
     *
     * Centring a 4:3 window on the full-width row put its left edge
     * inside the flip counter and sliced the digits — the counter is the
     * piece, so cutting it is the one thing the crop must not do.
     * Composing around the column instead pins the window to the left
     * edge and lets the comparison figures fall into whatever space is
     * left over.
     */
    frame: 'main div.flex.flex-col > div',
    viewport: { width: 1080, height: 860 },
    height: 660,
    shiftY: 20,
    async drive(page) {
      await page.waitForTimeout(6000);                   // let the money stack up
    },
  },

  quizzolator: {
    note: 'The answered question, zoomed to the two specimens.',
    /*
     * ANSWERED, and zoomed in.
     *
     * The unanswered question is just two identical words: the whole
     * point — that one is kerned — is invisible until the reveal puts a
     * checkmark and the DEFAULT METRICS / KERNED labels on them. And the
     * first crop framed the entire card, which left the type small and
     * half the frame empty. A thumbnail has one job at 330px wide, so it
     * should be a zoom into the interesting part rather than a polite
     * record of the whole screen.
     */
    frame: 'main div.mx-auto',
    viewport: { width: 720, height: 900 },
    // Height derived from the column's measured width, so the window
    // covers it exactly rather than relying on a guess about reflow.
    fitWidth: true,
    shiftY: 30,
    async drive(page) {
      await click(page, 'Typography');
      await page.waitForTimeout(400);
      await click(page, 'Begin');
      await page.waitForTimeout(1500);
      // Answer it. Either specimen reveals both labels; the kerned one
      // takes the checkmark, which is the detail worth photographing.
      const specimens = page.locator('main button').filter({ hasText: /AVATAR/ });
      await specimens.nth(1).click();
      await page.waitForTimeout(1600);
    },
  },

  'pattern-match': {
    note: 'The board mid-sequence.',
    // The play area is 1200x338 — far wider than 4:3 — so this frames a
    // window on it rather than trying to fit the whole strip in.
    /*
     * A narrower viewport so the board reflows to something a 4:3 window
     * can hold whole — at full width the cards ran past both edges — and
     * lifted off the quit button that sits under it.
     */
    frame: 'main div.grid',
    viewport: { width: 820, height: 900 },
    height: 545,
    shiftY: -26,
    async drive(page) {
      await click(page, 'Hard');
      await page.waitForTimeout(2600);
    },
  },

  tilt: {
    note: 'The gradient chapter — seven bands fanning apart.',
    /*
     * Framed on the sticky stage, not the page.
     *
     * The piece is a scrolling article; a screenshot of it from the top is
     * a headline and a paragraph. The thing worth photographing is the
     * chapter where the seven size bands have visibly separated, which is
     * also the only frame that states the finding without a caption.
     */
    frame: '[class*="_stageInner_"]',
    viewport: { width: 1280, height: 900 },
    pad: 24,
    async drive(page) {
      // Scroll to the third chapter and let the observer settle on it.
      await page.waitForSelector('[class*="_stageInner_"]', { timeout: 20000 });
      await page.locator('#tilt').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);
    },
  },

  chatbots: {
    note: 'The sofa picker, mid-consultation.',
    /*
     * Framed on the picker card rather than the device.
     *
     * The pitch of this piece is that a real component can live inside a
     * chat turn — so the thumbnail has to show a chat turn AND a
     * component, and nothing else is load-bearing. Photographing the
     * whole rig would give a card-sized picture of a grey page with a
     * white rectangle on it.
     *
     * Feline rather than care, for two reasons. The sofa diagram is the
     * more legible drawing at 330px — an ear is a small grey blob — and
     * a cat behaviour consultation says "this is a demo" at a glance,
     * where a triage screen shrunk to a thumbnail could be mistaken for
     * a real medical product.
     *
     * `[data-card]` is the attribute the card components carry for
     * exactly this reason: class names here are CSS-module hashes and
     * change whenever the file does. `.first()` is safe because feline's
     * opening node is all speech — the picker is the first card in the
     * transcript, and if a card is ever added above it this recipe
     * should fail loudly rather than photograph the wrong one.
     */
    frame: '[data-card]',
    // Derived from the card's measured width so the window covers it
    // exactly, rather than guessing how the bubble column reflows.
    fitWidth: true,
    /*
     * Lifted so the assistant's line above the card comes into frame.
     * Without it the crop is a component on its own, which is the one
     * thing this piece is not about — the point is the component sitting
     * in a conversation, and that needs at least one bubble visible.
     */
    shiftY: -44,
    async drive(page) {
      /*
       * `getByRole('tab')`, not the `click` helper — the scenario picker
       * is a tablist, and the helper only looks for buttons. It used to
       * be a dropdown, so this line will need revisiting if it ever goes
       * back to being one.
       */
      /*
       * The literal label is a coupling this file cannot avoid — it
       * drives the BUILT page and cannot import SCENARIO_LIST — so it
       * is the one place a tab rename has to be mirrored by hand. It
       * has already caught one: this said "Feline Forensics" until the
       * tabs were shortened to fit three on a line.
       *
       * Failing loudly is the mitigation. A recipe that cannot find
       * its tab stops the run rather than photographing whichever
       * scenario happened to be showing.
       */
      const tab = page.getByRole('tab', { name: 'Cats' });
      await tab.waitFor({ state: 'visible', timeout: 15000 });
      await tab.click();
      await page.waitForTimeout(500);

      // The tray line, which is a real button; its label is the preview.
      await click(page, 'He has destroyed the sofa.');

      /*
       * The assistant thinks before it answers, and that delay is
       * authored content rather than a fixed number — so wait for the
       * card itself, then let its entrance animation finish. A flat
       * timeout here would photograph a half-faded card on a slow run.
       */
      await page.locator('[data-card]').first().waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(900);
    },
  },
};

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  args: [
    '--autoplay-policy=no-user-gesture-required',
    // Headless Chromium has no GPU; without this the Three.js scene never
    // gets a context and the page screenshots black.
    '--enable-unsafe-swiftshader',
  ],
});

const only = process.argv[2];
const ids = only ? [only] : Object.keys(RECIPES);
const failures = [];

for (const id of ids) {
  const recipe = RECIPES[id];
  if (!recipe) throw new Error(`No recipe for "${id}". Known: ${Object.keys(RECIPES).join(', ')}`);

  const context = await browser.newContext({
    /*
     * Some boards are far wider than 4:3 at any height that fits the
     * window, so a centred crop slices cards in half. Capturing those in
     * a narrower viewport lets the layout reflow to something a 4:3
     * window can hold whole.
     */
    viewport: recipe.viewport ?? { width: 1280, height: 800 },
    /*
     * 2 suits a crop that is already ~800 CSS px wide. A tight crop needs
     * more: Fowl Play's window is only 320 CSS px across, which at 2 gave
     * a 640px source — below the 840px variant astro:assets is asked to
     * emit, so that card shipped soft while every other one was sharp.
     */
    deviceScaleFactor: recipe.scale ?? 2,
    // Weather Vibe resolves a real city from this. Without the grant it
    // waits on a permission prompt that never arrives in headless.
    permissions: ['geolocation'],
    geolocation: { latitude: 37.7749, longitude: -122.4194 },
    locale: 'en-US',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)));

  try {
    await page.goto(`${BASE}/explorations/${id}`, { waitUntil: 'networkidle', timeout: 45000 });
    await recipe.drive(page);

    const target = page.locator(recipe.frame).first();
    await target.waitFor({ state: 'visible', timeout: 10000 });
    const box = await target.boundingBox();
    if (!box) throw new Error(`"${recipe.frame}" matched nothing with a box — has this page been restructured?`);
    const clip = clipAround(box, page.viewportSize(), recipe);

    /*
     * Last check before the shutter. Fowl Play's field empties as fast as
     * it fills, so a busy moment found during drive() can be gone by the
     * time framing finishes — the shot came back showing one banana.
     */
    if (recipe.ready) {
      const deadline = Date.now() + 40000;
      while (!(await recipe.ready(page))) {
        if (Date.now() > deadline) throw new Error('never became ready to photograph');
        await page.waitForTimeout(250);
      }
    }

    await page.screenshot({ path: resolve(OUT, `${id}.png`), clip });
    console.log(`  ✓ ${id.padEnd(18)} ${recipe.note}`);
    if (errors.length) console.log(`    (page errors: ${errors[0]})`);
  } catch (err) {
    /*
     * Leave evidence. A recipe fails because the experiment reached a
     * state it was not driven to — a game that ended early, a menu that
     * did not advance — and the only way to tell which is to see the
     * page as it stood when the selector missed.
     */
    const shot = resolve(OUT, `FAILED-${id}.png`);
    try {
      await page.screenshot({ path: shot });
      const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 120);
      console.log(`  ✗ ${id.padEnd(18)} ${String(err).split('\n')[0]}`);
      console.log(`    page said: "${text}"`);
      console.log(`    debug shot: ${shot}`);
    } catch {
      console.log(`  ✗ ${id.padEnd(18)} ${String(err).split('\n')[0]} (and could not screenshot)`);
    }
    failures.push(`${id}: ${String(err).split('\n')[0]}`);
  }
  await context.close();
}

await browser.close();

if (failures.length) {
  console.error(`\n${failures.length} of ${ids.length} failed:`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(`\n${ids.length} thumbnails written to src/assets/explorations/`);
