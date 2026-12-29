// The five stages of the process section, and what they say for each kind of work.
// To add a need, append to NEEDS and give it colours in process.css. Anything it
// leaves out, a line or a whole stage, comes from BASE.
// To add a project, append it to a need's `projects`; it may skip stages.

/** The “I need” choice and the panel under each stage. Off: the five stages are plain text. */
export const SHOW_PANELS: boolean = false;

export const STAGES = ['Frame', 'Define', 'Design', 'Build', 'Launch'] as const;
export type StageName = (typeof STAGES)[number];

type Size = { h: number; w: number }; // cm
export type Limit = Size & { name: string };

export type Figure =
  | { type: 'sort'; cols: { title: string; notes: string[] }[] }
  | { type: 'plot'; now: string[]; later: string[]; zone: string }
  | { type: 'cards'; cards: { art: 'sketch' | 'layout' | 'proto' | 'words' | 'page' | 'phone'; title: string; note: string }[]; again: string }
  | { type: 'slices'; rows: string[]; name: string; ok: string }
  | { type: 'routes'; from: string; to: string; rows: { title: string; note: string; to: string }[] }
  | { type: 'pages'; ideas: string[]; home: string; pages: { name: string; job: string }[] }
  | { type: 'edit'; label: string; was: string; now: string }
  | { type: 'checks'; rows: string[]; end: string }
  | { type: 'bags'; bag: Size; limits: Limit[] }
  | { type: 'flow'; inputs: string[]; check: string; answers: { name: string; tone: string }[] }
  | { type: 'trip'; bag: Size; limits: Limit[] }
  | { type: 'engine'; steps: { name: string; note: string }[]; saved: string; uses: { name: string; note: string }[] }
  | { type: 'loop'; steps: [string, string, string]; found: string[]; after: string };

export interface Stage {
  /** The line under the stage's name. */
  summary: string;
  title: string;
  body: string;
  ask: string[];
  end: string[];
  figure: Figure;
  caption: string;
}
export interface ProjectStage { title: string; figure: Figure; caption: string }
export interface ProcessProject { name: string; stages: Partial<Record<StageName, ProjectStage>> }
export interface Need {
  id: string;
  /** Finishes the sentence “I need …”. */
  label: string;
  headline: string;
  stages: Partial<Record<StageName, Partial<Stage>>>;
  projects: ProcessProject[];
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n: number) => WORDS[n] ?? String(n);
const Word = (n: number) => word(n).replace(/^./, (c) => c.toUpperCase());

