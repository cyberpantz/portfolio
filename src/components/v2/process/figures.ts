// Draws each kind of process figure as HTML. The words come from data/process.ts;
// text stays HTML, not SVG, so it keeps its size on a phone.
import { STAGES, type Figure } from '../../../data/process';

/** Stage symbols, on a 32-unit grid. The groups are what moves when a stage opens. */
export const GLYPHS = [
  '<path class="pf-g1" d="M6 12V6h6M20 6h6v6M26 20v6h-6M12 26H6v-6"/><circle cx="16" cy="16" r="3.25"/>',
  '<path d="M7 10h18M7 16h13M7 22h16"/><g class="pf-g2"><circle class="pf-f" cx="25" cy="10" r="1.5"/><circle class="pf-f" cx="20" cy="16" r="1.5"/><circle class="pf-f" cx="23" cy="22" r="1.5"/></g>',
  '<rect x="5.5" y="7" width="21" height="18" rx="1"/><path d="M5.5 12h21M12.5 12v13"/>',
  '<g class="pf-g4"><path d="M9 9l14 14M9 23L23 9"/><circle cx="9" cy="9" r="2.25"/><circle cx="23" cy="9" r="2.25"/><circle cx="16" cy="16" r="2.25"/><circle cx="9" cy="23" r="2.25"/><circle cx="23" cy="23" r="2.25"/></g>',
  '<path d="M7 24h18"/><g class="pf-g5"><path d="M10 21L23 8M15 8h8v8"/><circle class="pf-f" cx="10" cy="21" r="2.25"/></g>',
];

const ART = {
  sketch: '<path class="pf-sk pf-draw" pathLength="1" d="M15 21C50 17 90 22 104 19M16 41C60 38 110 43 145 39L143 86C100 89 50 85 17 88L15 41M19 45C60 60 100 70 141 84M141 43C100 58 60 72 19 85"/><path class="pf-sk pf-draw" pathLength="1" style="--w:500" d="M16 104C50 101 70 106 92 103M16 117C40 115 60 119 78 116M106 104C120 102 135 105 145 103L144 122C130 124 118 121 106 123z"/>',
  layout: '<path class="pf-gr" d="M15 15h84v9H15zM15 38h130v50H15zM15 101h76v6H15zM15 114h60v6H15zM106 101h39v21h-39z"/>',
  proto: '<path class="pf-ink" d="M15 15h84v9H15z"/><path class="pf-tint" d="M15 38h130v50H15z"/><path class="pf-line" d="M15 80L48 60 74 72 108 48 145 63"/><path class="pf-gr" d="M15 101h76v6H15zM15 114h60v6H15z"/><rect class="pf-pop" x="106" y="101" width="39" height="21" rx="3"/><path class="pf-cur" d="M126 112l0 18 5-4 4 8 4-2-4-8 6-1z"/>',
  words: '<path class="pf-ink" d="M15 18h70v8H15z"/><path class="pf-sk pf-draw" pathLength="1" d="M15 42H140M15 54H132M15 66H144M15 78H96"/><path class="pf-sk pf-draw" pathLength="1" style="--w:400" d="M15 98H138M15 110H144M15 122H80"/>',
  page: '<path class="pf-ink" d="M15 14h52v8H15z"/><path class="pf-gr" d="M100 16h11v4h-11zM117 16h11v4h-11zM134 16h11v4h-11z"/><path class="pf-tint" d="M15 32h130v48H15z"/><path class="pf-ink" d="M24 46h56v7H24z"/><rect class="pf-pop" x="24" y="60" width="30" height="11" rx="2"/><path class="pf-gr" d="M15 90h38v24H15zM61 90h38v24H61zM107 90h38v24h-38zM15 120h28v5H15zM61 120h28v5H61zM107 120h28v5h-28z"/>',
  phone: '<rect class="pf-case" x="50" y="8" width="60" height="134" rx="8"/><path class="pf-ink" d="M58 20h26v5H58z"/><path class="pf-tint" d="M58 32h44v36H58z"/><path class="pf-ink" d="M62 40h30v5H62z"/><rect class="pf-pop" x="62" y="52" width="22" height="9" rx="2"/><path class="pf-gr" d="M58 75h44v16H58zM58 96h30v4H58zM58 107h44v16H58zM58 128h30v4H58z"/>',
};

const w = (ms: number) => `--w:${ms}`;
const glyph = (i: number) => `<svg viewBox="0 0 32 32" aria-hidden="true">${GLYPHS[i]}</svg>`;
const wire = (ms: number) => `<span class="pf-wire" aria-hidden="true"><i style="${w(ms)}"></i></span>`;

