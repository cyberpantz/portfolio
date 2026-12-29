import type { ImageMetadata } from 'astro';

import lazersCover from '../assets/explorations/lazers.png';
import tiltCover from '../assets/explorations/tilt.png';
import halcyonCover from '../assets/explorations/halcyon-flower.png';
import clickwheelCover from '../assets/explorations/clickwheel.png';
import weatherVibeCover from '../assets/explorations/weather-vibe.png';
import fowlPlayCover from '../assets/explorations/kitchen-dodgeball.png';
import wageGapCover from '../assets/explorations/wage-gap.png';
import quizzolatorCover from '../assets/explorations/quizzolator.png';
import patternMatchCover from '../assets/explorations/pattern-match.png';
import levCover from '../assets/explorations/lev.png';
import lunaCover from '../assets/explorations/luna.png';
import ondralCover from '../assets/explorations/ondral.png';
import timbaCover from '../assets/explorations/timba.png';

export interface Exploration {
  id: string;
  name: string;
  type: string;
  desc: string;
  tags: string[];
  /** One or two primary technologies, shown as badges with the description. */
  tech?: string[];
  url?: string;
  /**
   * Hide from the homepage and the index without deleting anything.
   * The page still builds and stays reachable by direct URL, so
   * pulling one back is a one-word change rather than uncommenting a
   * block and hoping it still compiles.
   */
  hidden?: boolean;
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
}

