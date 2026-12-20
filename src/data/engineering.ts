// The engineering plate for each case study: how the product is put together,
// the decisions behind it, how it is tested and where models are used.
// Stat values are design constants of each product, not repo counts: a number
// that moves with every commit is out of date as soon as it ships.

export interface EngStat {
  v: string;
  l: string;
}

export interface EngItem {
  t: string;
  b: string;
}

export interface EngLayer {
  layer: string;
  tools: string;
  note: string;
}

export interface Engineering {
  /** Colour of the diagram's highlighted box and the stat numerals. */
  accent: `#${string}`;
  lead: string;
  /** Caption under the "How it fits" diagram. Absent: no diagram. */
  caption?: string;
  stats: EngStat[];
  decisions: EngItem[];
  testing: EngItem[];
  inApp: EngItem[];
  inBuild: EngItem[];
  stack: EngLayer[];
}

export const vittlesEngineering: Engineering = {
  accent: '#276244',
  lead: 'Three services on Railway, behind Cloudflare: the web app, the API, and a private service that renders trip PDFs. Only the API talks to a model, the database or a member’s details, so cost and privacy are handled in one place.',
  caption: 'Every model call goes through the API. It looks up the job’s model, checks the budget and strips out names before calling Claude, GPT or Gemini, then records what the call cost.',
  stats: [
    { v: '3', l: 'model providers, chosen per job' },
    { v: '$20', l: 'per million output tokens, the most a meal job may cost' },
    { v: '0', l: 'queues: background jobs run inside the API' },
    { v: '1 GB', l: 'the memory a PDF render had to stay under' },
  ],
  decisions: [
    {
      t: 'No queue, no Redis',
      b: 'Background jobs run inside the API, and rate limits and caches live in Postgres. Each service left out is one less thing to run, pay for and keep in step.',
    },
    {
      t: 'Cookies stay first-party',
      b: 'Cloudflare sends /api to the API and everything else to the web app, so the browser sees one site. The web server calls the API over Railway’s private network and passes the visitor’s session along, so rate limits see the real visitor.',
    },
    {
      t: 'The PDF engine won a benchmark',
      b: 'WeasyPrint and Vivliostyle were scored on accessible PDF output, peak memory under 1 GB and render time. WeasyPrint won. It runs as a private service with no public address, and it refuses scripts and outside fetches.',
    },
    {
      t: 'A pasted link can’t reach inside',
      b: 'A recipe link is fetched only after every redirect is checked against private addresses, so it can’t be used to reach the servers behind the app. Phone numbers are encrypted, with keys that can be rotated.',
    },
  ],
  inApp: [
    {
      t: 'A model per job, under a price ceiling',
      b: 'Meal planning, trip discovery and fourteen other jobs each name a default model. The meal jobs can’t use one that costs more than $20 per million output tokens, and a test fails if a default does. An admin can move a job to another model without a deploy.',
    },
    {
      t: 'Every paid call records its cost',
      b: 'Tokens, reasoning tokens, the estimated cost in dollars and the prompt version go into one table. Monthly budgets per provider, a daily ceiling per member and a switch that pauses all AI are built on it.',
    },
    {
      t: 'Names never reach a model',
      b: 'Before any prompt is sent, members’ names become labels, and email addresses and phone numbers are removed.',
    },
    {
      t: 'Plans start from recipes people approved',
      b: 'The planner fills each meal from the recipe library first and writes a new recipe only where nothing fits, within a fixed time limit. The old plan stays until the new one is ready, and every new recipe is flagged for review.',
    },
  ],
  testing: [
    {
      t: 'Every test worker gets its own Postgres',
      b: 'API tests run against a real Postgres database, a separate one for each test worker, so the database is never mocked and no two tests share data.',
    },
    {
      t: 'The whole trip, in a real browser',
      b: 'Playwright walks through signing in, setting up, creating a trip, joining one, planning meals, the shopping and packing lists, and a trip that has ended.',
    },
    {
      t: 'Paid calls are tested on purpose',
      b: 'Tests that call Claude, GPT or Gemini sit in their own suite, which refuses to start unless asked. It runs before a release, never in CI, and CI holds no model keys.',
    },
    {
      t: 'Types are checked separately',
      b: "The test runner strips types without checking them, so CI runs the type checker on its own. It skips test jobs for whichever side of the app didn't change.",
    },
  ],
  inBuild: [
    {
      t: 'Built with Claude Code and Cursor',
      b: 'The agents do the typing. The specs, the reviews and the decisions about what ships are mine.',
    },
    {
      t: 'A spec, a plan, then one agent per task',
      b: 'Every feature starts as a written spec. A plan is carried out a task at a time by a fresh agent, and a second agent reviews each task before the next one starts.',
    },
    {
      t: 'Rules written from mistakes',
      b: 'The instructions agents read grow from what reviews catch: check every literal claim before writing it, record the cost of any new paid call, and update the architecture diagram in the same commit as the change.',
    },
    {
      t: 'Nothing deploys past a failing check',
      b: 'CI runs lint, types, the API tests against a real Postgres, the web tests in three shards, and a check that the migrations match the schema. Railway waits for it.',
    },
  ],
  stack: [
    {
      layer: 'Interface',
      tools: 'React 19, React Router 8, Tailwind 4, TanStack Query',
      note: 'Pages rendered on a small Hono server.',
    },
    {
      layer: 'Maps',
      tools: 'Mapbox GL, d3-geo, Open-Meteo, USGS',
      note: 'Route maps with contour lines, water, trails and elevation.',
    },
    {
      layer: 'API',
      tools: 'Hono 4, Drizzle, Postgres 17, Better Auth, Zod 4',
      note: 'Sign-in with a password, an emailed code or Google.',
    },
    {
      layer: 'AI',
      tools: 'Vercel AI SDK with Claude, GPT and Gemini',
      note: 'Claude’s web search checks the rules for camping on public land.',
    },
    {
      layer: 'Documents',
      tools: 'WeasyPrint, Satori',
      note: 'Printable trip packets, and the image shown when a link is shared.',
    },
    {
      layer: 'Running it',
      tools: 'Railway, Cloudflare, GitHub Actions, Resend, Bugsink',
      note: 'Errors go to a self-hosted Bugsink.',
    },
  ],
};

