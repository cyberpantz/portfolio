/**
 * Selected projects and their case studies. The same data renders the
 * case-study dialog on the homepage and the routed page at /work/[id].
 *
 * Images are imported, not served from /public, so astro:assets can
 * optimise them; an image in src/assets/projects that is not imported here
 * fails the projects suite.
 */
import type { ImageMetadata } from 'astro';

import vittlesPoster from '../assets/projects/vittles-poster.jpg';
import vittlesChapters from '../assets/projects/vittles-chapters.jpg';
import vittlesElevation from '../assets/projects/vittles-elevation.jpg';
import vittlesReadiness from '../assets/projects/vittles-readiness.jpg';
import vittlesWizard from '../assets/projects/vittles-wizard.jpg';
import vittlesMap from '../assets/projects/vittles-map.jpg';
import vittlesPhones from '../assets/projects/vittles-phones.jpg';
import vittlesTripMeals from '../assets/projects/vittles-trip-meals.jpg';
import vittlesEmails from '../assets/projects/vittles-emails.jpg';
import crumbPoster from '../assets/projects/crumb-poster.jpg';
import crumbProgression from '../assets/projects/crumb-progression.jpg';
import crumbL0 from '../assets/projects/crumb-l0.jpg';
import crumbL1 from '../assets/projects/crumb-l1.jpg';
import crumbL2 from '../assets/projects/crumb-l2.jpg';
import crumbMHome from '../assets/projects/crumb-m-home.jpg';
import crumbMReading from '../assets/projects/crumb-m-reading.jpg';
import crumbMAliquot from '../assets/projects/crumb-m-aliquot.jpg';
import crumbPhones from '../assets/projects/crumb-phones.jpg';
import crumbDiagnosis from '../assets/projects/crumb-diagnosis.jpg';
import crumbEcosystem from '../assets/projects/crumb-ecosystem.jpg';
import sizerPoster from '../assets/projects/sizer-poster.jpg';
import sizerTrip from '../assets/projects/sizer-trip.jpg';
import sizerFares from '../assets/projects/sizer-fares.jpg';
import sizerBag from '../assets/projects/sizer-bag.jpg';
import sizerCompat from '../assets/projects/sizer-compat.jpg';
import sizerGuide from '../assets/projects/sizer-guide.jpg';
import sizerFurther from '../assets/projects/sizer-further.jpg';
import mealtripCover from '../assets/projects/mealtrip-cover.jpg';
import mealtripPile from '../assets/projects/mealtrip-pile.jpg';
import mealtripPFaq from '../assets/projects/mealtrip-p-faq.jpg';
import mealtripPDrinks from '../assets/projects/mealtrip-p-drinks.jpg';
import mealtripPBreakdown from '../assets/projects/mealtrip-p-breakdown.jpg';
import mealtripPInvites from '../assets/projects/mealtrip-p-invites.jpg';
import mealtripPSuggestions from '../assets/projects/mealtrip-p-suggestions.jpg';
import mealtripPCommunity from '../assets/projects/mealtrip-p-community.jpg';
import mealtripWizard from '../assets/projects/mealtrip-wizard.jpg';
import mealtripTemplates from '../assets/projects/mealtrip-templates.jpg';
import mealtripKitchen from '../assets/projects/mealtrip-kitchen.jpg';
import mealtripLock from '../assets/projects/mealtrip-lock.jpg';
import mealtripGoodbye from '../assets/projects/mealtrip-goodbye.jpg';
import levDashboard from '../assets/projects/lev-dashboard.jpg';
import levChatEmpty from '../assets/projects/lev-chat-empty.jpg';
import levChatChart from '../assets/projects/lev-chat-chart.jpg';
import levStill from '../assets/projects/lev-still.png';
import vtAdminOverview from '../assets/projects/vt-admin-overview.jpg';
import vtAdminFlows from '../assets/projects/vt-admin-flows.jpg';
import vtAdminModels from '../assets/projects/vt-admin-models.jpg';
import vtAdminEmail from '../assets/projects/vt-admin-email.jpg';
import {
  type Engineering,
  crumbEngineering,
  mealtripEngineering,
  sizerEngineering,
  vittlesEngineering,
} from './engineering';

