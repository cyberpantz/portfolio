// Renders the case-study components to static markup and checks their copy,
// their build attributes and the narrow-layout CSS. Bundled by run.sh.
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { PROJECTS_V2, type Signature } from '../../../data/projectsV2';
import SignaturePanel from '../projects/SignaturePanel';
import IdentityPlate from '../projects/IdentityPlate';
import VisitLink from '../projects/VisitLink';

let fails = 0;
const ok = (c: unknown, m: string) => {
  if (c) return;
  fails++;
  console.error('  FAIL  ' + m);
};
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (html: string) => decode(html.replace(/<[^>]+>/g, '\n'));
const has = (html: string, words: string) => text(html).split('\n').some((t) => t.trim() === words);

console.log('\nSignature panels');
// Animated elements per signature, the panel's own wipe included.
const builds: Record<Signature, number> = { crumb: 7, vittles: 10, sizer: 11, mealtrip: 11 };
const sig = (s: Signature, at: 'top' | 'bottom' = 'bottom') =>
  renderToStaticMarkup(<SignaturePanel signature={s} at={at} />);

for (const s of Object.keys(builds) as Signature[]) {
  const html = sig(s);
  ok(/^<div class="sig"/.test(html), `${s}: root is .sig`);
  ok(/data-x="1"/.test(html) && /data-b="wipe" data-d="560"/.test(html), `${s}: root is a data-x wipe at 560`);
  ok(count(html, /data-b="/g) === builds[s], `${s}: ${count(html, /data-b="/g)} animated elements, expected ${builds[s]}`);
  ok(count(html, /data-b="/g) === count(html, /data-b="[a-z]+" data-d="\d+"/g), `${s}: every data-b has a data-d`);
}
ok(/data-at="top"/.test(sig('vittles', 'top')), 'at is written to data-at');

const crumb = sig('crumb');
for (const w of ['Reading the crumb', 'Crust', 'Alveoli', 'Cell walls', 'Air pockets', 'Verdict ready']) ok(has(crumb, w), `crumb lists ${w}`);
for (const w of ['Crust', 'Alveoli', 'Cell walls', 'Air pockets']) {
  ok(new RegExp(`<div data-b="fade"[^>]*><span[^>]*>\\d\\d</span>${w}</div>`).test(crumb), `crumb row ${w} is animated`);
}
ok(/data-b="scan" data-d="760" data-t="1000"/.test(crumb), 'crumb scan line');
ok(/data-b="pop" data-d="1780"/.test(crumb), 'crumb verdict pops');

const vittles = sig('vittles');
ok(has(vittles, 'Group essentials'), 'vittles heading');
ok(count(text(vittles), /^Peanut butter$/gm) === 4, 'vittles lists four Peanut butter rows');
ok(has(vittles, 'Coffee'), 'vittles lists Coffee');
ok(count(vittles, /data-b="rule"/g) === 3, 'vittles strikes three duplicates');
for (const d of [760, 860, 960, 1060, 1160]) ok(new RegExp(`data-b="fade" data-d="${d}"`).test(vittles), `vittles row at ${d}`);

const sizer = sig('sizer');
ok(has(sizer, 'Your bag, their frame'), 'sizer heading');
ok(count(sizer, /data-b="draw"/g) === 5, 'sizer draws five paths');
ok(decode(sizer).includes(`role="img" aria-label="A carry-on bag drawn inside an airline's cabin size limit, with width and height marked."`), 'sizer drawing is labelled');
ok(/Wheels included — the part a gate agent measures\./.test(sizer), 'sizer caption');

const meal = sig('mealtrip');
ok(has(meal, 'Scope, as it went'), 'mealtrip heading');
ok(has(meal, 'Stopped before launch'), 'mealtrip has Stopped before launch');
ok(/data-b="stamp" data-d="1500"/.test(meal), 'mealtrip stamp');
const scope = ['Weeknights', 'Dinner parties', 'Road trips', 'Backpacking', 'Restrictions', 'Budgets', 'Confetti', 'Animal sounds', 'Gamification'];
const scopeD = [760, 880, 980, 1065, 1135, 1195, 1245, 1285, 1320];
scope.forEach((w, i) => ok(new RegExp(`data-b="pop" data-d="${scopeD[i]}"[^>]*>${w}<`).test(meal), `mealtrip pops ${w} at ${scopeD[i]}`));

console.log('Palette and type');
for (const p of PROJECTS_V2) {
  if (!p.identity) continue;
  const html = renderToStaticMarkup(<IdentityPlate identity={p.identity} />);
  ok(has(html, 'Palette & type'), `${p.id}: eyebrow`);
  ok(decode(html).includes(p.identity.lead), `${p.id}: lead`);
  ok(count(html, /data-specimen/g) === 2, `${p.id}: 2 specimens`);
  ok(count(html, /data-swatch/g) === 7, `${p.id}: 7 swatches, got ${count(html, /data-swatch/g)}`);
  for (const c of p.identity.colors) {
    ok(new RegExp(`data-swatch="${c.hex}" style="[^"]*background:${c.hex}`, 'i').test(html), `${p.id}: swatch ${c.name} background is ${c.hex}`);
  }
  ok(html.includes(`background:${p.identity.bg}`), `${p.id}: plate ground`);
}

console.log('Visit link');
const visit = renderToStaticMarkup(<VisitLink url="https://example.com" cta="Visit example" tone="on-dark" />);
ok(/target="_blank"/.test(visit), 'opens in a new tab');
ok(/rel="noopener"/.test(visit), 'rel=noopener');
ok(visit.includes('> (opens in a new tab)<'), 'screen-reader text');
ok(/class="vis on-dark"/.test(visit), 'tone class');
ok(/class="vis on-light"/.test(renderToStaticMarkup(<VisitLink url="https://example.com" cta="x" tone="on-light" />)), 'on-light tone class');

console.log('Narrow layout');
const css = readFileSync('src/styles/v2.css', 'utf8').replace(/\s+/g, ' ').replace(/\s*([{}:;,()!])\s*/g, '$1');
const media = (q: string) => {
  const out: string[] = [];
  let i = css.indexOf(`@media${q}`);
  while (i >= 0) {
    let depth = 0;
    let j = css.indexOf('{', i);
    const start = j;
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}' && --depth === 0) break;
    }
    out.push(css.slice(start, j + 1));
    i = css.indexOf(`@media${q}`, j);
  }
  return out.join('');
};
ok(/\.idc\{grid-template-columns:repeat\(2/.test(media('(max-width:860px)')), '.idc goes to two columns under 860px');
ok(/\.sig\{display:none!important;?\}/.test(media('(max-width:900px)')), '.sig is hidden under 900px');
ok(/\.lvi,\.lvg\{grid-template-columns:1fr;?\}/.test(media('(max-width:860px)')), '.lvi and .lvg stack under 860px');

if (fails) {
  console.error(`\n  ${fails} render check(s) failed`);
  process.exit(1);
}
console.log('  ok  case study components render');