export const crumbEngineering: Engineering = {
  accent: '#8b5a2b',
  lead: 'A React app and a Hono API over Postgres, with every query and every migration written by hand in SQL. Claude does two jobs, reading a photo of the crumb and talking as Lev, and both answer in a form the code checks before a baker sees it.',
  caption: 'The API runs each of Lev’s replies through the same steps the browser uses, from one shared package, so anything it lets through is something the browser can draw.',
  stats: [
    { v: '5', l: 'past bakes sent with every diagnosis' },
    { v: '6', l: 'kinds of block Lev can write' },
    { v: '15 min', l: 'the life of a sign-in link' },
    { v: '85%', l: 'test coverage required of the baking maths' },
  ],
  decisions: [
    {
      t: 'SQL instead of an ORM',
      b: 'Queries are written by hand and parameterised, and each migration is a plain SQL file. What runs against the database is exactly what is in the repo.',
    },
    {
      t: 'Sign-in written in-house',
      b: 'An emailed link that works once and lasts 15 minutes, then a session cookie that renews for 30 days. There are no passwords to store.',
    },
    {
      t: 'Lev is maths, not a 3D model',
      b: 'He is a sphere reshaped every frame to breathe, squash and lean, with a cartoon shader and an outline. His moods and hops are plain code with their own tests. He loads only on a wide screen with a mouse and WebGL2, stops drawing when scrolled away, and appears as a drawing everywhere else.',
    },
    {
      t: 'The baking maths is its own library',
      b: 'Bulk-ferment time, dough temperature, hydration and levain timing live in a package with no dependencies, set up to publish under MIT. Bulk time comes back as a range of 20% either side, because a starter never runs to the minute.',
    },
  ],
  inApp: [
    {
      t: 'A diagnosis is a form, not an essay',
      b: 'The photo goes to Claude with the bake’s flour, hydration, temperatures and proof, and the last five diagnosed bakes of the same recipe. The answer must use a fixed set of labels and is validated. If retries run out, the baker gets a plain fallback rather than an error.',
    },
    {
      t: 'Lev can only write what the app can draw',
      b: 'His replies are built from six kinds of block: callout, schedule, formula, comparison, chart and recipe. The compiler rejects any the browser would strip out. He writes search terms rather than links, so he can’t invent one.',
    },
    {
      t: 'Limits that hold when two requests arrive at once',
      b: 'Every call logs its tokens and cost. Each baker’s daily limit is checked and counted in one Postgres statement, so two requests can’t both slip under it.',
    },
    {
      t: 'Checked against the real model',
      b: 'Evals call Claude itself before a prompt changes. Bakers can rate a diagnosis, and the ratings are reviewed in the admin.',
    },
  ],
  testing: [
    {
      t: 'Routes tested without a database',
      b: 'API tests replace the database with stubs, so they test what a request does: validation, who may see what, and which error comes back.',
    },
    {
      t: 'Screens tested the way people use them',
      b: 'Web tests use Testing Library in jsdom. They click and type, rather than reaching into components.',
    },
    {
      t: 'The baking maths has its own pipeline',
      b: 'The shared maths package has separate CI: tests, at least 85% coverage, and a check that the published package carries no test files.',
    },
  ],
  inBuild: [
    {
      t: 'Built with Claude Code and Cursor',
      b: 'Design specs come first, before an agent touches the code they describe.',
    },
    {
      t: 'Every commit passes the same gate',
      b: 'Biome, the type checker and the tests run before a commit lands, whoever wrote it. The baking library has its own CI, with coverage and packaging checks.',
    },
  ],
  stack: [
    {
      layer: 'Interface',
      tools: 'React 19, Vite, TanStack Router and Query, Tailwind',
      note: 'Typed routes, generated from the files.',
    },
    {
      layer: 'Drawing',
      tools: 'three.js, d3, Canvas',
      note: 'Lev in 3D, the charts in his replies, and the starter simulation.',
    },
    {
      layer: 'API',
      tools: 'Hono 4 on Node, Postgres, plain SQL',
      note: 'Streams Lev’s replies to the browser as they are written.',
    },
    {
      layer: 'AI',
      tools: 'Claude Sonnet through the Vercel AI SDK, OpenAI images',
      note: 'Claude for diagnosis and chat, OpenAI for recipe pictures.',
    },
    {
      layer: 'Running it',
      tools: 'Railway, Cloudflare, GitHub Actions, Resend',
      note: 'The API, the web app and Postgres on Railway.',
    },
  ],
};