export interface Layer {
  src: ImageMetadata;
  /** The browser bar's address label. A layer without one is a bare crop at its own shape. */
  label?: string;
  /** Offset of the layer's top-left corner within the composed still. */
  x: string;
  y: string;
  /** Width as a share of the stage, for a bare crop. */
  w?: string;
  /** Resting tilt in degrees. */
  r?: number;
}

export interface Figure {
  /** For a layered figure, the composed still the layers deal into. */
  src: ImageMetadata;
  caption: string;
  /** Describes the screen for someone who cannot see it. */
  alt: string;
  layers?: Layer[];
  /**
   * "pile": the layers fly in from all sides and land where they rest.
   * "phones": the layers are phone screens in a frame; they rise into a stack seen in
   * perspective, then spread out flat. Otherwise they deal onto one spot and fan out.
   */
  deal?: 'pile' | 'phones';
}

export interface Swatch {
  name: string;
  hex: `#${string}`;
  role: string;
}

export interface Specimen {
  name: string;
  role: string;
  family: string;
  weight: 400 | 800;
  track: string;
  glyphColor: `#${string}`;
  use: string;
  sample: string;
  sampleStyle: 'normal' | 'italic';
  sampleSize: string;
}

export interface Identity {
  bg: `#${string}`;
  ink: `#${string}`;
  muted: `#${string}`;
  rule: `#${string}`;
  lead: string;
  type: [Specimen, Specimen];
  colors: Swatch[];
}

export interface CharacterPanel {
  src: ImageMetadata;
  label: string;
  caption: string;
  alt: string;
}

export interface Character {
  name: string;
  eyebrow: string;
  paragraphs: string[];
  liveCaption: string;
  liveLabel: string;
  /** Stands in for the live 3D Lev under reduced motion, without WebGL, on narrow or touch screens. */
  still: ImageMetadata;
  stillAlt: string;
  panels: CharacterPanel[];
}

export interface Backstage {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  hero: CharacterPanel;
  panels: CharacterPanel[];
}

export type Signature = 'vittles' | 'crumb' | 'sizer' | 'mealtrip';

export interface CaseNote {
  label: string;
  body: string;
}

export interface ProjectV2 {
  id: string;
  n: string;
  name: string;
  year: string;
  /** Badge on the card. Null for shipped work. */
  status: string | null;
  tag: string;
  /** Null renders the "No screens kept" well. */
  cover: ImageMetadata | null;
  coverAlt?: string;
  /** CSS object-position for the cover, on the card and in the case study. */
  coverPos: string;
  /** The cover's headline, as fractions of the image (left, top, right, bottom). The case study lifts it clear of the title panel. */
  coverBox?: [number, number, number, number];
  /** Fills the frame below a lifted cover. */
  coverGround?: string;
  sigAt: 'top' | 'bottom';
  signature: Signature;
  para: string;
  notes: CaseNote[];
  stack: string;
  url: string | null;
  cta: string | null;
  shots: Figure[];
  identity?: Identity;
  engineering?: Engineering;
  character?: Character;
  backstage?: Backstage;
}

const vittlesIdentity: Identity = {
  bg: '#111f1b',
  ink: '#e8eee2',
  muted: '#9eb4a4',
  rule: '#2c4436',
  lead: 'Dark by default, because the app is used at night around a fire. The ground is green-black, and colour is spent on meaning: sage only where something is alive or can be acted on, amber only where something needs attention. Manrope at 800 is the one loud moment on a screen, and Inter does everything else.',
  type: [
    {
      name: 'Manrope',
      role: 'Display',
      family: "'Manrope', sans-serif",
      weight: 800,
      track: '-0.035em',
      glyphColor: '#b4d49c',
      use: 'One title per screen, at 800 with tight tracking.',
      sample: 'Every meal. Every day. Everyone.',
      sampleStyle: 'normal',
      sampleSize: '30px',
    },
    {
      name: 'Inter',
      role: 'Interface',
      family: "'Inter', sans-serif",
      weight: 400,
      track: '0',
      glyphColor: '#e8eee2',
      use: 'Everything else, kept between 12 and 16 px in quiet weights.',
      sample: 'Nothing on the stove yet.',
      sampleStyle: 'normal',
      sampleSize: '20px',
    },
  ],
  colors: [
    { name: 'Deep forest', hex: '#111f1b', role: 'Background.' },
    { name: 'Surface', hex: '#172921', role: 'Cards and popovers.' },
    { name: 'Heading', hex: '#e8eee2', role: 'Headlines. Never pure white.' },
    { name: 'Sage', hex: '#b4d49c', role: 'Only what is alive or actionable.' },
    { name: 'Amber', hex: '#d9a862', role: 'Only what needs attention.' },
    { name: 'Parchment', hex: '#f6f3ea', role: 'The light mode ground.' },
    { name: 'Pine', hex: '#276244', role: 'Actions in light mode.' },
  ],
};

