import type { ImageMetadata } from 'astro';

import lazersCover from '../assets/explorations/lazers.png';
import tiltCover from '../assets/explorations/tilt.png';
import chatbotsCover from '../assets/explorations/chatbots.png';
import clickwheelCover from '../assets/explorations/clickwheel.png';
import weatherVibeCover from '../assets/explorations/weather-vibe.png';
import fowlPlayCover from '../assets/explorations/kitchen-dodgeball.png';
import wageGapCover from '../assets/explorations/wage-gap.png';
import quizzolatorCover from '../assets/explorations/quizzolator.png';
import patternMatchCover from '../assets/explorations/pattern-match.png';
import levCover from '../assets/explorations/lev.png';

export interface Exploration {
  id: string;
  name: string;
  type: string;
  desc: string;
  tags: string[];
  url?: string;
  /**
   * Hide from the homepage and the index without deleting anything.
   * The page still builds and stays reachable by direct URL, so
   * pulling one back is a one-word change rather than uncommenting a
   * block and hoping it still compiles.
   */
  hidden?: boolean;
  /** On the homepage. Everything visible is on the explorations index. */
  featured?: boolean;
  /** Warn on small screens where the experiment needs room. */
  needsRoom?: boolean;
  /**
   * Thumbnail, captured from the live experiment by `pnpm shots`.
   *
   * Imported rather than pointed at public/ so astro:assets optimises it
   * into responsive webp at build. Composed windows on one characteristic
   * moment, not whole-page screenshots — at card width a full page is
   * mush, which is the same conclusion projectsV2 reached about covers.
   */
  cover?: ImageMetadata;
  coverAlt?: string;
  /**
   * Where its print lies on the bench at /explorations, in the bench's
   * 1280x800 frame: left and top in px, width, tilt in degrees, and depth
   * (positive is nearer). Every visible exploration needs one.
   */
  bench?: BenchSpot;
}

export interface BenchSpot {
  x: number;
  y: number;
  w: number;
  r: number;
  z: number;
}