export const BASE: Record<StageName, Stage> = {
  Frame: {
    summary: 'The idea, audience and constraints',
    title: 'What are we really solving?',
    body: 'I start by listening. An idea usually arrives with a solution attached, so I work back to the problem: who has it, what they do about it today, and what makes it hard. Then I write down what can’t change.',
    ask: ['Who needs this most?', 'What do they do now?', 'What’s already decided?'],
    end: ['The problem in a sentence', 'Who it’s for', 'The limits'],
    figure: {
      type: 'sort',
      cols: [
        { title: 'Who it’s for', notes: ['First-time customers', 'The support team'] },
        { title: 'What’s hard', notes: ['It takes too many steps', 'Nobody trusts the numbers'] },
        { title: 'What can’t change', notes: ['The budget', 'The launch date', 'The systems in place'] },
      ],
    },
    caption: 'Loose notes, sorted into lists.',
  },
  Define: {
    summary: 'Scope, priorities and product flows',
    title: 'What goes in the first version?',
    body: 'I map what someone does from start to finish, and what the product has to know at each point. Then we weigh every feature by how much it helps and how much work it takes, and agree on what waits.',
    ask: ['What must work on day one?', 'What can wait?', 'What does it need to know?'],
    end: ['The main flow, step by step', 'An agreed first version', 'A list for later'],
    figure: { type: 'plot', now: ['The main task', 'Search', 'Accounts'], later: ['Sharing', 'Reports', 'Themes'], zone: 'First version' },
    caption: 'Features placed by how much they help and how much work they take.',
  },
  Design: {
    summary: 'Structure, interface and prototypes',
    title: 'Make it something people can try.',
    body: 'I sketch the structure, then move into the browser early. Real content goes in from the start, because a layout that works with sample text can break with the real thing. You try it, and I change it.',
    ask: ['What should people see first?', 'What if there’s no data yet?', 'Does it work on a phone?'],
    end: ['The page structure', 'A prototype to click', 'Type, colour and every state'],
    figure: {
      type: 'cards',
      cards: [
        { art: 'sketch', title: 'Sketch', note: 'What goes where' },
        { art: 'layout', title: 'Layout', note: 'With real content' },
        { art: 'proto', title: 'Prototype', note: 'Something to click' },
      ],
      again: 'Try it, change it, try it again',
    },
    caption: 'The same screen, further along each time.',
  },
  Build: {
    summary: 'Frontend, services and real data',
    title: 'Build it in working pieces.',
    body: 'Each piece goes all the way through, from the screen to the server, so you can use it as soon as it’s done. The riskiest piece goes first, while there’s still time to change the plan.',
    ask: ['What could go wrong?', 'Which rules can’t be wrong?', 'Who looks after it later?'],
    end: ['Something to try as it grows', 'Tests on the rules that matter', 'Code others can pick up'],
    figure: { type: 'slices', rows: ['Interface', 'Logic', 'Data', 'Hosting'], name: 'Piece', ok: 'Try it' },
    caption: 'Every piece includes a bit of everything, so every piece can be tried.',
  },
  Launch: {
    summary: 'Deploy, observe and improve',
    title: 'Put it out, then pay attention.',
    body: 'Real use turns up things no plan does. I watch for errors and for places people stop, then decide where each one belongs. Some are quick fixes. Some mean going back to the first question.',
    ask: ['Is it working for people?', 'Where do they stop?', 'What should we do next?'],
    end: ['A live product', 'A way to see what breaks', 'A short list for next time'],
    figure: {
      type: 'routes', from: 'What turns up', to: 'Where it goes',
      rows: [
        { title: 'Something breaks', note: 'An error or an odd case', to: 'Build' },
        { title: 'People get stuck', note: 'They stop at the same place', to: 'Design' },
        { title: 'They need something else', note: 'The question has changed', to: 'Frame' },
      ],
    },
    caption: 'What I learn goes back to the stage that can fix it.',
  },
};

// Height by width, from Sizer's records.
const BAG: Size = { h: 53.3, w: 34.9 };
const UNITED: Limit = { name: 'United', h: 55.9, w: 35 };
const LUFTHANSA: Limit = { name: 'Lufthansa', h: 55, w: 40 };
const LIMITS: Limit[] = [UNITED, LUFTHANSA, { name: 'Thai Airways', h: 56, w: 45 }, { name: 'Nordwind', h: 40, w: 30 }];
const INPUTS = ['Your bag', 'Your flights', 'Your fares'];
const ANSWERS = [
  { name: 'Fits', tone: 'good' }, { name: 'Tight', tone: 'tight' }, { name: 'Probably fine', tone: 'maybe' },
  { name: 'Risky', tone: 'risky' }, { name: 'Over', tone: 'bad' },
];
const BUGS = ['A bag 2 cm over on Lufthansa passed', 'A bag failed by 0.01 cm after converting inches', 'Southwest and Ryanair got the same allowance'];

const SIZER: ProcessProject = {
  name: 'Sizer',
  stages: {
    Frame: {
      title: 'Will my bag fit?',
      figure: { type: 'bags', bag: BAG, limits: LIMITS },
      caption: `One carry-on against ${word(LIMITS.length)} airlines’ limits, drawn to scale.`,
    },
    Define: {
      title: 'Which bag, which flight, which fare?',
      figure: { type: 'flow', inputs: INPUTS, check: 'Check every flight', answers: ANSWERS },
      caption: `${Word(INPUTS.length)} things to ask for, and ${word(ANSWERS.length)} possible answers.`,
    },
    Design: {
      title: 'One page, one answer.',
      figure: { type: 'trip', bag: BAG, limits: [UNITED, LUFTHANSA, { name: 'easyJet', h: 56, w: 45 }] },
      caption: 'The trip checker as a wireframe and finished.',
    },
    Build: {
      title: 'Get the rules right once.',
      figure: {
        type: 'engine',
        steps: [{ name: 'Research', note: 'Airline pages' }, { name: 'Records', note: 'Each with a source' }, { name: 'Fit engine', note: 'The rules' }],
        saved: 'Saved answers, checked on every change',
        uses: [{ name: 'Built pages', note: 'Every bag' }, { name: 'Browser', note: 'Your trip' }],
      },
      caption: 'One set of rules, used in both places and checked on every change.',
    },
    Launch: {
      title: 'Real use finds the rest.',
      figure: { type: 'loop', steps: ['Ship', 'Watch', 'Fix'], found: BUGS, after: 'Fixed, and now a test' },
      caption: `${Word(BUGS.length)} bugs that only real airline data turned up.`,
    },
  },
};