const crumbIdentity: Identity = {
  bg: '#faf7f2',
  ink: '#1f1b17',
  muted: '#6b6358',
  rule: '#e4ddd2',
  lead: 'Colours taken from a kitchen: flour, crumb, crust, cast iron, proofing cloth. Nothing saturated. Crust marks what to touch, wheat what is changing, and glaze what is only information. Fraunces carries the few editorial moments and Inter does the work.',
  type: [
    {
      name: 'Fraunces',
      role: 'Display',
      family: "'Fraunces', Georgia, serif",
      weight: 400,
      track: '-0.01em',
      glyphColor: '#8b5a2b',
      use: 'The app name, page titles, starter names and the verdict.',
      sample: '“This is a well-fermented, well-executed loaf.”',
      sampleStyle: 'italic',
      sampleSize: '30px',
    },
    {
      name: 'Inter',
      role: 'Interface',
      family: "'Inter', sans-serif",
      weight: 400,
      track: '0',
      glyphColor: '#1f1b17',
      use: 'Labels, buttons, lists, body copy and every number.',
      sample: 'Log feeding · Generate timeline · Save bake',
      sampleStyle: 'normal',
      sampleSize: '20px',
    },
  ],
  colors: [
    { name: 'Paper', hex: '#faf7f2', role: 'The base surface. Flour, not white.' },
    { name: 'Cream', hex: '#f4e8ce', role: 'Lev’s dough.' },
    { name: 'Wheat', hex: '#d9b382', role: 'Something changed or is happening.' },
    { name: 'Crust', hex: '#8b5a2b', role: 'Primary actions and links.' },
    { name: 'Crust dark', hex: '#6f4520', role: 'Hover and pressed.' },
    { name: 'Glaze', hex: '#5c7a8c', role: 'Information, never an action.' },
    { name: 'Ink', hex: '#1f1b17', role: 'Text.' },
  ],
};

const sizerIdentity: Identity = {
  bg: '#f8f6f1',
  ink: '#202720',
  muted: '#66635c',
  rule: '#dcd7ce',
  lead: 'Paper and ink, so that colour can carry meaning. Blue is the only colour a control may use, and the build fails if a button turns green. Green through red belong to the five verdicts, so a coloured word on a Sizer page is always an answer. Instrument Sans does the reading, Instrument Serif sets the large figures, and IBM Plex Mono every dimension.',
  type: [
    {
      name: 'Instrument Sans',
      role: 'Text',
      family: "'Instrument Sans', sans-serif",
      weight: 400,
      track: '-0.056em',
      glyphColor: '#a44e32',
      use: 'Headlines at 400 with tight tracking, and every label and line of copy.',
      sample: 'Measure twice. Fly once.',
      sampleStyle: 'normal',
      sampleSize: '30px',
    },
    {
      name: 'Instrument Serif',
      role: 'Figures',
      family: "'Instrument Serif', Georgia, serif",
      weight: 400,
      track: '-0.02em',
      glyphColor: '#202720',
      use: 'Fit scores and counts, set large.',
      sample: '60/74 airlines',
      sampleStyle: 'normal',
      sampleSize: '40px',
    },
  ],
  colors: [
    { name: 'Ink', hex: '#202720', role: 'Text, on a paper ground.' },
    { name: 'Blue', hex: '#1d4e89', role: 'The only colour on a control.' },
    { name: 'Fits', hex: '#14713d', role: 'Inside the limit, with room.' },
    { name: 'Tight', hex: '#5c7000', role: 'Inside the limit, with none.' },
    { name: 'Probably fine', hex: '#8a5d00', role: 'Just over, at an airline that rarely checks.' },
    { name: 'Risky', hex: '#b4530f', role: 'Over, and the airline may check.' },
    { name: 'Over', hex: '#b3261e', role: 'Over, at an airline that checks.' },
  ],
};