export const EXPLORATIONS: Exploration[] = [
  {
    id: 'lazers',
    bench: { x: 560, y: 360, w: 380, r: -2.5, z: 0 },
    featured: true,
    name: 'Lazers',
    type: 'Toy',
    tags: ['WebGL', 'Shaders', 'GPU skinning', 'Rigging'],
    url: '/explorations/lazers',
    cover: lazersCover,
    coverAlt:
      'A cat drawn entirely from small points of light on near-black, sitting with its tail curled round, head turned toward a red laser dot beside its ear.',
    desc: 'The red dot is back, and the cat is watching it. A WebGL experiment with a rigged model, GPU skinning, and a shader that draws the cat from points of light.',
  },
  {
    id: 'lev',
    bench: { x: 900, y: 1160, w: 300, r: -2, z: 80 },
    name: 'Lev',
    type: 'Toy',
    tags: ['WebGL', 'three.js', 'Character animation'],
    url: '/explorations/lev',
    cover: levCover,
    coverAlt:
      'Lev, a round cartoon loaf of dough with a surprised face, caught in mid-air above a cream-coloured floor on near-black, his shadow on the floor below him.',
    desc: 'Lev, the ball of dough from The Crumb, on a floor of his own. Hop him around with the arrow keys, hold Space to jump, and leave him alone long enough to see where he goes.',
  },
  {
    id: 'half',
    /* Off the grid until it is up to standard. The page still builds at
       /explorations/half and is noindexed while hidden. */
    hidden: true,
    name: 'Half',
    type: 'Data',
    tags: ['Scrollytelling', 'SVG', 'React', 'Public filings'],
    url: '/explorations/half',
    desc: 'The Giving Pledge asks the very rich for at least half. Charts compare the fortunes, promises, reported giving and public filings of the twenty-five richest people alive — including the gaps where no comparable public record exists.',
  },
  {
    id: 'cap',
    /* Off the grid: a first cut to be re-centred or deleted. The page still
       builds at /explorations/cap and is noindexed while hidden. */
    hidden: true,
    name: 'The Cap',
    type: 'Data',
    tags: ['Scrollytelling', 'SVG', 'React', 'Public data'],
    url: '/explorations/cap',
    desc: 'Social Security tax stops on the day your wages reach the cap. For most people that day never comes. For some it is in January. Enter an income and see the date, then read down a ladder of incomes and watch the year fall away into a cliff.',
  },
  {
    id: 'tilt',
    /* Off the grid while the writing is worked on. The page still builds and
       is reachable at /explorations/tilt; the layout noindexes it so a draft
       does not get crawled while it is not linked from anywhere. */
    hidden: true,
    name: 'The Tilt',
    type: 'Data',
    tags: ['Scrollytelling', 'SVG', 'React', 'Public data'],
    url: '/explorations/tilt',
    desc: 'Between 2002 and 2019 rural America began jailing people at a far faster rate than urban America \u2014 rates rose by half in the smallest counties while falling by a quarter in the largest. Built from the Vera Institute\u2019s county data, then read against the research on who actually decides: sheriffs nobody runs against, forecasts written by the firms that get the construction contract, and bonds that route around the vote.',
    cover: tiltCover,
    coverAlt:
      'Seven lines showing jail rates by county size, fanning apart between 2002 and 2019 as the smallest counties rise and the largest fall.',
  },
  {
    id: 'chatbots',
    bench: { x: 1010, y: 250, w: 300, r: 3, z: -380 },
    featured: true,
    name: 'Chatbots',
    type: 'Interface',
    tags: ['React', 'Conversational UI', 'A11y', 'Motion'],
    url: '/explorations/chatbots',
    desc: 'Always awake, endlessly patient, often useful, often frustrating. This shareholder-friendly design can also become absolutely infuriating. Helpfulness turns out to be a setting, and not always the one shareholders prefer. Enjoy the future.',
    cover: chatbotsCover,
    /*
     * The alt describes what is in the picture, not what the piece is
     * about — the card's own name and description already say that, and
     * a screen reader reading all three gets the same sentence three
     * times.
     */
    coverAlt:
      'A dark chat interface. The user has written "I want to cancel my subscription"; the assistant, Robin, replies "Absolutely — I can start that for you right now", then asks why, offering four answers including "I never meant to subscribe".',
  },
  {
    id: 'clickwheel',
    bench: { x: 1380, y: 400, w: 250, r: -4, z: -160 },
    featured: true,
    name: 'Click Wheel',
    type: 'Object',
    tags: ['CSS', 'Canvas', 'Interaction', 'Audio'],
    url: '/explorations/clickwheel',
    desc: 'A recreation of the retro click-wheel iPod, drawn entirely in CSS and canvas — superellipse body, layered glass, a 176×132 one-bit screen. No images.',
    cover: clickwheelCover,
    coverAlt:
      'The recreated click-wheel iPod on a dark ground, its screen showing a track playing.',
  },
  {
    id: 'quizzolator',
    bench: { x: 1640, y: 760, w: 300, r: 4, z: -260 },
    name: 'The Quizzolator',
    type: 'Game',
    tags: ['Framer Motion', 'React', 'Interaction', 'A11y'],
    url: '/explorations/quizzolator',
    desc: 'A quiz engine built around its transitions — staggered springs, one question at a time.',
    cover: quizzolatorCover,
    coverAlt:
      'A typography question asking which of two words was kerned, with both specimens shown.',
  },
  {
    id: 'pattern-match',
    bench: { x: 320, y: 760, w: 270, r: -3, z: 220 },
    name: 'Pattern Match',
    type: 'Game',
    tags: ['Game', 'AudioContext', 'React'],
    url: '/explorations/pattern-match',
    desc: 'Colour and sound sequence memory, after the 1980s Simon. Each colour generates its tone through the AudioContext API rather than playing a file.',
    cover: patternMatchCover,
    coverAlt:
      'A grid of six coloured shape cards, one highlighted, partway through a round.',
  },
  {
    id: 'wage-gap',
    bench: { x: 720, y: 780, w: 330, r: 1.5, z: 140 },
    featured: true,
    name: 'Wage Gap',
    type: 'Interactive',
    tags: ['Audio', 'React', 'Data'],
    url: '/explorations/wage-gap',
    desc: 'Enter your hourly rate and watch the money stack up in real time, against the national average and against Elon Musk.',
    cover: wageGapCover,
    coverAlt:
      'A flip counter of earnings climbing beside figures comparing it to the median worker and to Elon Musk.',
  },
  {
    id: 'weather-vibe',
    bench: { x: 1130, y: 690, w: 420, r: -1, z: -560 },
    featured: true,
    name: 'Weather Vibe',
    type: 'Experience',
    tags: ['WebGL', 'Three.js', 'Shaders', 'Web Audio'],
    url: '/explorations/weather-vibe',
    desc: 'A vibe-coded meditative 3D scene that changes with the weather for the current location. Open-source ambient soundscapes and shaders for rain, fog and golden hour.',
    cover: weatherVibeCover,
    coverAlt:
      'A low-poly San Francisco street canyon under overcast light, looking toward a distant spire.',
    needsRoom: true,
  },
  // {
  //   id: 'chooser',
  //   name: 'The Chooser',
  //   type: 'Interactive',
  //   tags: ['Audio', 'React', 'Generative'],
  //   url: '/explorations/chooser',
  //   desc: 'Five choices, each with its own soundtrack. Pick your vibe and the result tells you who you are today.',
  // },
  {
    // Route stays /kitchen-dodgeball so existing links keep working;
    // the game has always called itself Fowl Play.
    id: 'kitchen-dodgeball',
    bench: { x: 1560, y: 1120, w: 320, r: 2, z: -440 },
    name: 'Fowl Play',
    type: 'Game',
    tags: ['Game', 'Canvas', 'React'],
    url: '/explorations/kitchen-dodgeball',
    desc: 'Hilarious result of late-night vibe coding. Dodge falling kitchen items thrown by menacing chickens. Progressively harder waves, and boss fowl that do not play fair.',
    cover: fowlPlayCover,
    coverAlt:
      'A dark play field with eggs falling toward a chef at the bottom of the screen.',
    needsRoom: true,
  },
];