export const sizerEngineering: Engineering = {
  accent: '#1d4e89',
  lead: 'A static site with no server. Every bag page’s verdict is worked out when the site is built, and the trip checker runs the same engine in the traveller’s browser. The engine knows nothing about pages, files or units, so it can run in both places.',
  caption: 'One engine, run twice: when the site is built, for every bag page, and in the browser, for your own trip. Nothing runs on a server.',
  stats: [
    { v: '0', l: 'servers: every page is built ahead of time' },
    { v: '0.3 cm', l: 'the only allowance for measuring error' },
    { v: '4', l: 'levels of airline strictness' },
    { v: '4 kB', l: 'for the airline picker, where React would be 45' },
  ],
  decisions: [
    {
      t: 'A bag can be turned',
      b: 'The bag’s sides and the airline’s limits are both sorted longest to shortest before they are compared, so a bag that fits on its side fits. A limit on the total of the three sides is checked separately.',
    },
    {
      t: 'When an airline disagrees with itself, the stricter number wins',
      b: 'United prints 22 × 14 × 9 in beside 56 × 35 × 23 cm, but 14 in is 35.56 cm. Both are kept, and the smaller one is used for each side.',
    },
    {
      t: 'Strict airlines get less benefit of the doubt',
      b: 'How far over the limit a bag can be before it counts as risky depends on how strictly the airline checks: 5, 3, 1.5 or 0 cm. An airline nobody has researched is treated as strict. A soft bag gets a warning, never extra room; counting the squeeze as room once changed one bag’s verdict at nine airlines.',
    },
    {
      t: 'A rule without a source isn’t published',
      b: 'Each airline record needs a link to the airline’s own page and the date it was checked, or validation fails. Every change replays a set of saved verdicts, and they have to come out identical.',
    },
  ],
  inApp: [
    {
      t: 'None',
      b: 'Every verdict comes from the engine and the cited rules, so the same bag and airline always get the same answer.',
    },
  ],
  testing: [
    {
      t: 'Properties, not only examples',
      b: 'The fit rules are tested for what must always hold. No measurement falls through at any strictness. A stricter airline is never more lenient. A bigger bag never does better. A rounding difference never fails a bag.',
    },
    {
      t: 'Every bug becomes a test',
      b: 'Running real data through the rules found three bugs: a gap that let a bag 2 cm over on Lufthansa through, a bag failed by 0.01 cm after converting inches, and one flat allowance for Southwest and Ryanair alike. Each is a test now.',
    },
    {
      t: 'Nothing to install',
      b: 'Tests use Node’s own test runner, with jsdom for the pages. The engine has no DOM and no I/O, so most tests are plain function calls.',
    },
  ],
  inBuild: [
    {
      t: 'Built with Claude Code, mostly as research',
      b: 'Most of the work wasn’t code. It was reading airline sites for their carry-on limits and luggage makers’ sites for each bag’s detailed measurements, then putting every figure into one format.',
    },
    {
      t: 'Normalising what the sites say',
      b: 'Airlines give limits in centimetres, inches or both, and the two don’t always agree. Makers give an overall size, a packing size or a figure with no label. Each measurement is ranked by where it came from, and only a measured or overall size can put a bag on the recommended list.',
    },
  ],
  stack: [
    {
      layer: 'Site',
      tools: 'Astro 7 with Preact, Tailwind 4',
      note: 'Static pages, built ahead of time, with Preact only where a page has to respond.',
    },
    {
      layer: 'Picker',
      tools: 'Preact, Downshift',
      note: 'The airline search. The trip checker adds and removes a picker for each leg as the trip changes, so it mounts them itself rather than as fixed islands.',
    },
    {
      layer: '3D',
      tools: 'three.js',
      note: 'The fit view, loaded only when a bag is on screen. It shows the engine’s verdict and never works one out.',
    },
    {
      layer: 'Hosting',
      tools: 'Cloudflare Workers, static files only',
      note: 'The deploy is spelled out in full, after Wrangler once quietly switched it to server rendering.',
    },
    {
      layer: 'Checks',
      tools: 'Node’s test runner, jsdom, Biome',
      note: 'One command runs lint, tests, the verdict replay, data validation and the build.',
    },
  ],
};