const lev: Character = {
  name: 'Lev',
  eyebrow: 'The character',
  paragraphs: [
    'Lev is the voice of The Crumb. He reads the crumb and gives the verdict, answers the questions that follow, narrates the dashboard, and walks a baker through a new recipe one question at a time. His name comes from leaven.',
    'The first notes on his voice ruled out a mascot: no face, no reactions, the personality entirely in the words. The same notes gave him a name because personality needs a face, and the face won. He started as a small drawing on the dashboard, picked up reactions in chat, and became the 3D character below on the home page.',
  ],
  liveLabel: 'Home page',
  liveCaption: 'Live, in 3D. He watches your cursor, hops when clicked, chases a crumb dropped beside him, and naps in his basket when left alone.',
  still: levStill,
  stillAlt: 'Lev, a round, smiling loaf of dough, sitting beside his bread basket.',
  panels: [
    {
      src: levDashboard,
      label: 'Dashboard',
      caption: 'Lev’s greeting on the dashboard, with a suggested next bake.',
      alt: 'Lev on the dashboard: “Good to see you. Want to give Tartine Basic Country Bread another go?”, with a Bake it again button and a question box.',
    },
    {
      src: levChatEmpty,
      label: 'Ask Lev',
      caption: 'The chat page before a question is asked, with suggested questions.',
      alt: 'The Ask Lev page with Lev above “Good afternoon. What’s rising?”, a question box and four suggested questions.',
    },
    {
      src: levChatChart,
      label: 'A reply',
      caption: 'An answer from Lev that includes a chart.',
      alt: 'A Lev reply with a curve of fermentation rate against ambient temperature, peaking in the low-to-mid 80s.',
    },
  ],
};

const vittlesAdmin: Backstage = {
  eyebrow: 'Running the alpha',
  title: 'The admin',
  paragraphs: [
    'Vittles is in public alpha, and the admin is where it is run: who gets in, which AI-written recipes go live, what the AI costs, and what every email says.',
    'Each AI job, from trip ideas to the meal plan, runs on a model chosen for it from Anthropic, Google or OpenAI. A swap takes effect on the next call, and before one is made, every alternative is priced against that job’s real calls from the last 30 days.',
  ],
  hero: {
    src: vtAdminOverview,
    label: 'Overview',
    caption: 'Accounts, trips, how many are shared, and AI spend by day and by provider.',
    alt: 'The Vittles admin overview: trips created, upcoming and collaborative trips, a weekly chart of new accounts and trips, and AI cost by day and by provider.',
  },
  panels: [
    {
      src: vtAdminFlows,
      label: 'Flows',
      caption: 'The list of AI jobs, with the model, price and reasoning setting for each.',
      alt: 'The LLM flows table: trip discovery on Gemini 3.8 Flash, destination parse on Gemini 3.5 Flash-Lite, the wizard hint on Haiku 5.5, the trip hero line on GPT-6.1 Sol, recipe details on Haiku 5.5.',
    },
    {
      src: vtAdminModels,
      label: 'Models',
      caption: 'What trip discovery would cost on each AI model.',
      alt: 'The LLM models page pricing trip discovery per thousand calls and per month on each model, with Gemini 3.8 Flash marked in use.',
    },
    {
      src: vtAdminEmail,
      label: 'Email',
      caption: 'Every email Vittles sends, rendered with sample details, on desktop and phone.',
      alt: 'The email templates page showing the Alpha approved email: an illustrated tent in pine hills above “You’re in.”',
    },
  ],
};