/** What the homepage and the index actually render. */
export const VISIBLE_EXPLORATIONS = EXPLORATIONS.filter((e) => !e.hidden);
export const FEATURED_EXPLORATIONS = VISIBLE_EXPLORATIONS.filter((e) => e.featured);

/**
 * Ken Burns drift vectors, one per card position.
 *
 * A pan needs a DIRECTION, and it needs to differ between neighbours —
 * six tiles all pulling the same way on hover reads as a canned effect,
 * which is the thing a Ken Burns move is supposed to avoid. Mixed
 * left/right/up/down means two adjacent cards never travel together.
 *
 * Percentages are of the tile, applied inside the hover scale. The scale
 * is what creates the overflow the translate slides within: at 1.16 the
 * image is 8% wider than its frame on each side, so a 5% pull (5.8%
 * once scaled) stays comfortably inside and never exposes an edge.
 */
export const THUMB_DRIFT = [
  { x: '-5%', y: '0%' },     // pull left
  { x: '5%', y: '-3%' },     // right, drifting up
  { x: '0%', y: '5%' },      // sink
  { x: '-4%', y: '-4%' },    // up and left
  { x: '5%', y: '3%' },      // right, settling down
  { x: '0%', y: '-5%' },     // rise
] as const;

/** Drift for card `i`, wrapping if the list outgrows the table. */
export const driftFor = (i: number) => THUMB_DRIFT[i % THUMB_DRIFT.length];
