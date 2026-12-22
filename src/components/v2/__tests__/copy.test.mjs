// The homepage sections, rendered by Astro's
// container API, checked for copy-editing slips and for the section order.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
process.chdir(root);
const fromAstro = createRequire(realpathSync(join(root, 'node_modules/astro/dist/index.js')));
const { createServer } = await import(pathToFileURL(fromAstro.resolve('vite')).href);
const { getViteConfig } = await import('astro/config');
const { getContainerRenderer } = await import('@astrojs/react');

const config = await getViteConfig({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })({
  mode: 'development',
  command: 'serve',
});
const vite = await createServer(config);
const pages = {};
let experience;
try {
  const { experimental_AstroContainer } = await vite.ssrLoadModule('astro/container');
  const react = getContainerRenderer();
  const container = await experimental_AstroContainer.create();
  container.addServerRenderer({ name: react.name, renderer: (await vite.ssrLoadModule(react.serverEntrypoint)).default });
  container.addClientRenderer({ name: react.name, entrypoint: react.clientEntrypoint });
  for (const name of ['Masthead', 'Opening', 'About', 'Projects', 'Work', 'Colophon']) {
    pages[name] = await container.renderToString((await vite.ssrLoadModule(`/src/components/v2/${name}.astro`)).default);
  }
  experience = await vite.ssrLoadModule('/src/data/experience.ts');
} finally {
  await vite.close();
}

const text = (html) =>
  html
    .replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|h\d|li|div|figcaption|summary|dt|dd|span|a|button|label|th|td|option)>/gi, '\n')
    .replace(/<\/?(em|strong|i|b|a|abbr|span)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

const SLIPS = [
  [/[a-z]{2}[.!?][A-Z][a-z]/, 'no space after a full stop'],
  [/\bai\b/, 'AI in lower case'],
  [/\ba (hour|honest|[aei][a-z]+)\b/i, '"a" before a vowel sound'],
  [/[A-Za-z]'[A-Za-z]/, 'a straight apostrophe'],
  [/\s[.,;:!?](\s|$)/, 'a space before punctuation'],
  [/[.!?] — /, 'a full stop before a dash'],
  [/[a-z]\s+-\s+[a-z]/, 'a hyphen used as a dash'],
  [/[.?] (?!easyJet|iPod|iPhone)[a-z]/, 'a sentence starting in lower case'],
  [/\b(\w+) \1\b/i, 'a doubled word'],
  [/\bgig\b/i, '"gig"'],
];
const found = [];
for (const [page, html] of Object.entries(pages)) {
  for (const line of text(html)) {
    for (const [re, why] of SLIPS) if (re.test(line)) found.push(`${page}: ${why}: “${line.slice(0, 120)}”`);
  }
}
assert.deepEqual(found, [], `copy slips:\n${found.join('\n')}`);

// Projects come before the work history, and the nav and section numbers follow.
const index = readFileSync(join(root, 'src/pages/index.astro'), 'utf8');
const order = [...index.matchAll(/<(Opening|About|Projects|Work|Explorations|Colophon) \/>/g)].map((m) => m[1]);
assert.deepEqual(order, ['Opening', 'About', 'Projects', 'Work', 'Colophon'], 'the explorations live on their own page, not the homepage');
const nav = [...pages.Masthead.matchAll(/href="#(about|projects|work|explorations|contact)"/g)].map((m) => m[1]);
assert.deepEqual([...new Set(nav)], ['about', 'projects', 'work', 'contact'], 'nav follows the page');
assert.match(pages.Masthead, /href="\/explorations"[^>]*>\s*Explorations\s*</, 'the nav still reaches the explorations');
assert.doesNotMatch(pages.Masthead, /data-nav="explorations"/, 'a page link is never marked as the current section');
const num = (html) => html.match(/text-accent[^>]*aria-hidden="true"[^>]*>\s*(0\d)\s*</)?.[1];
assert.deepEqual(['About', 'Projects', 'Work', 'Colophon'].map((n) => num(pages[n])), ['01', '02', '03', '04']);

// Selected experience: the chosen roles in full, every other one named in one line.
const work = pages.Work;
const shown = [...work.matchAll(/<h3[^>]*>\s*([^<]+?)\s*<\/h3>/g)].map((m) => m[1].replace('&amp;', '&'));
assert.deepEqual(shown, experience.SELECTED_EXPERIENCE.map((r) => r.co));
assert.ok(shown.length >= 3 && shown.length < experience.EXPERIENCE.length);
const others = text(work).find((l) => l.startsWith('Other roles since'));
assert.ok(others, 'a line names the other roles');
for (const co of experience.EARLIER_EMPLOYERS) assert.ok(others.includes(co), `${co} is named`);
assert.match(others, new RegExp(`since ${experience.CAREER_START}:`));
assert.match(work, /href="\/Frank_Young_Resume\.pdf"/);

// The index page needs Astro.site, which the container lacks; its source must list every visible one.
assert.match(readFileSync(join(root, 'src/pages/explorations/index.astro'), 'utf8'), /\{VISIBLE_EXPLORATIONS\.map\(/);

console.log('copy ok');