const mealtripIdentity: Identity = {
  bg: '#111113',
  ink: '#fafafa',
  muted: '#9ca3af',
  rule: '#27272a',
  lead: 'Colour follows the kind of event: purple for a party, green for a trip. Yellow marks points, the host’s crown and invitations still waiting for an answer. In dark mode the purple lifts a few shades so it stays readable on the near-black ground. Inter sets the interface, and Playfair Display appears only on invitations and printed menus, in wide capitals and italics.',
  type: [
    {
      name: 'Playfair Display',
      role: 'Invitations',
      family: "'Playfair Display', Georgia, serif",
      weight: 400,
      track: '0.2em',
      glyphColor: '#c084fc',
      use: 'Invitation titles and printed menus, in widely spaced capitals with italic subtitles.',
      sample: 'IN THIS ECONOMY? YES.',
      sampleStyle: 'normal',
      sampleSize: '26px',
    },
    {
      name: 'Inter',
      role: 'Interface',
      family: "'Inter', sans-serif",
      weight: 400,
      track: '0',
      glyphColor: '#fafafa',
      use: 'Every screen outside the invitations.',
      sample: 'Plan food for your beach weekend.',
      sampleStyle: 'normal',
      sampleSize: '20px',
    },
  ],
  colors: [
    { name: 'Night', hex: '#111113', role: 'The dark-mode ground.' },
    { name: 'Surface', hex: '#18181b', role: 'Cards and panels.' },
    { name: 'Text', hex: '#fafafa', role: 'Headlines and body copy in dark mode.' },
    { name: 'Party', hex: '#9333ea', role: 'Parties, and the primary action.' },
    { name: 'Party, dark', hex: '#c084fc', role: 'The same purple, lifted for a dark ground.' },
    { name: 'Trip', hex: '#16a34a', role: 'Trips.' },
    { name: 'Yellow', hex: '#facc15', role: 'Points, the host’s crown, pending invitations.' },
  ],
};