export const mealtripEngineering: Engineering = {
  accent: '#0b5c55',
  caption: 'Each food’s diet tags come from three facts about it: its USDA food group, its allergens and its animal products. Food and recipe cards show them, and search filters by them.',
  lead: 'A fun little experiment that kept growing, until one Next.js app covered trips, parties, recipes, drinks and games. Measuring which parts people actually used decided what Vittles would be.',
  stats: [],
  decisions: [
    {
      t: 'Six diet tags from three facts',
      b: 'Vegan, vegetarian, pescatarian, gluten-free, dairy-free and nut-free are worked out from a food’s USDA group, its allergens and whether it comes from an animal. Coconut is kept apart from tree nuts on purpose.',
    },
    {
      t: 'Tag what people use first',
      b: 'A script ranked the catalogue by how often each item appeared in real trips and parties. 81 items covered that use, so those were tagged first instead of the whole catalogue.',
    },
    {
      t: 'Deploys that cope with a live database',
      b: 'When Prisma meets a production database it has never tracked, the deploy step baselines it instead of failing. The first prototype ran on SQLite; as it grew, live data moved to Postgres and through a second version of the meal grid.',
    },
    {
      t: 'Sign-in by text message',
      b: 'Sign-in moved from iron-session to Better Auth, with codes sent through Twilio. The old session cookie kept working during the switch.',
    },
  ],
  inApp: [
    {
      t: 'None',
      b: 'Recipes are imported from any page that publishes them in the standard recipe format, read directly rather than by a model.',
    },
  ],
  testing: [
    {
      t: 'Components built in isolation',
      b: 'Each component is built in Storybook, which runs its stories as tests and checks them for accessibility problems.',
    },
    {
      t: 'Behaviour tested through the page',
      b: 'Vitest and Testing Library drive components the way someone would use them, by clicking and typing.',
    },
  ],
  inBuild: [
    {
      t: 'Built with Claude Code',
      b: 'Guided by a detailed instructions file, and a review agent that traced each change from the click to the database and back.',
    },
    {
      t: 'Cheap to add, so everything was added',
      b: 'With agents, every idea cost an afternoon, so the app grew in every direction at once.',
    },
  ],
  stack: [
    {
      layer: 'App',
      tools: 'Next.js 16, React 19, Tailwind 4, Radix, TanStack Query',
      note: 'One app for the pages, the API and the admin.',
    },
    {
      layer: 'Data',
      tools: 'Prisma 6, Postgres',
      note: 'One schema for trips, parties and a shared food catalogue.',
    },
    {
      layer: 'Sign-in',
      tools: 'Better Auth, Twilio',
      note: 'Codes by text message, with consent recorded.',
    },
    {
      layer: 'Content',
      tools: 'next-intl, React Email, Resend, cheerio',
      note: 'English and Spanish, invite emails, and recipe import.',
    },
    {
      layer: 'Running it',
      tools: 'Vercel, Vitest, Storybook, PostHog',
      note: 'Component tests run in a real browser.',
    },
  ],
};