export const EXPLORATIONS: Exploration[] = [
  {
    id: 'lazers',
    name: 'Lazers',
    type: 'Toy',
    tags: ['WebGL', 'Shaders', 'GPU skinning', 'Rigging'],
    tech: ['Three.js', 'GLSL'],
    url: '/explorations/lazers',
    cover: lazersCover,
    coverAlt:
      'A cat drawn entirely from small points of light on near-black, sitting with its tail curled round, head turned toward a red laser dot beside its ear.',
    desc: 'The red dot is back, and the cat is watching it. A WebGL experiment with a rigged model, GPU skinning, and a shader that draws the cat from points of light.',
  },
  {
    id: 'lev',
    name: 'Lev',
    type: 'Toy',
    tags: ['WebGL', 'three.js', 'Character animation'],
    tech: ['Three.js'],
    url: '/explorations/lev',
    cover: levCover,
    coverAlt:
      'Lev, a round cartoon loaf of dough with a surprised face, caught in mid-air above a cream-coloured floor on near-black, his shadow on the floor below him.',
    desc: 'Lev, the ball of dough from The Crumb, on a floor of his own. Hop him around with the arrow keys, hold Space to jump, and leave him alone long enough to see where he goes.',
  },
  {
    id: 'luna',
    name: 'La luna no se vende',
    type: 'Game',
    tags: ['WebGL2', 'Shaders', 'Web Audio', 'TypeScript'],
    tech: ['WebGL2', 'GLSL'],
    url: '/explorations/luna',
    cover: lunaCover,
    coverAlt:
      'The title screen: LA LUNA NO SE VENDE in striped retro letters, a moon with a price tag hanging from it, a firefly ship crossing it, and one little round logo character dancing in the corner.',
    desc: 'An evil corp has bought the night sky and put its logos on everything. Fly the Cocuyo, a firefly ship, from dusk to dawn and shoot the logos down.',
  },
  {
    id: 'ondral',
    name: 'Ondral',
    type: 'Game',
    tags: ['Three.js', 'Shaders', 'Web Audio', 'JavaScript'],
    tech: ['Three.js', 'Web Audio'],
    url: '/explorations/ondral',
    cover: ondralCover,
    coverAlt:
      'ONDRAL in glowing white neon over a striped setting sun, a pink-leaved tree and neon palms, with a yellow outlined goat and a black-and-pink cow on a ring of light',
    desc: 'Wander the neon dark looking for notes, animals and musical elements. Have the octopus make you a drink. Tacos may be required.',
  },
  {
    id: 'timba',
    name: '¡Timba!',
    type: 'Game',
    tags: ['Three.js', 'Physics', 'Web Audio', 'JavaScript'],
    tech: ['Three.js', 'Rapier'],
    url: '/explorations/timba',
    cover: timbaCover,
    coverAlt:
      '¡Timba! in fat multicoloured letters over a desert patio, where a tower of painted wooden blocks is toppling onto a drum in a straw hat while a wooden cow, frog, crocodile and llama look on in horror.',
    desc: 'Take turns with Don Bongó pulling blocks from a wooden tower and stacking them on top. Feed the animals that roll in, or they knock it down.',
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
    id: 'halcyon',
    name: 'Halcyon',
    type: 'Interface',
    tags: ['Conversational UI', 'WebGL', 'Claude API', 'Sound'],
    tech: ['Three.js', 'Claude API'],
    url: '/explorations/halcyon',
    // The copy plays it straight; only the cover hints at what is in there.
    desc: 'A chatbot. Ask it for something small: a quiet weekend, a cheap ticket, a way out of a subscription. It is very happy to help.',
    cover: halcyonCover,
    coverAlt:
      'A huge flower with silver, blade-like petals and a glowing red eye at its centre, against black and dark red. Over it, an ordinary chat box asks "What can I help with?"',
  },
  {
    id: 'clickwheel',
    name: 'Click Wheel',
    type: 'Toy',
    tags: ['CSS', 'Canvas', 'Interaction', 'Audio'],
    tech: ['Canvas', 'Web Audio'],
    url: '/explorations/clickwheel',
    desc: 'A recreation of the retro click-wheel iPod, drawn entirely in CSS and canvas — superellipse body, layered glass, a 176×132 one-bit screen. No images.',
    cover: clickwheelCover,
    coverAlt:
      'The recreated click-wheel iPod on a dark ground, its screen showing a track playing.',
  },
  {
    id: 'quizzolator',
    name: 'The Quizzolator',
    type: 'Interactive',
    tags: ['Framer Motion', 'React', 'Interaction', 'A11y'],
    tech: ['React', 'Framer Motion'],
    url: '/explorations/quizzolator',
    desc: 'Simple quiz engine.',
    cover: quizzolatorCover,
    coverAlt:
      'A typography question asking which of two words was kerned, with both specimens shown.',
  },
  {
    id: 'pattern-match',
    name: 'Pattern Match',
    type: 'Game',
    tags: ['Game', 'AudioContext', 'React'],
    tech: ['React', 'Web Audio'],
    url: '/explorations/pattern-match',
    desc: 'Colour and sound sequence memory, after the 1980s Simon. Each colour generates its tone through the AudioContext API.',
    cover: patternMatchCover,
    coverAlt:
      'A grid of six coloured shape cards, one highlighted, partway through a round.',
  },
  {
    id: 'wage-gap',
    name: 'Wage Gap',
    type: 'Interactive',
    tags: ['Audio', 'React', 'Data'],
    tech: ['React', 'Web Audio'],
    url: '/explorations/wage-gap',
    desc: 'Enter your hourly rate and watch the money stack up in real time, against the national average and against Elon Musk.',
    cover: wageGapCover,
    coverAlt:
      'A flip counter of earnings climbing beside figures comparing it to the median worker and to Elon Musk.',
  },
  {
    id: 'weather-vibe',
    name: 'Weather Vibe',
    type: 'Experience',
    tags: ['WebGL', 'Three.js', 'Shaders', 'Web Audio'],
    tech: ['React Three Fiber', 'Web Audio'],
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
    hidden: true,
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

export interface TypeGroup {
  key: string;
  label: string;
  count: number;
  /** The types it covers; none means everything. */
  types?: string[];
}

/** Types whose plural is not just an s. */
const PLURAL: Record<string, string> = { Data: 'Data', Interactive: 'Interactive' };

/** The filter's choices: a type with two or more pieces gets its own, the rest share Other. */
export function typeGroups(list: Exploration[] = VISIBLE_EXPLORATIONS): TypeGroup[] {
  const counts = new Map<string, number>();
  for (const e of list) counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
  const own = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
  const rest = [...counts].filter(([, n]) => n === 1).map(([t]) => t);
  return [
    { key: 'all', label: 'All', count: list.length },
    ...own.map(([t, count]) => ({ key: t.toLowerCase(), label: PLURAL[t] ?? `${t}s`, count, types: [t] })),
    ...(rest.length ? [{ key: 'other', label: 'Other', count: rest.length, types: rest }] : []),
  ];
}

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