const PAGES = [
  { name: 'About', job: 'Who you are' }, { name: 'What we do', job: 'How it helps' },
  { name: 'News', job: 'What’s on' }, { name: 'Contact', job: 'How to reach you' },
];
const IDEAS = ['Home', 'Our story', 'About', 'What we do', 'Mission', 'Gallery', 'News', 'Links', 'Contact', 'FAQ'];

export const NEEDS: Need[] = [
  { id: 'product', label: 'a new product', headline: 'From an unclear idea to a working product.', stages: {}, projects: [SIZER] },
  {
    id: 'website', label: 'a website', headline: 'From a blank page to a site you can run.', projects: [],
    stages: {
      Frame: {
        summary: 'The visitors, the message and the budget',
        title: 'Who is it for, and what do they need?',
        body: 'Most people come to a site for one or two things. I find out who they are and what they came to do, and we decide what you’d like them to do next. The budget, the date and what you already have go on the same page.',
        ask: ['Who visits, and why?', 'What should they do next?', 'What do you already have?'],
        end: ['Who the site is for', 'What each visitor came to do', 'A budget and a date'],
        figure: {
          type: 'routes', from: 'Who visits', to: 'What they came for',
          rows: [
            { title: 'Someone new', note: 'They’ve just heard of you', to: 'See what you do' },
            { title: 'Someone who knows you', note: 'They’ve been here before', to: 'Check the details' },
            { title: 'Someone who’s ready', note: 'They’ve made up their mind', to: 'Get in touch' },
          ],
        },
        caption: 'Different visitors, and the one thing each of them needs to find.',
      },
      Define: {
        summary: 'Pages, content and who writes them',
        title: 'Which pages do you need?',
        body: 'Usually fewer than you think. We list everything the site could have, then keep the pages with a clear job. Each one gets an owner, because missing words hold up more sites than missing code.',
        ask: ['What is each page for?', 'Who will write it?', 'What can we leave out?'],
        end: ['A short list of pages', 'Who writes what, and by when', 'A list for later'],
        figure: { type: 'pages', ideas: IDEAS, home: 'Home', pages: PAGES },
        caption: `${Word(IDEAS.length)} ideas for pages, cut to ${word(PAGES.length + 1)}.`,
      },
      Design: {
        summary: 'Words, layout and type',
        title: 'Start with the words.',
        body: 'I design around your real words and photos, so nothing has to be squeezed in later. You see it in a browser and on a phone early, and we adjust it together until it sounds and looks like you.',
        ask: ['What should people read first?', 'Does it sound like you?', 'Can everyone read it?'],
        end: ['A design for every kind of page', 'Type, colour and photos', 'A version to try on your phone'],
        figure: {
          type: 'cards',
          cards: [
            { art: 'words', title: 'Words', note: 'What you want to say' },
            { art: 'page', title: 'Page', note: 'Laid out to suit them' },
            { art: 'phone', title: 'Phone', note: 'Where many will see it' },
          ],
          again: 'Read it, change it, read it again',
        },
        caption: 'One page, from plain text to a finished layout.',
      },
      Build: {
        summary: 'Fast pages you can edit',
        title: 'Make it easy to update.',
        body: 'I build pages that load quickly, work with a keyboard and a screen reader, and don’t need much looking after. The parts that change often are set up so you can edit them yourself.',
        ask: ['What will change often?', 'Who will update it?', 'What does it cost to run?'],
        end: ['A fast, accessible site', 'A simple way to edit it', 'Low running costs'],
        figure: { type: 'edit', label: 'Opening hours', was: 'Closed for the season', now: 'Open Tuesday to Friday' },
        caption: 'Change the words, save, and the page is up to date.',
      },
      Launch: {
        summary: 'Go live, hand over, keep it current',
        title: 'Hand over the keys.',
        body: 'I move the site to your address, make sure old links still work, and check that search engines can find it. Then I walk you through it, so the site doesn’t depend on me.',
        ask: ['Do the old links still work?', 'Who has the logins?', 'Who do you call for help?'],
        end: ['A live site at your address', 'Every login, in your name', 'A short guide to updating it'],
        figure: {
          type: 'checks',
          rows: ['Your address leads to the new site', 'Old links still go somewhere useful', 'Search engines can find it', 'The contact form reaches you', 'Every login is in your name'],
          end: 'It’s yours.',
        },
        caption: 'The last checks before handing it over.',
      },
    },
  },
  {
    id: 'improve', label: 'to improve what I have', headline: 'From what you have to something better.', projects: [],
    stages: {
      Frame: {
        summary: 'What works, what doesn’t and why',
        title: 'What’s worth keeping?',
        body: 'I use it the way your customers do, and talk to the people who work with it every day. Then we separate what works from what gets in the way, so the good parts don’t get lost in the changes.',
        ask: ['Where do people get stuck?', 'What do they like about it?', 'What has been tried?'],
        end: ['What to keep', 'What to fix, and why', 'The limits'],
        figure: {
          type: 'sort',
          cols: [
            { title: 'What works', notes: ['People trust it', 'The team knows it'] },
            { title: 'What gets in the way', notes: ['Sign-up is too long', 'Search misses things'] },
            { title: 'What can’t change', notes: ['The budget', 'The existing data', 'No time offline'] },
          ],
        },
      },
      Define: {
        summary: 'What to change first',
        title: 'What do we fix first?',
        body: 'We weigh each change by how much it helps and how much work it takes. The first round should be small enough to finish and big enough to notice. A full rebuild has to earn its place.',
        ask: ['What would help most?', 'What’s quick to fix?', 'How will we know it worked?'],
        end: ['An agreed first round', 'How we’ll know it worked', 'A list for later'],
        figure: { type: 'plot', now: ['Sign-up', 'Speed', 'Search'], later: ['New look', 'Rebuild', 'Icons'], zone: 'First round' },
        caption: 'Changes placed by how much they help and how much work they take.',
      },
      Design: {
        summary: 'The old and the new, side by side',
        title: 'Try the change before making it.',
        body: 'I mock up the change next to what you have now and try it with real content. Seeing the two together shows quickly whether it’s better, or just different.',
        ask: ['Is it really better?', 'Will regulars find their way?', 'Does it work on a phone?'],
        end: ['The old and new, compared', 'A prototype to click', 'The changes, agreed'],
        figure: {
          type: 'cards',
          cards: [
            { art: 'layout', title: 'Today', note: 'What you have' },
            { art: 'sketch', title: 'The change', note: 'What could move' },
            { art: 'proto', title: 'The new version', note: 'Something to click' },
          ],
          again: 'Try it, change it, try it again',
        },
        caption: 'One screen, before and after.',
      },
      Build: {
        summary: 'Small changes, released safely',
        title: 'Change it without breaking it.',
        body: 'Changes go out one at a time, so people can keep using what they have. Before I touch something important, I add a test for how it works today.',
        ask: ['What depends on this?', 'Can we undo it?', 'Who needs to know?'],
        end: ['Improvements you see early', 'Tests on what already works', 'A way to undo each change'],
        figure: { type: 'slices', rows: ['Test it', 'Change it', 'Check it', 'Release it'], name: 'Fix', ok: 'Live' },
        caption: 'Each fix goes all the way out before the next one starts.',
      },
      Launch: {
        summary: 'Measure, keep or undo',
        title: 'Check that it helped.',
        body: 'We compare how it works now with how it worked before. If a change helped, it stays. If it didn’t, we undo it or try something else, then pick the next thing on the list.',
        ask: ['Did it help?', 'Did anything get worse?', 'What’s next?'],
        end: ['Changes that are live', 'A before and after', 'The next round, in order'],
      },
    },
  },
];

export const stageFor = (need: Need, name: StageName): Stage => ({ ...BASE[name], ...need.stages[name] });