export const PROJECTS_V2: ProjectV2[] = [
  {
    id: 'vittles',
    n: '01',
    name: 'Vittles',
    year: '2026',
    status: 'Public alpha',
    tag: 'Group meal planning for backpacking and camping trips.',
    cover: vittlesPoster,
    coverAlt: 'A lit tent under a starry sky in a pine valley, with Vittles’ line “Eat well. Go far. Together.”',
    coverPos: '50% 60%',
    sigAt: 'top',
    signature: 'vittles',
    para: 'Feeding six people for four days in the backcountry is a scheduling problem with weight limits. Vittles lays the trip out day by day, generates meal plans with an LLM pipeline, scales portions to the crew, and keeps dietary needs applied across the whole plan rather than one meal at a time. Solo build, product design through deployment: a TypeScript monorepo, plus a small Python service that makes the PDF trip brief.',
    notes: [
      { label: 'The problem', body: 'Trip food gets planned in a shared spreadsheet that nobody updates. Dietary restrictions get remembered at the trailhead, and somebody always carries too much.' },
      { label: 'Product decisions', body: 'Dietary needs are a property of the trip, not a filter on a recipe. Every recipe carries calories per ounce alongside calories per serving, because weight is the real currency.' },
      { label: 'Tech', body: 'React and TypeScript in a monorepo, Hono API, PostgreSQL, LLM pipelines for meal-plan generation and multi-format trip import. A Python service running WeasyPrint makes the PDF trip brief.' },
    ],
    stack: 'React · TypeScript · Hono · PostgreSQL · LLM pipelines',
    url: 'https://getvittles.com',
    cta: 'Visit getvittles.com',
    shots: [
      {
        src: vittlesChapters,
        caption: 'Four sections of the landing page',
        alt: 'Four landing-page chapters: a group chat with four jars of peanut butter, a meal plan, a shared packing list, and an invite.',
      },
      {
        src: vittlesElevation,
        caption: 'The overview page for a backpacking trip, with the route’s elevation profile',
        alt: 'Vittles’ overview for a six-day trip from Carson Pass, with the route’s elevation profile laid over a photo of the peaks and a strip of days beneath.',
      },
      {
        src: vittlesReadiness,
        caption: 'The trip readiness card, for a solo trip and a group trip',
        alt: 'Two trip-readiness cards. Each draws a flower with a petal per category — dietary, meals, gear, route, and for the group trip, members — beside a checklist.',
      },
      {
        src: vittlesWizard,
        caption: 'Four of the seven steps for creating a new trip',
        alt: 'Four new-trip screens cascading: trip type, trip basics with route-shape choices, three trip ideas, and dates over a photo of the chosen destination.',
      },
      {
        src: vittlesMap,
        caption: 'The route map in 3D, with its elevation profile',
        alt: 'A satellite terrain map with the route traced from the Carson Pass trailhead through the peaks, route totals on the left and an elevation profile below.',
      },
      {
        src: vittlesPhones,
        caption: 'The route map and trip readiness on a phone',
        alt: 'Two phones. One shows the route on satellite terrain above its elevation profile; the other shows a five-petal trip-readiness flower with members, dietary and meals listed beneath.',
      },
      {
        src: vittlesTripMeals,
        caption: 'A trip overview and its four-day meal plan',
        alt: 'A Vittles trip overview with a night-sky illustration of a tent and campfire, overlapped by a four-day meal grid for a Hendy Woods camping trip.',
      },
      {
        src: vittlesEmails,
        caption: 'Three emails: an alpha request received, a new request for me to review, and new messages on a trip',
        alt: 'Three Vittles emails under the same tent illustration: Request received, New alpha request, and 3 new messages on your trip.',
      },
    ],
    identity: vittlesIdentity,
    engineering: vittlesEngineering,
    backstage: vittlesAdmin,
  },
  {
    id: 'the-crumb',
    n: '02',
    name: 'The Crumb',
    year: '2025–2026',
    status: null,
    tag: 'A bake journal that reads your loaf and tells you what the crumb means.',
    cover: crumbPoster,
    coverAlt: 'A cut loaf of whole wheat raisin sourdough on a wooden board, with The Crumb’s verdict: “This is a well-fermented, well-executed loaf.”',
    coverPos: 'top',
    sigAt: 'bottom',
    signature: 'crumb',
    para: 'Sourdough has a slow feedback loop — change one variable, wait, observe, repeat. For new bakers it can be overwhelming and hard to know what went wrong when your loaf doesn’t turn out as expected. With The Crumb, you log a bake, photograph the loaf and get a structured read on timing, fermentation, crust and shaping, scored against the numbers, starter and ingredients you actually used. Owned product from start to finish. Product, design, front end, backend and deployment.',
    notes: [
      { label: 'The problem', body: 'A million things can go wrong when you bake sourdough. Advice online is confident, contradictory and untethered from your kitchen.' },
      { label: 'Product decisions', body: 'The verdict is always tied to the bake’s own variables, never generic advice. Scores are coarse on purpose — out of ten, four axes — so the tool reads as a second opinion, not a grade.' },
      { label: 'Tech', body: 'Claude Vision reads the crumb photos against the logged parameters. React and Tailwind front end, Hono API, PostgreSQL, deployed on Railway in Docker.' },
    ],
    stack: 'Claude Vision · React · Tailwind · Hono · PostgreSQL · Railway · Docker',
    url: 'https://thecrumb.app',
    cta: 'Visit thecrumb.app',
    shots: [
      {
        src: crumbProgression,
        caption: 'The home screen for a new user, after three loaves, and after six',
        alt: 'Three versions of The Crumb’s home screen: an invitation to log a first bake; a row of three crumb photos; and a timeline of six loaves marked good crumb or still dialing in.',
        layers: [
          { src: crumbL0, label: 'Day one', x: '5%', y: '5.83%' },
          { src: crumbL1, label: 'Three loaves', x: '23.13%', y: '29.17%' },
          { src: crumbL2, label: 'Six loaves', x: '41.25%', y: '52.5%' },
        ],
      },
      {
        src: crumbPhones,
        caption: 'The home screen, a loaf’s results, and the aliquot calculator on a phone',
        alt: 'Three phones: The Crumb’s home screen with three loaves; a loaf’s fermentation marked just right above scores for crumb, crust, oven spring and shaping; and the aliquot calculator saying to mark the jar at 2.25 inches.',
        deal: 'phones',
        layers: [
          { src: crumbMHome, x: '10.5%', y: '16%' },
          { src: crumbMReading, x: '37.5%', y: '11%' },
          { src: crumbMAliquot, x: '64.5%', y: '16%' },
        ],
      },
      {
        src: crumbDiagnosis,
        caption: 'The results for one loaf: how well it fermented, and four scores out of ten',
        alt: 'Three crumb diagrams from under-proofed to over-proofed, with this bake marked just right, above scores of 8 for crumb, 9 for crust, 8 for oven spring and 8 for shaping.',
      },
      {
        src: crumbEcosystem,
        caption: 'The starter ecosystem, a simulation of the yeast and bacteria in a sourdough starter',
        alt: 'The starter ecosystem simulation running, beside Phoebe the dough saying she may have peaked two hours ago.',
      },
    ],
    identity: crumbIdentity,
    engineering: crumbEngineering,
    character: lev,
  },
  {
    id: 'sizer',
    n: '03',
    name: 'Sizer',
    year: '2026',
    status: null,
    tag: 'Will your carry-on fit? Sizer answers the question for every airline, every bag, every leg of your trip.',
    cover: sizerPoster,
    coverAlt: 'A graphite carry-on inside a brushed-metal sizing frame marked 21.7 by 13.8 inches, beside Sizer’s line “Measure twice. Fly once.”',
    coverPos: '50% 50%',
    sigAt: 'bottom',
    signature: 'sizer',
    para: '“Carry-on” is not a functional label that you can trust. The 83 airlines we have compiled publish seventeen different cabin limits, from 40 × 30 × 20 cm to 56 × 45 × 25 cm, and a product listing may or may not be counting the wheels — exactly the part a gate agent will measure. Sizer answers what the search box cannot: your bag, your airline, the fare you actually clicked. It also names the leg of your trip that ruins it, which is never the leg you were worried about.',
    notes: [
      { label: 'The problem', body: 'Most of the places on the internet that are answering this question are trying to sell you a bag.  The airlines publish their own guidelines and then bury it three clicks into a fare table. ChatGPT and Claude can do a decent job but they can also get confused by all the sites out there with conflicting information.' },
      { label: 'Product decisions', body: 'Establish trust. Always show sources. Link to the airline and the bag maker. Allow for custom bags. Keep the design clean and functional.' },
      { label: 'Tech', body: 'Astro with Preact islands, Tailwind, Three.js for the luggage visualisation, deployed static to Cloudflare Workers. The sizing engine is a standalone module with over 600 tests.' },
    ],
    stack: 'Astro · TypeScript · Preact · Tailwind · Cloudflare Workers',
    url: 'https://sizer.phranque-y.workers.dev',
    cta: 'Visit Sizer',
    shots: [
      {
        src: sizerTrip,
        caption: 'The trip checker, with one bag checked against three flights',
        alt: 'Sizer’s trip checker with United, Lufthansa and easyJet flights and the Calpak Luka Carry-On, answering “Tight” with front and side drawings of the bag against United’s limit.',
      },
      {
        src: sizerFares,
        caption: 'Trip checker results for the same trip on two easyJet fares, Basic and Plus',
        alt: 'Two trip verdicts side by side: “No cabin bag” in red for easyJet Basic, and “Tight” in olive for easyJet Plus.',
      },
      {
        src: sizerBag,
        caption: 'A bag’s page, with a 3D view of the bag inside Lufthansa’s size limit',
        alt: 'The Calpak Luka Carry-On page with a 3D bag inside a dark green frame for Lufthansa Economy, marked Tight, beside its dimensions and a size comparison table.',
      },
      {
        src: sizerCompat,
        caption: 'The list of airlines a bag fits, on each airline’s cheapest economy fare',
        alt: 'An airline compatibility list for North America: Fits for Aeroméxico, American, Delta, JetBlue and Southwest, No cabin bag for Frontier, Unknown for United.',
      },
      {
        src: sizerGuide,
        caption: 'A section of the guide comparing personal item, cabin bag and checked bag sizes',
        alt: 'Personal item 40×30×20, cabin bag 55×40×23 and checked bag 90×75×43, drawn as boxes to scale.',
      },
      {
        src: sizerFurther,
        caption: 'The home page’s list of the carry-ons that fit the most airlines',
        alt: 'Three carry-ons under “Carry-ons that go further.”: the Eagle Creek Cargo Hauler XT fits 95% of airlines, 70 of 74; the Calpak Luka and Herschel Heritage Hardshell each fit 81%, 60 of 74.',
      },
    ],
    identity: sizerIdentity,
    engineering: sizerEngineering,
  },
  {
    id: 'mealtrip',
    n: '04',
    name: 'MealTrip',
    year: '2025',
    status: 'Unshipped experiment',
    tag: 'Meal planning for every scenario at once. It got out of hand.',
    cover: mealtripCover,
    coverAlt: 'The MealTrip landing page headline: Plan food for your beach weekend, under a badge reading Your all-in-one food planning hub, with buttons to start planning or see how it works.',
    coverPos: 'center',
    coverBox: [0.229, 0.248, 0.76, 0.785],
    coverGround: '#050915',
    sigAt: 'bottom',
    signature: 'mealtrip',
    para: 'It started reasonably: make a group food planner more fun than a spreadsheet. Then one stream of consciousness inspired ill-defined prompt after another. It became one planner for any eating situation — weeknights, dinner parties, road trips, backpacking, restrictions, budgets. Confetti. Animal sounds. Every scenario made the data model more general and the interface less usable, until it could describe any meal plan and help with none. Queries started getting slow, and I was the only user! I stopped before launch. Vittles is what that lesson turned into.',
    notes: [
      { label: 'The problem', body: 'I chased novelty instead of product definition. Things that would have taken a week took an hour, and that was the trap.' },
      { label: 'Product decisions', body: 'The useful decision was the one to stop. This project was a learning experience, not a product.' },
      { label: 'Tech', body: 'React, Tailwind, Next.js — deployed on Vercel.' },
    ],
    stack: 'Next.js · React · TypeScript · Prisma · PostgreSQL · Tailwind · Vercel',
    url: null,
    cta: null,
    shots: [
      {
        src: mealtripPile,
        caption: 'Six parts of a party plan: FAQ, drinks, guest invites, recipes by diet, suggested supplies and past guests',
        alt: 'MealTrip panels piled at angles: an FAQ answer on seeing what others bring; an empty Drinks list; Manage Invites with no guests yet; a donut of recipes by diet; a list of suggested supplies; and a row of emoji avatars under Your Community.',
        deal: 'pile',
        layers: [
          { src: mealtripPFaq, x: '4%', y: '5%', w: '48%', r: -4 },
          { src: mealtripPDrinks, x: '54%', y: '3%', w: '38%', r: 3 },
          { src: mealtripPBreakdown, x: '6%', y: '42%', w: '36%', r: 2.5 },
          { src: mealtripPInvites, x: '65%', y: '30%', w: '28%', r: -3 },
          { src: mealtripPSuggestions, x: '30%', y: '36%', w: '33%', r: -1.5 },
          { src: mealtripPCommunity, x: '24%', y: '72%', w: '52%', r: 1.5 },
        ],
      },
      {
        src: mealtripWizard,
        caption: 'The first step of setting up a house party',
        alt: 'A House Party chip with a Change link, above the heading Just a few more details and a progress bar on step one of two.',
      },
      {
        src: mealtripTemplates,
        caption: 'The list of party templates',
        alt: 'The event bar set to Party, with a list of templates open: Potluck, House Party, Picnic or BBQ, Dinner Party and Kids Party.',
      },
      {
        src: mealtripKitchen,
        caption: 'My Kitchen, the page of saved recipes imported from other sites',
        alt: 'My Kitchen showing recipe cards for cioppino, a vegan chocolate cake and a Tom Collins, each tagged with the site it came from.',
      },
      {
        src: mealtripLock,
        caption: 'The beta’s lock screen, which takes a passcode of five emoji',
        alt: 'A lock screen asking for five emoji in the correct order, above a grid of twenty emoji. The chosen emoji are blurred.',
      },
      {
        src: mealtripGoodbye,
        caption: 'The sign-out screen, which shows a random goodbye',
        alt: 'A sign-out screen with a purple waving hand, the word Cheerio!, Thanks for using MealTrip! See you next time, and a countdown to the login page.',
      },
    ],
    identity: mealtripIdentity,
    engineering: mealtripEngineering,
  },
];

export const getProject = (id: string) => PROJECTS_V2.find((p) => p.id === id);
