// Everything you would tune while balancing the game, or swap to restyle an era, lives here.

/** Paint colours sampled by eye from the painted-wood references. Models and scenery use these names. */
export const PAINT = {
  orange: '#f5842a', yellow: '#f8c71c', tomato: '#e6412c', coral: '#ef5a52', sky: '#1f97e2', blue: '#1c68b4', navy: '#2d4a8a',
  teal: '#15766f', green: '#3c9a48', lime: '#8fc03a', mint: '#5fc99b', purple: '#6e55a4', plum: '#93305a', pine: '#ecd3a4', walnut: '#7d482a',
  cream: '#fbf1dc', ink: '#1c1210', gold: '#e3a92f', emerald: '#0c7a55', ruby: '#a81c3c', sapphire: '#1d3f9b', lacquer: '#1b1a22',
  teak: '#b76a34', mustard: '#dda321', olive: '#7c8433', rust: '#cc5427', pink: '#ff7fb0', aqua: '#27c4c0', indigo: '#2b2380', magenta: '#d32a8c', copper: '#d9713a',
};

export const GRAVITY = 18;
export const FOODS = ['corn', 'banana', 'carrot', 'melon', 'mango'];

/** knock: how fast an unfed animal goes through the tower. */
export const ANIMALS = {
  lion: { name: 'El León', knock: 16 },
  peacock: { name: 'The Peacock', knock: 17 },
  pelican: { name: 'The Pelican', knock: 17 },
  cat: { name: 'La Gata', knock: 19 },
  snail: { name: 'The Snail', knock: 18 },
  flamingo: { name: 'The Flamingo', knock: 19 },
  elephant: { name: 'El Elefante', knock: 20 },
};

/**
 * Rules
 *   layers, goal      starting height, and blocks to add for the first star. The game goes on until the tower falls
 *   block             [length, height, width]; lengths: optional random length multipliers
 *   missing           blocks already taken out at the start
 *   friction          lower is more slippery
 *   yank              how hard a fast pull drags the neighbours along; 0 forgives everything
 *   swing             how far a carried block swings (always centred on the beat)
 *   tilt              degrees the base sways, for a floating platform
 *   patience, order   seconds before an animal charges, and how many foods it asks for
 *   visits            [chance per turn, most by the time the goal is reached; as many again for each goal's worth after that]
 *   nerve             0..1, how well Don Bongó plays
 * Look
 *   style             block, floor and scenery drawing routines (textures.js, toys.js)
 *   paints            block colours; sky, ground, trim: the rest of the era
 *   card              end card colours: [paper, ink, accent]
 * Sound
 *   groove            which pattern set in audio.js. 0 to 3 are Afro-Peruvian, 4 (Afrobeat) and 5 (New Orleans jazz) are recordings. bpm counts beats.
 */