// Where each loose note starts from, by column and row: x, y, tilt.
const SCATTER = [
  [[230, 90, -7], [310, 60, 6], [260, -30, 4]],
  [[-190, 120, 5], [150, 20, -5], [90, -60, 6]],
  [[-330, 130, -8], [-150, 75, 7], [-300, -70, -4]],
];
// Percent across and up. The first three sit above the line, the rest below.
const SPOTS = [[34, 84], [12, 54], [36, 68], [48, 34], [70, 54], [28, 14]];

export function drawFigure(f: Figure): string {
  switch (f.type) {
    case 'sort':
      return `<div class="pf-sort">${f.cols.map((c, x) => `<div><b>${c.title}</b>${c.notes.map((t, y) => {
        const [dx, dy, a] = SCATTER[x % 3][y % 3];
        return `<span class="pf-note" style="--dx:${dx}px;--dy:${dy}px;--a:${a}deg;${w(x * 160 + y * 80)}">${t}</span>`;
      }).join('')}</div>`).join('')}</div>`;

    case 'plot':
      return `<div class="pf-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="pf-area pf-fade" style="${w(1300)}" d="M0 100V0H100z"/><path class="pf-cut pf-fade" style="${w(1000)}" d="M0 100L100 0"/></svg>
        <span class="pf-zone pf-now pf-fade" style="${w(1400)}">${f.zone}</span><span class="pf-zone pf-fade" style="${w(1400)}">Later</span>
        ${[...f.now, ...f.later].map((t, i) => `<span class="pf-pt pf-fade${i < f.now.length ? ' pf-in' : ''}" style="left:${SPOTS[i][0]}%;bottom:${SPOTS[i][1]}%;${w(100 + i * 120)}"><i></i>${t}</span>`).join('')}
        <span class="pf-ax pf-less">Less work</span><span class="pf-ax pf-more">More work</span><span class="pf-ax pf-help">Helps more</span></div>`;

    case 'cards':
      return `<div class="pf-cards">${f.cards.map((c, i) => `<div class="${i ? 'pf-fade' : ''}" style="${w(i * 500)}"><svg viewBox="0 0 160 150" aria-hidden="true">${ART[c.art]}</svg><b>${c.title}</b><small>${c.note}</small></div>`).join('')}</div>
        <div class="pf-again" aria-hidden="true"><i></i></div><p class="pf-againt">${f.again}</p>`;

    case 'slices': {
      const cols = [0, 1, 2, 3];
      return `<div class="pf-slices" aria-hidden="true"><span></span>${cols.map((x) => `<small>${f.name} ${x + 1}</small>`).join('')}
        ${f.rows.map((r, y) => `<span class="pf-row">${r}</span>${cols.map((x) => `<i class="${x ? '' : 'pf-one'}" style="${w(300 + x * 900 + y * 150)}"></i>`).join('')}`).join('')}
        <span></span>${cols.map((x) => `<span class="pf-ok pf-fade" style="${w(900 + x * 900)}">${f.ok}</span>`).join('')}</div>`;
    }

    case 'routes':
      return `<div class="pf-routes"><div class="pf-head"><span>${f.from}</span><span></span><span>${f.to}</span></div>${f.rows.map((r, i) => {
        const at = STAGES.indexOf(r.to as (typeof STAGES)[number]);
        return `<div class="pf-fade" style="${w(i * 250)}"><span>${r.title}<small>${r.note}</small></span>${wire(900 + i * 500)}<span class="pf-to">${at < 0 ? '' : `<i class="pf-ico">${glyph(at)}</i>`}<span>${r.to}</span></span></div>`;
      }).join('')}</div>`;

    case 'pages': {
      const kept = new Set([f.home, ...f.pages.map((p) => p.name)]);
      return `<div class="pf-ideas">${f.ideas.map((t, i) => (kept.has(t) ? `<span class="pf-kept">${t}</span>` : `<s style="${w(500 + i * 110)}">${t}</s>`)).join('')}</div>
        <div class="pf-tree pf-fade" style="${w(1900)}"><span class="pf-box pf-home">${f.home}</span><i></i><ul>${f.pages.map((p) => `<li><span class="pf-box">${p.name}</span><small>${p.job}</small></li>`).join('')}</ul></div>`;
    }

    case 'edit':
      return `<div class="pf-edit"><div><b>You change it here</b><small>${f.label}</small><span class="pf-field"><span class="pf-old" style="${w(900)}" aria-hidden="true">${f.was}</span><span class="pf-new">${f.now}</span></span><span class="pf-save" aria-hidden="true">Save</span></div>
        ${wire(2600)}<div><b>It changes here</b><small>${f.label}</small><span class="pf-big"><span class="pf-old" style="${w(2900)}" aria-hidden="true">${f.was}</span><span class="pf-new">${f.now}</span></span><span class="pf-lines" aria-hidden="true"><i></i><i></i><i></i></span></div></div>`;

    case 'checks':
      return `<ul class="pf-checks">${f.rows.map((t, i) => `<li><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="1" y="1" width="18" height="18"/><path class="pf-draw" pathLength="1" style="${w(500 + i * 450)}" d="M5 10l4 4 7-8"/></svg>${t}</li>`).join('')}</ul><p class="pf-end pf-fade" style="${w(600 + f.rows.length * 450)}">${f.end}</p>`;

    case 'bags': {
      // Every drawing shares one scale: a 48 x 58 cm window standing on the same floor.
      const box = (s: { h: number; w: number }) => `x="${24 - s.w / 2}" y="${57 - s.h}" width="${s.w}" height="${s.h}"`;
      return `<ul class="pf-bags">${f.limits.map((l, i) => {
        const fits = f.bag.h <= l.h && f.bag.w <= l.w;
        return `<li><svg viewBox="0 0 48 58" aria-hidden="true"><rect class="pf-limit" ${box(l)}/><rect class="pf-bag${fits ? '' : ' pf-over'}" style="${w(500 + i * 200)}" rx="2" ${box(f.bag)}/></svg><b>${l.name}</b><small>${l.h} × ${l.w} cm</small><span>${fits ? 'Fits' : 'Too big'}</span></li>`;
      }).join('')}</ul>`;
    }

    case 'flow': {
      const fan = (n: number, flip: boolean) => `<svg class="pf-fan pf-wipe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="${w(flip ? 900 : 300)}">${Array.from({ length: n }, (_, i) => {
        const y = ((i + 0.5) / n) * 100;
        return `<path d="${flip ? `M0 50C50 50 50 ${y} 100 ${y}` : `M0 ${y}C50 ${y} 50 50 100 50`}"/>`;
      }).join('')}</svg>`;
      return `<div class="pf-flow"><ul>${f.inputs.map((t, i) => `<li class="pf-fade" style="${w(i * 120)}"><span class="pf-box">${t}</span></li>`).join('')}</ul>${fan(f.inputs.length, false)}
        <span class="pf-box pf-home pf-fade" style="${w(700)}">${f.check}</span>${fan(f.answers.length, true)}<ul>${f.answers.map((a, i) => `<li class="pf-fade" style="${w(1300 + i * 90)}"><i class="pf-tone-${a.tone}"></i>${a.name}</li>`).join('')}</ul></div>`;
    }

    case 'trip': {
      const spare = f.limits.map((l) => ({ name: l.name, used: Math.max(f.bag.h / l.h, f.bag.w / l.w), cm: Math.min(l.h - f.bag.h, l.w - f.bag.w) }));
      const least = spare.reduce((a, b) => (b.cm < a.cm ? b : a));
      return `<div class="pf-trip"><div class="pf-wf" aria-hidden="true"><u></u><div><u></u><u></u><u></u><u></u></div><div><u></u><u></u><u></u><u></u></div></div>
        <div class="pf-done"><strong>Check your whole trip</strong><div><b>Your flights</b>${f.limits.map((l) => `<span>${l.name}</span>`).join('')}</div><div><em>Tight</em><p>It clears every flight, with ${least.cm.toFixed(1)} cm to spare on ${least.name}.</p>${spare.map((s) => `<s><i style="width:${(s.used * 100).toFixed(1)}%"></i></s>`).join('')}</div></div><hr aria-hidden="true"></div>`;
    }

    case 'engine':
      return `<div class="pf-engine">${f.steps.map((s, i) => `${i ? wire(600 + i * 500) : ''}<span class="pf-box pf-fade${i === f.steps.length - 1 ? ' pf-home' : ''}" style="${w(i * 300)}">${s.name}<small>${s.note}</small></span>`).join('')}${wire(1600)}<ul>${f.uses.map((u, i) => `<li class="pf-fade" style="${w(1200 + i * 150)}"><span class="pf-box">${u.name}<small>${u.note}</small></span></li>`).join('')}</ul></div>
        <p class="pf-saved pf-fade" style="${w(1700)}">${f.saved}</p>`;

    case 'loop':
      return `<div class="pf-loop"><div aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="pf-ring" cx="50" cy="50" r="40"/><circle class="pf-orb" cx="50" cy="10" r="3.4"/></svg>${f.steps.map((t) => `<span>${t}</span>`).join('')}</div>
        <ul>${f.found.map((t, i) => `<li class="pf-fade" style="${w(400 + i * 1500)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="pf-draw" pathLength="1" style="${w(1300 + i * 1500)}" d="M3 10l5 5 9-11"/></svg><span>${t}<small>${f.after}</small></span></li>`).join('')}</ul></div>`;
  }
}