export const LEVELS = [
  { name: 'Toy shop', era: 'Vintage weathered', twist: 'Learn to pull, stack and feed.', style: 'vintage', tune: 'Festejo',
    layers: 10, goal: 10, block: [3, 0.6, 0.98], missing: 0, friction: 0.42, yank: 1.7, swing: 0, tilt: 0, patience: 14, order: 1, visits: [0.35, 1], animal: 'lion', foods: 3, nerve: 0.55,
    paints: ['orange', 'yellow', 'tomato', 'sky', 'blue', 'teal', 'green', 'mint', 'purple', 'pine', 'walnut', 'coral'],
    card: ['#f7ecd6', '#3a1d12', '#c2401f'], sky: ['#8c9092', '#d9dcdc'], ground: '#94989a', trim: 'tomato', groove: 0, bpm: 110 },
  { name: 'The late set', era: 'Frenchmen Street jazz', twist: 'A taller, slimmer tower.', style: 'jazz', tune: 'New Orleans jazz',
    layers: 12, goal: 10, block: [2.52, 0.6, 0.82], missing: 0, friction: 0.42, yank: 1, swing: 0.14, tilt: 0, patience: 12, order: 1, visits: [0.38, 2], animal: 'pelican', foods: 3, nerve: 0.66,
    paints: ['purple', 'emerald', 'gold', 'ruby', 'cream', 'lacquer', 'teal', 'copper'],
    card: ['#1d1226', '#f8e8cd', '#f0b545'], sky: ['#0a1230', '#41588f'], ground: '#4a5063', trim: 'purple', groove: 5, bpm: 100 },
  { name: 'Desert patio', era: 'Mid-century modern', twist: 'Long blocks, short blocks, all mixed up.', style: 'midcentury', tune: 'Zamacueca',
    layers: 11, goal: 11, block: [3, 0.6, 0.98], lengths: [0.86, 1, 1, 1.22], missing: 2, friction: 0.42, yank: 1.1, swing: 0.2, tilt: 0, patience: 11, order: 2, visits: [0.4, 2], animal: 'cat', foods: 4, nerve: 0.76,
    paints: ['walnut', 'teak', 'mustard', 'teal', 'rust', 'olive', 'cream', 'aqua'],
    card: ['#f6ead2', '#2f2a24', '#0f7068'], sky: ['#3f8fce', '#f4dfc6'], ground: '#b5714a', trim: 'teal', groove: 2, bpm: 107 },
  { name: 'Shell house', era: 'Organic architecture', twist: 'Smooth as river stones. Slippery!', style: 'organic', tune: 'Toro mata',
    layers: 12, goal: 12, block: [3, 0.6, 0.98], missing: 2, friction: 0.26, yank: 2, swing: 0.28, tilt: 0, patience: 9.5, order: 2, visits: [0.42, 3], animal: 'snail', foods: 4, nerve: 0.85,
    paints: ['cream', 'magenta', 'lime', 'yellow', 'sky', 'orange', 'green', 'coral'],
    card: ['#fffaf0', '#23402b', '#b3246f'], sky: ['#1d7fe0', '#d8f1ff'], ground: '#6fb52c', trim: 'magenta', groove: 3, bpm: 94 },
  { name: 'Baobab village', era: 'Afro-futurism', twist: 'The wooden stage sways under your feet.', style: 'cosmic', tune: 'Afrobeat',
    layers: 13, goal: 12, block: [3, 0.6, 0.98], missing: 2, friction: 0.42, yank: 1.2, swing: 0.34, tilt: 1.2, patience: 9, order: 3, visits: [0.45, 3], animal: 'elephant', foods: 5, nerve: 0.94,
    paints: ['indigo', 'gold', 'magenta', 'copper', 'emerald', 'lacquer', 'purple', 'aqua'],
    card: ['#170f45', '#f4ecff', '#ffcf4d'], sky: ['#17265f', '#f2a06c'], ground: '#a8451f', trim: 'gold', groove: 4, bpm: 114.5 },
];

/** Ready to swap into LEVELS: finished eras that are not in the line-up. */
export const SPARE_LEVELS = [
  { name: 'Grand lobby', era: 'Art deco', twist: 'A taller, slimmer tower.', style: 'deco',
    layers: 12, goal: 10, block: [2.52, 0.6, 0.82], missing: 0, friction: 0.42, yank: 1, swing: 0.14, tilt: 0, patience: 12, order: 1, visits: [0.38, 2], animal: 'peacock', foods: 3, nerve: 0.66,
    paints: ['lacquer', 'emerald', 'ruby', 'sapphire', 'cream', 'gold', 'teal', 'plum'],
    card: ['#10201f', '#f3e3bb', '#d9ab4a'], sky: ['#0d3b36', '#e9c67a'], ground: '#17232b', trim: 'emerald', groove: 1, bpm: 78 },
  { name: 'Squiggle club', era: 'Memphis 1980s', twist: 'Freshly waxed blocks. Slippery!', style: 'memphis',
    layers: 12, goal: 11, block: [3, 0.6, 0.98], missing: 1, friction: 0.26, yank: 2, swing: 0.28, tilt: 0, patience: 9.5, order: 2, visits: [0.42, 3], animal: 'flamingo', foods: 4, nerve: 0.85,
    paints: ['pink', 'aqua', 'yellow', 'cream', 'tomato', 'purple', 'mint', 'ink'],
    card: ['#ffffff', '#1c1210', '#d42e73'], sky: ['#18b5b8', '#ffd1e2'], ground: '#ff6fa5', trim: 'yellow', groove: 3, bpm: 94 },
];
