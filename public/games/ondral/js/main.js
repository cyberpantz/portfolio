import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { U } from './lines.js';
import { buildWorld, ROOMS, ROOM, LINKS, STEMS, STEM_IDS, LASERS, TILES, VOID, STONES, LAMPS, NOTES, FINDERS, TACO, TRUCK, CAMEL } from './world.js';
import { makeAnimal, KINDS } from './animals.js';
import { Fx } from './fx.js';
import { Party, PALETTES } from './party.js';
import { BAR, DRINKS, barFrame } from './bar.js';
import { PRODUCTS, dispensaryFrame, productAt } from './dispensary.js';
import { helloFrame } from './hello.js';
import { Music } from './audio.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const css = c => `rgb(${c.map(v => Math.round(255 * Math.min(1, v * .85 + .15))).join(',')})`;

// ---------- renderer ----------
THREE.ColorManagement.enabled = false;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('err').hidden = false; $('err').textContent = 'This game needs WebGL, and this browser has it switched off. Try another browser or turn on hardware acceleration.'; throw e; }
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const cam = new THREE.PerspectiveCamera(74, 1, .08, 900); cam.rotation.order = 'YXZ';
const W = buildWorld(), { scene, dyn, colliders } = W;
const fx = new Fx(scene), party = new Party(scene, dyn);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
composer.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .4, .42); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uAb: { value: 0 }, uTime: U.uTime, uFade: { value: 0 }, uDrunk: { value: 0 }, uTint: { value: new THREE.Color(0, 0, 0) } },
  vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uAb,uTime,uFade,uDrunk; uniform vec3 uTint;
  void main(){ vec2 d=v-.5; float r=dot(d,d); vec2 o=d*r*uAb, w=v+uDrunk*.016*vec2(sin(v.y*9.+uTime*1.7),cos(v.x*8.+uTime*1.3))*(1.-4.*d.yx*d.yx); vec3 c=vec3(texture2D(tDiffuse,w+o).r,texture2D(tDiffuse,w).g,texture2D(tDiffuse,w-o).b);
    if(uDrunk>.01){ vec2 g=vec2(.022*sin(uTime*.8),.008*cos(uTime*1.1))*uDrunk; vec3 e=texture2D(tDiffuse,clamp(w+g,0.,1.)).rgb; c=mix(c,max(c,e*vec3(1.1,.75,1.2)),.75*min(1.,uDrunk*1.5)); c=mix(c,c.gbr,.22*uDrunk*(.5+.5*sin(uTime*.6+r*7.))); }
    c+=uTint*(.25+r); c=1.-exp(-c*1.45); c*=1.-r*.75; c*=.96+.04*sin(gl_FragCoord.y*1.6);
    c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.99,78.23)))*43758.5)-.5)*.022; gl_FragColor=vec4(c*(1.-uFade),1.); }`,
}); composer.addPass(grade);
let quality = 1;
function resize() {
  const w = innerWidth || 800, h = innerHeight || 600, pr = Math.min(devicePixelRatio || 1, 1.75) * quality;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2);
  U.uRes.value.set(w * pr / 2, h * pr / 2); cam.aspect = w / h; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- state ----------
const KEY = 'voltage-oasis-1';
const fresh = () => ({ stems: [], doors: [], notes: [], herd: [], seen: [], done: false, tacos: 0, fed: false, drunk: 0, eat: 0, pos: [0, 8, 0], time: 0, party: false });
let S = fresh(), saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ }
const save = () => { if (mode !== 'play') return; S.pos = [P.x, P.z, P.yaw]; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fine without it */ } };
const P = { x: 0, z: 8, yaw: 0, pitch: 0, vx: 0, vz: 0, y: 0, vy: 0, fall: 0, bob: 0 };
let mode = 'title', room = null, music = null, ctx = null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sens = 1, mouseLooked = false;
const herd = [], puzzle = { step: 0, solved: false, seq: [0, 3, 1, 2], showAt: 0, on: -1, glow: [0, 0, 0, 0], lamps: new Set() };
$('calm').checked = $('calm0').checked = calm;

// ---------- audio ----------
// Songs the player can switch between. Add one by running tools/prepare-music.mjs with --out music/<folder>.
const SONGS = [{ id: 'descalla', name: 'Descalla', dir: 'music/' }, { id: 'balafon', name: 'Balafon Call and Response', dir: 'music/balafon/' }, { id: 'unplugged', name: 'Eh-ya, Oh-ma-ya', dir: 'music/unplugged/' }];
let preview = false; // the player was used on the title screen, so play the whole song there
let song = 0, songBusy = false; try { song = Math.max(0, SONGS.findIndex(s => s.id === localStorage.getItem('volune-song'))); } catch { /* storage blocked */ }
const showSongs = () => { document.querySelectorAll('[data-song]').forEach(b => { const on = +b.dataset.song === song && !music?.track; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }); const own = !!music?.track; $('own').classList.toggle('on', own); $('ownS').textContent = own ? 'Playing' : ''; if (!own) $('ownT').textContent = 'Play my own track'; showPlayer(); };
async function setSong(i) {
  if (songBusy || mode === 'finale') return; const own = !!music?.tracks?.custom; if (i === song && !own) return; const was = song; song = i; showSongs();
  if (music) {
    if (own) { delete music.tracks.custom; music.trackFor(); }
    if (i !== was) { songBusy = true; toast(SONGS[i].name, 'Loading', [.1, .85, 1], 6); try { await music.loadStems(SONGS[i].dir, mode === 'watch' || S.done ? 'finale' : S.stems.at(-1)); applyLayers(); cueNext(); } catch (e) { console.warn(e); song = was; showSongs(); toast('That song would not load', 'Check your connection and try again.', [1, .1, .2], 3); return; } finally { songBusy = false; } }
    toast(SONGS[i].name, 'Now playing', [.1, .85, 1], 2.6);
  }
  showSongs(); try { localStorage.setItem('volune-song', SONGS[i].id); } catch { /* fine without it */ }
}
function startAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); music = new Music(ctx); music.volume.gain.value = loud();
  setInterval(() => !document.hidden && music.update(), 30); setInterval(() => document.hidden && music.update(1.3), 500);
  songBusy = true; music.loadStems(SONGS[song].dir).catch(e => { console.warn('No stems, using the built-in synth.', e); music.hold = false; music.trackFor(); }).finally(() => songBusy = false).then(cueNext);
}
const cueNext = () => { const c = music?.stems?.man.cues, n = STEM_IDS.find(i => !S.stems.includes(i)); if (c) music.stems.prepare(c[n] ?? c.finale).catch(() => {}); };
const applyLayers = () => { if (!music) return; music.layers = {}; for (const s of S.stems) music.layers[s] = true; if (mode === 'watch' || (mode === 'title' && preview)) for (const s of STEM_IDS) music.layers[s] = true; music.setMuffle(); };
const freq = new Uint8Array(1024), wave = { kickAvg: 0, last: 0, long: .2 };
let pulseI = 0;
function pulse(x, z, s) { const p = U.uPulses.value[pulseI = (pulseI + 1) % 4]; p.set(x, z, 0, s); }
function onKick(s = 1) { U.uKick.value = Math.max(U.uKick.value, s); pulse(cam.position.x, cam.position.z, (calm ? .25 : .6) * s * (U.uEnergy.value + .3)); }
function react(dt) {
  const u = U, dec = (k, r) => { u[k].value *= Math.exp(-dt * r); }; dec('uKick', 7); dec('uSnare', 8);
  for (const p of u.uPulses.value) { p.z += dt * 26; p.w *= Math.exp(-dt * 1.5); }
  if (!music) { u.uBeat.value += dt * 1.2; const t = u.uTime.value; u.uBass.value = .3 + .2 * Math.sin(t * 2); u.uMid.value = .4; for (let i = 0; i < 16; i++) u.uSpec.value[i] = .3 + .25 * Math.sin(t * 1.5 + i); return; }
  const now = ctx.currentTime; u.uBeat.value = music.beat;
  for (const e of music.pullEvents(now)) { if (e.type === 'section') { sect = e.v; level = { break: .3, build: .5, roll: .65, drop: 1 }[sect]; continue; } if (e.type === 'bar') { level = e.v; continue; } if (music.track) continue; if (e.type === 'kick') onKick(.4 + .6 * level); if (e.type === 'snare') u.uSnare.value = 1; if (e.type === 'drop') onDrop(); }
  music.analyser.getByteFrequencyData(freq); const hz = ctx.sampleRate / 2048, avg = (a, b) => { let s = 0, n = 0; for (let i = Math.max(1, a / hz | 0); i <= b / hz; i++) { s += freq[i]; n++; } return s / n / 255; };
  const sm = calm ? 7 : 20, bass = clamp((avg(90, 420) - .45) * 2.4, 0, 1.2), mid = clamp((avg(400, 2600) - .3) * 2, 0, 1.2);
  u.uBass.value = damp(u.uBass.value, bass, sm, dt); u.uMid.value = damp(u.uMid.value, mid, sm, dt); u.uHigh.value = damp(u.uHigh.value, avg(4000, 11000), sm, dt);
  for (let i = 0; i < 16; i++) { const f0 = 45 * Math.pow(1.42, i), v = Math.pow(clamp(avg(f0, f0 * 1.42) * 1.15, 0, 1), 2.2); u.uSpec.value[i] = v > u.uSpec.value[i] ? damp(u.uSpec.value[i], v, sm * 1.4, dt) : damp(u.uSpec.value[i], v, 7, dt); }
  let target = level * (S.stems.length || mode === 'watch' ? 1 : .45);
  if (music.track) { // a real track: find kicks and loud sections by listening
    const lo = avg(35, 110); if (lo > wave.kickAvg * 1.16 + .03 && now - wave.last > .2) { wave.last = now; onKick(1); } wave.kickAvg = damp(wave.kickAvg, lo, 5, dt);
    const hi = avg(1800, 7000); if (hi > (wave.hiAvg || 0) * 1.3 + .04 && now - (wave.lastS || 0) > .3) { wave.lastS = now; u.uSnare.value = 1; } wave.hiAvg = damp(wave.hiAvg || 0, hi, 6, dt);
    const loud = avg(35, 3000), was = wave.long; wave.long = damp(wave.long, loud, .9, dt); wave.peak = Math.max((wave.peak || .3) * (1 - dt * .01), wave.long); target = clamp((wave.long / wave.peak - .6) * 2.6, .25, 1); if (target > .95 && was / wave.peak < .985 && u.uEnergy.value < .6) onDrop();
  }
  u.uEnergy.value = damp(u.uEnergy.value, target * (calm ? .7 : 1), target > u.uEnergy.value ? 9 : 2, dt);
}
let sect = 'break', dropKick = 0, level = .3;
function onDrop() { dropKick = calm ? .3 : 1; pulse(cam.position.x, cam.position.z, calm ? .5 : 1.8); }

// ---------- HUD ----------
const ICON = { sub: '<ellipse cx="16" cy="9" rx="9" ry="3"/><ellipse cx="16" cy="16" rx="12" ry="4"/><ellipse cx="16" cy="23" rx="9" ry="3"/>', perc: '<ellipse cx="16" cy="9" rx="11" ry="4"/><path d="M5 9c0 9 5 16 11 16s11-7 11-16"/>', guitar: '<path d="M14 3h4v11l5 3-2 4 4 5-3 4H10l-3-4 4-5-2-4 5-3z"/><circle cx="16" cy="22" r="2"/>', voice: '<path d="M16 28c-9-3-12-9-12-15 5 1 8 3 9 6 0-6 1-11 3-15 2 4 3 9 3 15 1-3 4-5 9-6 0 6-3 12-12 15z"/>', growl: '<path d="M8 27V13c0-6 4-9 8-9s8 3 8 9v14z"/><path d="M12 22l8-3-8-3 7-4"/>' };
$('stems').innerHTML = STEM_IDS.map(id => `<svg viewBox="0 0 32 32" id="st-${id}" style="--k:${css(STEMS[id].c)}"><title>${STEMS[id].name}</title>${ICON[id]}</svg>`).join('');
let toastT = 0; function toast(t, sub = '', c = [0, .85, 1], s = 2.6) { const e = $('toast'); e.style.setProperty('--k', css(c)); e.textContent = t; if (sub) { const m = document.createElement('small'); m.textContent = sub; e.append(m); } e.classList.add('on'); toastT = s; }
const has = id => S.stems.includes(id);
// Once six or fewer notes are left (or the game is finished) each one gets a beam of light and a dot on the map.
const lost = () => { const l = NOTES.map((_, i) => i).filter(i => !S.notes.includes(i)); return l.length <= FINDERS || S.done ? l : []; };
const lostRooms = () => { const n = [...new Set(lost().map(i => ROOMS[i / 6 | 0].name))]; return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : n[0] || ''; };
function goal() {
  if (S.drunk && room?.id === 'motel') return `You are a bit drunk. Nobody leaves Solvane like this. Eat ${S.eat === 1 ? 'one more taco' : 'two tacos'} at the machine or the truck.`;
  if (S.done) return room?.id === 'drop' ? 'The party never stops in here. Step into the middle to run the show again.' : `The signal is whole. ${S.notes.length < NOTES.length ? `${NOTES.length - S.notes.length === 1 ? 'One note is' : `${NOTES.length - S.notes.length} notes are`} still out there, in ${lostRooms()}. Look for the yellow light.` : 'Every note found.'} ${S.herd.length < KINDS.length ? 'Some animals are still hiding.' : 'The whole herd is here.'}`;
  if (!has('sub')) return 'You can hear bass through a wall. Follow the magenta lights to Solvane.';
  if (!has('perc')) return room?.id === 'archive' ? 'The lasers blink on the beat. Slip through when they drop.' : 'The Undertone opens Idexa. Follow the yellow lights.';
  if (!has('guitar')) return room?.id === 'dune' ? (puzzle.solved ? 'Take the Filament.' : 'Four stones play a melody. Step on their rings in the same order.') : 'The Cadence opens Ochral. Head north from Aulix.';
  if (room?.id === 'dune' && !S.fed && Math.hypot(P.x - CAMEL.x, P.z - CAMEL.z) < 12) return S.tacos < CAMEL.need ? 'A very large camel is blocking the way to Subrane. It smells like it wants tacos. Three of them. There is a machine in Solvane.' : 'You have three tacos. Feed the camel.';
  if (room?.id === 'oasis' && !has('voice')) return puzzle.lamps.size < 5 ? `Gather the drifting lanterns to wake the bloom. ${puzzle.lamps.size} of 5.` : 'The bloom is open. Cross the water.';
  if (room?.id === 'temple' && !has('growl')) return 'The tiles come and go with the beat. Cross to the far side.';
  if (!has('voice') || !has('growl')) return 'Two doors left in Ochral: Virell to the east, Subrane to the west' + (S.fed ? '.' : S.tacos < 3 ? ', where a hungry camel wants three tacos from Solvane.' : ', where a hungry camel can smell your tacos.');
  return 'You carry all five tones. Go to the far north of Ochral and open Zerune.';
}
function hud() {
  for (const id of STEM_IDS) $('st-' + id).classList.toggle('on', has(id));
  $('count').textContent = `Notes ${S.notes.length} of ${NOTES.length}` + (lost().length ? ` (look in ${lostRooms()})` : '') + (S.herd.length ? `, animals ${S.herd.length} of ${KINDS.length}` : ''); $('goal').textContent = goal(); $('fw').hidden = !perfect() || !S.done; $('tacos').innerHTML = '<svg viewBox="0 0 34 26"><path d="M4 23a13 13 0 0 1 26 0z"/><path d="M3 17q0-4 4-5 0-5 5-5 2-4 5-3 4-1 5 3 5 0 5 5 4 1 4 5" style="stroke:#3dff5a"/></svg>'.repeat(S.tacos); $('tacos').setAttribute('aria-label', S.tacos + ' tacos');
}
const mapCtx = $('map').getContext('2d');
const onMap = r => S.seen.includes(r.id) || LINKS.some(l => (l.a === r.id && S.seen.includes(l.b)) || (l.b === r.id && S.seen.includes(l.a)));
function drawMap(mc = mapCtx, s = 1.62, ox = 168, oy = 330) {
  const X = x => ox + x * s * 1.03, Z = z => oy + z * s; mc.clearRect(0, 0, mc.canvas.width, mc.canvas.height); mc.lineWidth = 3; mc.globalAlpha = .9;
  for (const l of LINKS) { if (!S.seen.includes(l.a) && !S.seen.includes(l.b)) continue; mc.strokeStyle = S.doors.includes(l.id) ? css(ROOM[l.b].c) : '#5a6380'; mc.beginPath(); l.axis === 'x' ? (mc.moveTo(X(l.from), Z(l.at)), mc.lineTo(X(l.to), Z(l.at))) : (mc.moveTo(X(l.at), Z(l.from)), mc.lineTo(X(l.at), Z(l.to))); mc.stroke(); }
  for (const r of ROOMS) { const v = S.seen.includes(r.id); if (!onMap(r)) continue; mc.strokeStyle = v ? css(r.c) : '#39415a'; mc.fillStyle = r === room ? css(r.c) + '' : '#03040c'; mc.globalAlpha = r === room ? .3 : .8; mc.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s); mc.globalAlpha = 1; mc.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s); }
  for (const id of STEM_IDS) if (!has(id) && S.seen.includes(STEMS[id].room)) { const [x, z] = STEMS[id].pos; mc.fillStyle = css(STEMS[id].c); mc.beginPath(); mc.arc(X(x), Z(z), 5 + 2 * U.uKick.value, 0, 7); mc.fill(); }
  mc.fillStyle = '#ffd21a'; for (const i of lost()) { mc.beginPath(); mc.arc(X(NOTES[i][0]), Z(NOTES[i][1]), 6 + 3 * U.uKick.value, 0, 7); mc.fill(); }
  mc.save(); mc.translate(X(P.x), Z(P.z)); mc.rotate(-P.yaw); mc.fillStyle = '#fff'; mc.beginPath(); mc.moveTo(0, -11); mc.lineTo(7, 8); mc.lineTo(-7, 8); mc.fill(); mc.restore();
}

// ---------- input ----------
const keys = new Set(), look = { dx: 0, dy: 0 }, stick = { x: 0, y: 0, id: null }, cv = $('c');
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) return mute(!muted);
  if (mode === 'title' || e.target.matches?.('input')) return; const k = e.code; if (/^Arrow|Space/.test(k)) e.preventDefault(); if (e.repeat) return; keys.add(k);
  if (k === 'Escape' || k === 'KeyP') mode === 'watch' ? toTitle() : mode === 'finale' ? showCard() : pause(mode === 'play'); else if (mode !== 'play' && mode !== 'finale' && mode !== 'watch') return;
  else if (k === 'KeyT') setSong((song + 1) % SONGS.length);
  else if (k === 'KeyF' && mode === 'play') launch();
  else if (mode === 'finale' && !$('card').hidden && /^(Space|Enter|KeyE)$/.test(k)) { e.preventDefault(); (e.target === $('end') ? $('end') : $('join')).click(); }
  else if (k === 'Space' || k === 'KeyE' || k === 'Enter') { if (e.target.tagName === 'BUTTON') e.preventDefault(); interact(); } else if (k === 'KeyH') $('hud').style.opacity = document.body.classList.toggle('bare') ? 0 : 1;
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const drag = new Map();
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play') return; if (e.pointerType === 'mouse') { try { cv.requestPointerLock?.()?.catch?.(() => {}); } catch { /* drag still works */ } }
  else { document.body.classList.add('touch'); $('stick').hidden = false; if (e.clientX < innerWidth * .45 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; } }
  drag.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture?.(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (document.pointerLockElement === cv) { look.dx += e.movementX * .0022; look.dy += e.movementY * .0022; mouseLooked = true; return; }
  const d = drag.get(e.pointerId); if (!d) return;
  if (e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.ox) / 50, -1, 1); stick.y = clamp((e.clientY - stick.oy) / 50, -1, 1); $('stick').firstElementChild.style.transform = `translate(${stick.x * 35}px,${stick.y * 35}px)`; return; }
  look.dx += (e.clientX - d[0]) * .005; look.dy += (e.clientY - d[1]) * .004; mouseLooked = true; drag.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => { drag.delete(e.pointerId); if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('prompt').onclick = () => { interact(); cv.focus(); };
let muted = false; try { muted = localStorage.getItem('ondral-muted') === '1'; } catch { /* storage blocked */ }
function loud() { return muted ? 0 : +$('vol').value; }
const setVol = () => music && music.volume.gain.setTargetAtTime(loud(), ctx.currentTime, .03);
function mute(on) { muted = on; try { localStorage.setItem('ondral-muted', on ? '1' : '0'); } catch { /* fine without it */ } $('muteB').setAttribute('aria-pressed', String(on)); setVol(); slide(); }
$('muteB').onclick = () => { mute(!muted); if (mode === 'play') cv.focus(); }; $('vol').oninput = () => muted ? mute(false) : setVol(); // moving the slider brings the sound back
$('sens').oninput = e => sens = +e.target.value;
const setCalm = e => { calm = $('calm').checked = $('calm0').checked = e.target.checked; }; $('calm').onchange = $('calm0').onchange = setCalm;
$('file').onchange = async e => { const f = e.target.files[0]; if (!f || !music) return; try { await music.loadTrack(await f.arrayBuffer(), 'custom'); $('ownT').textContent = f.name.replace(/\.\w+$/, ''); showSongs(); pause(false); toast('Now playing', f.name); } catch { toast('That file would not play', 'Try an MP3 or WAV.'); pause(false); } e.target.value = ''; };
$('songs').append(...SONGS.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.className = 'pick'; b.append(document.createElement('span'), document.createElement('canvas')); b.dataset.song = i; b.onclick = () => setSong(i); return b; })); showSongs();
$('fw').onclick = () => { launch(); cv.focus(); }; $('join').onclick = () => endFinale(); $('end').onclick = () => endGame();
const ASK = { quit: ['End game', 'Save and end game'], reset: ['Start over', 'Erase my progress'] }; // menu buttons that need a second press
const arm = id => { for (const k in ASK) { $(k).classList.toggle('sure', k === id); $(k).textContent = ASK[k][k === id ? 1 : 0]; } }, sure = (id, go) => { $(id).onclick = () => $(id).classList.contains('sure') ? go() : arm(id); };
sure('quit', () => endGame()); sure('reset', () => begin(null)); $('menuB').onclick = () => mode === 'watch' ? toTitle() : pause(true); $('resume').onclick = () => pause(false);
// ---------- mini player: slides up when the cursor comes near the bottom edge ----------
let playerHide = 0, playerDrag = false; addEventListener('pointerdown', e => { playerDrag = $('player').contains(e.target); }, true);
function playerUp(on) { clearTimeout(playerHide); playerHide = 0; const p = $('player'); if (p.classList.contains('up') === on) return; p.classList.toggle('up', on); p.inert = !on; if (on) { showPlayer(); slide(); } }
function playerLater() { if (!playerHide && $('player').classList.contains('up')) playerHide = setTimeout(() => playerUp(false), 500); }
const playerOk = () => (mode === 'title' || mode === 'play' || mode === 'watch') && !document.pointerLockElement && innerWidth >= 600;
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; if (!playerOk()) return playerUp(false); const up = $('player').classList.contains('up'), low = innerHeight - e.clientY;
  if (e.buttons && (playerDrag || !up)) return; // dragging the volume or the view
  if (low < (up ? 130 : 80)) playerUp(true); else playerLater();
});
document.documentElement.addEventListener('pointerleave', playerLater); document.addEventListener('pointerlockchange', () => document.pointerLockElement && playerUp(false));
function showPlayer() {
  $('pT').textContent = music?.track ? $('ownT').textContent : SONGS[song].name; $('pPlay').hidden = !!music;
  $('pS').textContent = !music ? 'Ready to play' : songBusy ? 'Loading' : muted ? 'Muted' : 'Playing';
}
function playerFrame() {
  if (!$('player').classList.contains('up')) return; if (!playerOk()) return playerUp(false); showPlayer();
  const s = music && !music.track && !songBusy ? music.stems : null, q = s?.locate(ctx.currentTime); $('pBar').style.setProperty('--p', (q ? (q.k + q.f) / s.nBars * 100 : 0) + '%');
}
const playerDo = fn => () => { if (mode === 'title') preview = true; fn(); applyLayers(); if (mode === 'play') cv.focus(); };
$('pPlay').onclick = playerDo(() => { startAudio(); showPlayer(); }); $('pPrev').onclick = playerDo(() => setSong((song + SONGS.length - 1) % SONGS.length)); $('pNext').onclick = playerDo(() => setSong((song + 1) % SONGS.length));
$('pV').oninput = () => { $('vol').value = $('pV').value; $('vol').dispatchEvent(new Event('input')); }; $('pV').onchange = () => mode === 'play' && cv.focus();

function pause(on) {
  if (on && mode === 'play') { mode = 'pause'; playerUp(false); openMenu(); document.exitPointerLock?.(); $('resume').focus(); }
  else if (!on && mode === 'pause') { mode = 'play'; closeMenu(); cv.focus(); }
}
// ---------- pause screen ----------
$('tones').innerHTML = STEM_IDS.map(id => `<li id="tn-${id}" style="--t:${css(STEMS[id].c)}"><svg viewBox="0 0 32 32" aria-hidden="true">${ICON[id]}</svg><span></span></li>`).join('');
const slide = () => { const v = $('vol'), q = $('sens'); v.style.setProperty('--v', v.value * 100 + '%'); q.style.setProperty('--v', (q.value - q.min) / (q.max - q.min) * 100 + '%'); { const p = $('pV'); p.value = v.value; p.style.setProperty('--v', (muted ? 0 : v.value * 100) + '%'); } $('volO').textContent = muted ? 'Muted' : Math.round(v.value * 100) + '%'; $('sensO').textContent = (+q.value).toFixed(1) + 'x'; };
mute(muted); $('vol').addEventListener('input', slide); $('sens').addEventListener('input', slide);
const menuInk = c => { let q = [...c]; while (.2126 * q[0] ** 2.2 + .7152 * q[1] ** 2.2 + .0722 * q[2] ** 2.2 < .3) q = q.map(v => Math.min(1, v + (1 - v) * .08)); return css(q); }; // room colour, light enough for text
const closeMenu = () => { $('menu').hidden = true; document.body.classList.remove('paused'); };
function openMenu() {
  const m = $('menu'), min = Math.floor(S.time / 60), of = (a, b) => `${a} <small>of ${b}</small>`;
  m.style.setProperty('--k', menuInk(room?.c ?? [0, .85, 1])); m.hidden = false; m.scrollTop = 0; document.body.classList.add('paused'); slide(); showSongs();
  { // crop the map to the rooms on it, so it starts at the column edge and never leaves a hole
    const v = ROOMS.filter(onMap), x0 = Math.min(...v.map(r => r.x0)), x1 = Math.max(...v.map(r => r.x1)), z0 = Math.min(...v.map(r => r.z0)), z1 = Math.max(...v.map(r => r.z1)), c = $('bigmap'), k = Math.min((innerWidth < 480 ? 150 : 200) / ((x1 - x0) * 1.03), 190 / (z1 - z0)), w = (x1 - x0) * 1.03 * k + 4, h = (z1 - z0) * k + 4;
    c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px'; drawMap(c.getContext('2d'), k * 2, 4 - x0 * 1.03 * k * 2, 4 - z0 * k * 2);
  }
  $('where').textContent = room ? `You are in ${room.name}` : 'Between rooms'; $('next').textContent = goal(); arm();
  for (const id of STEM_IDS) { $('tn-' + id).classList.toggle('on', has(id)); $('tn-' + id).lastChild.textContent = has(id) ? STEMS[id].name : 'Not found yet'; }
  $('mNotes').innerHTML = of(S.notes.length, NOTES.length); $('mHerd').innerHTML = of(S.herd.length, KINDS.length); $('mTacos').textContent = S.tacos; $('mTime').innerHTML = min ? `${min} <small>min</small>` : `${Math.floor(S.time)} <small>s</small>`;
  $('keyF').hidden = !(perfect() && S.done);
  SONGS.forEach(async s => { try { s.man ??= await (await fetch(s.dir + 'manifest.json')).json(); } catch { /* the row just has no waveform */ } });
}
// Each song row shows how loud every bar is, and the playing one fills up as it goes.
let resized = false; addEventListener('resize', () => { resized = true; }); // resizing wipes the canvas, and nothing else redraws it while paused
function drawMenu() {
  $('menu').style.setProperty('--b', calm ? 0 : U.uKick.value.toFixed(2)); const k = getComputedStyle($('menu')).getPropertyValue('--k'), st = music?.stems, now = ctx?.currentTime ?? 0;
  $('songs').querySelectorAll('button').forEach((b, i) => {
    const on = b.getAttribute('aria-pressed') === 'true', m = SONGS[i].man, c = b.lastChild, say = songBusy && i === song ? 'Loading' : on ? 'Playing' : ''; if (b.children[0].textContent !== say) b.children[0].textContent = say; if (!m || !on) return;
    const w = c.width = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)), h = c.height = Math.round(34 * Math.min(devicePixelRatio, 2)), g = c.getContext('2d'), n = m.energy.length, s = on && !songBusy && st?.segs?.filter(q => q.t <= now).at(-1); let at = -1;
    if (s) { const t = m.bars[s.bar] + now - s.t; at = m.bars.findIndex(q => q > t) - 1; }
    for (let j = 0; j < n; j++) { const e = Math.max(.08, m.energy[j]) * h * (j === at && !calm ? .8 + .2 * U.uKick.value : .9); g.fillStyle = j === at ? '#fff' : on && j < at ? k : on ? '#66718c' : '#4a546c'; g.fillRect(j / n * w, (h - e) / 2, w / n * .62, e); }
  });
}
$('menu').addEventListener('keydown', e => { // arrows walk the menu, so nobody has to leave the arrow keys
  const up = e.code === 'ArrowUp', dn = e.code === 'ArrowDown'; if (e.code === 'Space' || e.code === 'Enter') e.stopPropagation(); if (!up && !dn) return; e.preventDefault(); e.stopPropagation();
  const f = [...$('menu').querySelectorAll('button,input')].filter(q => q.offsetParent && !q.hidden), i = f.indexOf(document.activeElement); f[(i + (dn ? 1 : -1) + f.length) % f.length].focus();
});

// ---------- flow ----------
function begin(state) {
  startAudio(); $('title').hidden = true; closeMenu(); $('hud').hidden = false; $('menuB').textContent = 'Menu'; mode = 'play'; S = Object.assign(fresh(), state || {}); $('card').hidden = true; $('hud').classList.remove('fin'); preview = false; party.stop(); partyAt = 0; tc.fly.length = 0; pub.t = -1; pub.level = 0; tc.move = S.fed ? 1 : 0; cueNext(); [P.x, P.z, P.yaw] = S.pos; P.pitch = P.vx = P.vz = P.y = P.fall = 0; room = null;
  puzzle.step = 0; puzzle.solved = has('guitar'); puzzle.lamps.clear(); if (has('voice')) LAMPS.forEach((_, i) => puzzle.lamps.add(i)); for (const a of herd.splice(0)) scene.remove(a.g);
  for (const id in dyn.doors) { const d = dyn.doors[id]; d.seq = null; d.crack = 0; d.target = d.open = S.doors.includes(id) ? 1 : 0; d.col.off = !!d.open; }
  music.finale = S.done; applyLayers(); hud(); cv.focus(); nextAnimal = U.uTime.value + 14; grade.uniforms.uFade.value = 1;
  if (S.done && perfect() && !S.party) { partyAt = U.uTime.value + 3; toast('Every note found', 'Your party is about to start.', [1, .8, .1], 3); }
}
function canContinue() { return ['stems', 'notes', 'doors', 'herd'].some(k => saved?.[k]?.length); }
function toTitle() { mode = 'title'; $('hud').hidden = true; $('title').hidden = false; $('hud').classList.remove('watch'); shotT = 0; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* none */ } $('cont').hidden = !canContinue(); if (music) { music.finale = false; applyLayers(); } }
$('play').onclick = () => begin(null); $('cont').onclick = () => begin(saved);
$('watch').onclick = () => { startAudio(); $('title').hidden = true; mode = 'watch'; shotT = 0; music.finale = true; applyLayers(); music.buildUp(); $('hud').hidden = false; $('menuB').textContent = 'Exit'; $('goal').textContent = $('count').textContent = ''; for (const id of STEM_IDS) $('st-' + id).classList.add('on'); mapCtx.clearRect(0, 0, 336, 392); toast('Sit back', 'Press Escape to leave', [1, 0, .6]); $('fw').hidden = true; };

function openDoor(d) { if (d.seq) return; const T = music.doorTime(); d.seq = { t: 0, T, n: 0 }; music.doorCharge(T); if (!S.doors.includes(d.id)) S.doors.push(d.id); save(); }
const doorPt = (d, x, y, z) => d.axis === 'x' ? [d.x + z, y, d.z - x] : [d.x + x, y, d.z + z]; // door-local to world
function doorSeq(d, dt, t) {
  const q = d.seq; if (!q) { d.lock.visible = d.open < .02; d.lock.scale.setScalar(1); d.lock.position.z = 0; d.lock.rotation.z = d.lock.rotation.z * .9; for (const s of d.segs) s.visible = false; return; }
  q.t += dt; const k = q.t / q.T, side = (d.axis === 'x' ? cam.position.x - d.x : cam.position.z - d.z) > 0 ? 1 : -1, lit = Math.floor(Math.min(1, k / .82) * 12);
  d.segs.forEach((s, i) => s.visible = i < lit); d.lock.rotation.z = -Math.pow(k, 3) * 14; d.lock.scale.setScalar(1 + (k > .82 ? .25 : .06 * Math.sin(k * 60)));
  if (lit > q.n) { q.n = lit; const a = Math.PI / 2 - lit / 12 * 6.283; fx.sparks(...doorPt(d, Math.cos(a) * 1.25, 2.2 + Math.sin(a) * 1.25, side * .5), d.c, 3, 2); }
  if (!q.vent && k > .8) { q.vent = 1; dropKick = Math.max(dropKick, calm ? .05 : .22); for (const x of [-2.2, 2.2]) for (const y of [.4, 2, 3.4]) { const p = doorPt(d, x, y, side * .6), v = doorPt({ axis: d.axis, x: 0, z: 0 }, -Math.sign(x) * 2.4, 0, side * 2.6); fx.steam(...p, v[0], .5, v[2], [.55, .65, .8], 9); } }
  d.crack = k > .84 ? .035 : 0; d.shake = Math.max(d.shake || 0, k * k * .55);
  if (q.t >= q.T) { d.seq = null; d.crack = 0; d.target = 1; d.fast = 1; d.col.off = true; d.shake = 0; d.lock.visible = false; for (const s of d.segs) s.visible = false; dropKick = calm ? .3 : 1.15; const c = d.c, r = calm ? .15 : .5; grade.uniforms.uTint.value.setRGB(c[0] * r, c[1] * r, c[2] * r); pulse(d.x, d.z, calm ? 1 : 3);
    fx.sparks(...doorPt(d, 0, 2.2, side * .5), d.c, 70, 8); for (const x of [-2.3, 2.3]) fx.sparks(...doorPt(d, x, 4, side * .4), [1, .6, .2], 22, 4); for (let i = 0; i < 5; i++) { const v = doorPt({ axis: d.axis, x: 0, z: 0 }, (i - 2) * 1.4, 0, side * 4); fx.steam(...doorPt(d, (i - 2) * .8, .5, side * .3), v[0], .6, v[2], d.c, 7); } }
}
let near = null;
function interact() { if (!near || mode !== 'play') return; if (near.animal) return meet(near.animal); if (near.taco) return ringBell(); if (near.camel) return feed(); if (near.party) return startFinale(); if (near.bar) return order(); const d = near.door; if (d.req.every(has)) openDoor(d); else { music.deny(); d.shake = 1; } }
function meet(a) { if (a.met) return; a.met = true; a.until = a.k === undefined ? U.uTime.value + 14 : 1e6; a.hop = 1; music.animal(a.kind); const isNew = !S.herd.includes(a.kind); if (isNew) S.herd.push(a.kind); toast(isNew ? `You met the ${a.kind}` : `The ${a.kind} remembers you`, isNew ? 'It will come to the party.' : '', [.15, 1, .3], 2); hud(); save(); }
// ---------- tacos ----------
const tc = { ring: 0, fly: [], big: null, eat: 0, col: { x0: CAMEL.x - 1, x1: CAMEL.x + 4.5, z0: CAMEL.z - 3, z1: CAMEL.z + 3, off: true } }; colliders.push(tc.col);
function ringBell() { if (tc.fly.length) return; tc.ring = 1; music.bell(); if (S.drunk) { tc.fly.push({ t: 0, from: P.z < 0 ? [TRUCK.x + .6, 2, TRUCK.z - 1] : [TACO.x, 1, TACO.z - .9], to: null, done: eatTaco }); return; } if (S.tacos >= CAMEL.need) { toast('Three is plenty', 'Save room for the bass.', [1, .8, .1], 1.6); return; } tc.fly.push({ t: 0, from: P.z < 0 ? [TRUCK.x + .6, 2, TRUCK.z - 1] : [TACO.x, 1, TACO.z - .9], to: null, done: () => { S.tacos++; music.crunch(); toast(['One taco', 'Two tacos', 'Three tacos'][S.tacos - 1], S.tacos === 3 ? 'Somebody out there is hungry.' : 'Ring it again.', [1, .8, .1], 1.8); hud(); save(); } }); }
function feed() {
  if (S.tacos < CAMEL.need) { music.animal('camel'); toast('The camel is unimpressed', `It wants ${CAMEL.need} tacos. You have ${S.tacos || 'none'}.`, [1, .8, .1], 2); return; } if (tc.fly.length || S.fed) return;
  for (let i = 0; i < 3; i++) tc.fly.push({ t: -i * .43, from: null, to: [CAMEL.x + .7, 4, CAMEL.z - 3.2], done: () => { S.tacos--; music.crunch(); tc.eat = 1; hud(); if (!S.tacos) setTimeout(() => { S.fed = true; tc.col.off = true; music.animal('burp'); pulse(CAMEL.x, CAMEL.z, 2.2); if (!S.herd.includes('camel')) S.herd.push('camel'); toast('BUUURP', 'The camel steps aside. You have a friend for life.', [1, .8, .1], 3.4); hud(); save(); }, 700); } });
}
function tacos(dt, t) {
  tc.ring *= Math.exp(-dt * 2); tc.eat *= Math.exp(-dt * 4); dyn.bell.rotation.z = Math.sin(t * 24) * tc.ring * .6; dyn.bell.position.y = 3.72 + U.uKick.value * .1;
  dyn.tacos.forEach((g, i) => { const f = tc.fly[i]; g.visible = !!f && f.t > 0; if (!f) return; f.t += dt * (f.to ? 1.7 : 1.2); const k = clamp(f.t, 0, 1), me = [cam.position.x - Math.sin(P.yaw) * .5, 1.1, cam.position.z - Math.cos(P.yaw) * .5], a = f.from || me, b = f.to || me; g.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * 1.5, lerp(a[2], b[2], k)); g.rotation.set(0, t * 7, t * 3); g.scale.setScalar(1 - k * .3); });
  for (const f of [...tc.fly]) if (f.t >= 1) { tc.fly.splice(tc.fly.indexOf(f), 1); f.done(); }
  if (!tc.big) { tc.big = makeAnimal('camel'); scene.add(tc.big); } const g = tc.big, all = mode === 'title' || mode === 'watch'; tc.move = damp(tc.move ?? (S.fed ? 1 : 0), S.fed && !all ? 1 : 0, 1.4, dt); tc.col.off = S.fed;
  const hb = Math.abs(Math.sin(U.uBeat.value * Math.PI / 2)); g.position.set(CAMEL.x + tc.move * 2, hb * (.1 + .35 * U.uEnergy.value * (S.fed ? 1 : .3)), CAMEL.z + .4 + tc.move * 6.6); g.rotation.set(0, Math.PI / 2, Math.sin(U.uBeat.value * Math.PI / 2) * .05 + tc.eat * .12); g.scale.setScalar(2.1);
}
function collect(id) {
  const s = STEMS[id]; S.stems.push(id); toast(s.name, s.blurb, s.c, 3.4); music.win(); applyLayers(); music.buildUp(id); setTimeout(cueNext, 4000); pulse(...s.pos, 2.2); hud(); save();
}
function hurt(msg) { if (msg) toast(msg, '', [1, .1, .2], 1.2); grade.uniforms.uTint.value.setRGB(.9, 0, .1); }

// ---------- movement ----------
const R = .5;
function blockAt(x, z) {
  for (let pass = 0; pass < 2; pass++) for (const c of colliders) {
    if (c.off || x < c.x0 - R || x > c.x1 + R || z < c.z0 - R || z > c.z1 + R) continue; const nx = clamp(x, c.x0, c.x1), nz = clamp(z, c.z0, c.z1), dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
    if (d > 1e-5) { if (d < R) { x = nx + dx / d * R; z = nz + dz / d * R; } } else { const o = [[x - c.x0 + R, -1, 0], [c.x1 - x + R, 1, 0], [z - c.z0 + R, 0, -1], [c.z1 - z + R, 0, 1]].sort((a, b) => a[0] - b[0])[0]; x += o[1] * o[0]; z += o[2] * o[0]; }
  }
  return [x, z];
}
// ---------- drinks at LOW END ----------
const pub = { t: -1, i: 0, level: 0, hic: 0, from: 0 };
function order() {
  if (pub.t >= 0) return; if (S.drunk >= 3) { dyn.bar.hail = 1; music.deny(); toast('You are cut off', 'The barkeep points eight arms at the taco truck.', [.6, .2, 1], 3); return; }
  pub.t = 0; pub.i = S.drunk; pub.from = clamp(P.x - BAR.x, -3.4, 3.4); pub.sip = false; dyn.bar.hail = 1; dyn.bar.mineLiquid.uniforms.uC.value.setRGB(...DRINKS[pub.i].c); music.shake();
}
function eatTaco() {
  music.crunch(); S.eat--; if (S.eat > 0) toast('One taco down', 'The street has stopped spinning. Mostly.', [1, .8, .1], 2.4); else { S.drunk = S.eat = 0; music.win(); toast('Steady again', 'You can leave whenever you like. Or go back for another.', [.15, 1, .3], 3); for (const a of herd) if (a.fly) a.until = U.uTime.value + 1; } hud(); save();
}
// ---------- dispensary ----------
let browsing = -1; // the product whose name was last shown; stepping away resets it
function dispensary(t) {
  dispensaryFrame(dyn, t); if (mode !== 'play') return; const i = productAt(P.x, P.z); if (i < 0) { browsing = -1; return; }
  if (i !== browsing && toastT <= 0) { browsing = i; const p = PRODUCTS[i]; toast(p.name, p.sub, p.c, 3); }
}
function drinks(dt, t) {
  const B = dyn.bar, live = mode === 'play' || mode === 'pause', want = live && S.drunk ? [0, .45, .72, 1][S.drunk] * (S.eat > 1 ? 1 : .5) : 0; if (Math.abs(want - (pub.want ?? 0)) > .001) { pub.want = want; music?.tipsy(want); } pub.level = damp(pub.level, want, .9, dt); B.hail *= Math.exp(-dt * 1.1);
  grade.uniforms.uDrunk.value = pub.level * (calm ? .3 : 1); barFrame(dyn, t, U.uBeat.value, U.uKick.value); for (const r of B.ropes) r.visible = live && S.drunk > 0; const g = B.mine; g.visible = pub.t >= 0 && live;
  if (pub.t >= 0) { // slide down the bar, float up, tip back
    pub.t += dt; const q = pub.t, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), lift = clamp((q - 1.5) / .7, 0, 1), e = lift * lift * (3 - 2 * lift), tip = clamp((q - 2.3) / .8, 0, 1) - clamp((q - 3.3) / .3, 0, 1), sl = clamp((q - .8) / .7, 0, 1), x0 = BAR.x + pub.from * (1 - (1 - sl) ** 3), hx = cam.position.x - sn * .62 + cs * .1, hz = cam.position.z - cs * .62 - sn * .1;
    g.visible &&= q > .75; g.position.set(lerp(x0, hx, e), lerp(1.18, cam.position.y - .52 + tip * .14, e), lerp(-7.6, hz, e)); g.scale.setScalar(lerp(.32, .24, e)); g.rotation.set(tip * .95, e * P.yaw, 0); B.mineFill.visible = q < 3.1; if (sl > 0 && !pub.cl) { pub.cl = true; music.clink(); }
    if (q > 2.4 && !pub.sip) { pub.sip = true; music.gulp(); }
    if (q > 3.6) { pub.t = -1; pub.cl = false; S.drunk++; S.eat = 2; const d = DRINKS[pub.i]; grade.uniforms.uTint.value.setRGB(...d.c.map(v => v * (calm ? .15 : .5))); dropKick = Math.max(dropKick, calm ? .1 : .5); pulse(P.x, P.z, 1.5); pub.hic = t + 3; toast(d.name, d.sub, d.c, 3.4); hud(); save(); }
  }
  if (S.drunk && mode === 'play') {
    if (t > pub.hic) { pub.hic = t + 5 + Math.random() * 8 / S.drunk; music.hic(); pub.jolt = calm ? .2 : 1; }
    if (herd.filter(a => a.fly).length < S.drunk * 2 && Math.random() < dt * .7) { const a = Math.random() * 6.283, r = 5 + Math.random() * 7; const f = spawnAnimal(['pig', 'cow', 'sheep', 'chicken'][Math.random() * 4 | 0], clamp(P.x + Math.cos(a) * r, 29, 75), clamp(P.z + Math.sin(a) * r, -6, 7), 12 + Math.random() * 8, false); f.fly = 3 + Math.random() * 3; f.met = true; }
  }
  pub.jolt = (pub.jolt || 0) * Math.exp(-dt * 9);
}
const beat8 = off => (music.beat + off) % 8, laserOn = l => beat8(l.off) < 4.2, tileOn = t => beat8(t.g ? 4 : 0) < 6;
function move(dt) {
  if (P.fall > 0) { P.fall -= dt; P.vy -= 22 * dt; P.y += P.vy * dt; grade.uniforms.uFade.value = clamp(1 - P.fall / .5, 0, 1); if (P.fall <= 0) { P.y = P.vy = P.vx = P.vz = 0; if (P.x < -76) P.x = -79.5; else { P.x = -51.5; P.yaw = Math.PI / 2; } P.z = -62; P.fall = 0; } return; }
  const K = (...a) => a.some(k => keys.has(k)) ? 1 : 0, turn = K('ArrowLeft', 'KeyQ') - K('ArrowRight', 'KeyR');
  P.turn = damp(P.turn || 0, turn, 12, dt); P.yaw += P.turn * 2.3 * sens * dt - look.dx * sens; P.pitch = clamp(P.pitch - look.dy * sens, -1.1, 1.1); look.dx = look.dy = 0; if (!mouseLooked) P.pitch = damp(P.pitch, 0, 2, dt);
  let f = K('ArrowUp', 'KeyW') - K('ArrowDown', 'KeyS') - stick.y, s = K('KeyD') - K('KeyA') + stick.x; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  if (l > .1 && !calm) P.yaw += Math.sin(U.uTime.value * .9) * .42 * pub.level * dt;
  const v = (K('ShiftLeft', 'ShiftRight') ? 11.5 : 7.2) * (1 - .18 * pub.level), sn = Math.sin(P.yaw), cs = Math.cos(P.yaw); P.vx = damp(P.vx, (-sn * f + cs * s) * v, 11, dt); P.vz = damp(P.vz, (-cs * f - sn * s) * v, 11, dt);
  let x = P.x + P.vx * dt, z = P.z + P.vz * dt;
  for (const q of LASERS) if (laserOn(q) && Math.abs(z - q.z) < 3 && Math.abs(x - q.x) < .75) { const side = Math.sign(P.x - q.x) || 1; x = q.x + side * 1.6; P.vx = side * 9; music.zap(); hurt('Wait for the gap'); }
  { const p = dyn.pool, d = Math.hypot(x - p.x, z - p.z), was = Math.hypot(P.x - p.x, P.z - p.z); if (Math.abs(z - p.z) > 1.35 || x > p.x + 2.4) { if (was >= p.r && d < p.r + .3) { x = p.x + (x - p.x) / d * (p.r + .3); z = p.z + (z - p.z) / d * (p.r + .3); } else if (d < p.r && d > 2.3) { if (x < p.x) z = p.z + clamp(z - p.z, -1.35, 1.35); else { x = p.x + (x - p.x) / d * 2.3; z = p.z + (z - p.z) / d * 2.3; } } } }
  if (S.drunk) { // no walking off until you have eaten
    const w = x < 28, n = z < -10.4 && Math.abs(x - 60) < 4; if (w || n) { if (w) { x = 28.2; P.vx = 8; } else { z = -10.2; P.vz = 8; } if (U.uTime.value > (pub.warn || 0)) { pub.warn = U.uTime.value + 2; music.deny(); toast('Tacos first', S.eat === 1 ? 'One more and you can go.' : 'Eat two and you can go.', [1, .8, .1], 2.2); } } }
  [x, z] = blockAt(x, z); P.bob += Math.hypot(x - P.x, z - P.z); P.x = x; P.z = z;
  if (x > VOID.x0 + .1 && x < VOID.x1 - .1 && z > VOID.z0 && z < VOID.z1 && !TILES.some(t => tileOn(t) && Math.abs(x - t.x) < 2.35 && Math.abs(z - t.z) < 3.25)) { P.fall = .8; P.vy = 0; music.sweep(500, 40, .8, 'triangle', .3); hurt(); }
}

// ---------- animals ----------
let nextAnimal = 20;
function spawnAnimal(kind, x, z, life, mirror) { const g = makeAnimal(kind, mirror); g.position.set(x, 0, z); scene.add(g); const a = { kind, g, until: U.uTime.value + life, born: U.uTime.value, hop: 0, flip: Math.random() < .5 ? 1 : -1 }; herd.push(a); return a; }
function animals(dt, t) {
  if (mode === 'play' && t > nextAnimal && room) {
    nextAnimal = t + 16 + Math.random() * 26; if (Math.random() < .75 && herd.filter(a => a.k === undefined && !a.fly).length < 3) for (let i = 0; i < 20; i++) { // sometimes nothing shows up, and that is the point
      const a = Math.random() * 6.283, r = 6 + Math.random() * 9, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (x < room.x0 + 2 || x > room.x1 - 2 || z < room.z0 + 2 || z > room.z1 - 2) continue; if (room.id === 'temple' && x < -52 && x > -80) continue; if (room.id === 'oasis' && Math.hypot(x - 66, z + 62) < 16) continue;
      if (colliders.some(c => x > c.x0 - 1.6 && x < c.x1 + 1.6 && z > c.z0 - 1.6 && z < c.z1 + 1.6)) continue; const un = KINDS.filter(k => !S.herd.includes(k) && k !== 'camel'); const kind = Math.random() < .1 ? 'camel' : un.length && Math.random() < .7 ? un[Math.random() * un.length | 0] : KINDS[Math.random() * KINDS.length | 0]; spawnAnimal(kind, x, z, 22 + Math.random() * 12); break;
    }
  }
  const b = U.uBeat.value;
  for (const a of [...herd]) {
    const dx = cam.position.x - a.g.position.x, dz = cam.position.z - a.g.position.z, want = Math.atan2(dx, dz) + a.flip * .35; let d = (want - (a.yaw ?? want) + Math.PI) % 6.283; if (d < 0) d += 6.283; a.yaw = (a.yaw ?? want) + (d - Math.PI) * Math.min(1, dt * 3);
    a.hop *= Math.exp(-dt * 1.2); const hb = Math.abs(Math.sin(b * Math.PI / 2)), e = U.uEnergy.value; a.g.position.y = hb * (.12 + .3 * e * e + a.hop * .6) + (a.fly ? a.fly + Math.sin(t * .8 + a.born) * .6 : 0); a.g.rotation.set(0, a.yaw, Math.sin(b * Math.PI / 2) * (.05 + .09 * e));
    const age = t - a.born, left = a.until - t, k = clamp(Math.min(age * 2, left * 2), 0, 1); a.g.scale.set((a.flip * 1.05 * (a.big || 1)) * (k < 1 && Math.random() < .3 ? .2 : 1), (a.big || 1) * 1.05 * k + .001, a.big || 1); if (left < 0) { scene.remove(a.g); a.g.traverse(o => o.geometry?.dispose()); herd.splice(herd.indexOf(a), 1); }
  }
  // now and then a saucer borrows a cow
  const u = dyn.ufo, cyc = t % 75; u.visible = cyc > 30 && cyc < 58; if (u.visible) { const p = (cyc - 30) / 28; u.position.set(-60 + p * 120, 17 + Math.sin(t) * .8, -80 - Math.sin(p * 3.1) * 8); u.rotation.y = t; if (!ufoCow) { ufoCow = makeAnimal('cow'); scene.add(ufoCow); } ufoCow.visible = true; ufoCow.position.set(u.position.x, 3.6 + p * 11, u.position.z); ufoCow.rotation.set(t * .7, t * .5, t * .9); } else if (ufoCow) ufoCow.visible = false;
}
let ufoCow = null;

// ---------- cameras for title, watch mode and the finale ----------
const SHOTS = [ // from xyz, to xyz, look-at start, look-at end
  [[0, 2.2, -84], [0, 3.6, -74], [0, 6, -97], [0, 7, -97]], [[28, 1.9, 2.5], [44, 2.3, 1.5], [60, 12, 0], [74, 8, 0]], [[-30, 1.8, -7], [-40, 2.4, 7.5], [-48, 2.4, 4], [-60, 2, -4]], [[14, 2.4, 13], [-9, 3.4, 13], [0, 3, 0], [0, 3, -2]],
  [[0, 2, -118], [0, 5, -132], [0, 9, -160], [0, 13, -166]], [[-47, 2.6, -64], [-54, 4.5, -58], [-90, 4, -62], [-90, 5, -62]], [[51, 2.2, -50], [79, 3.4, -47], [66, 6, -68], [66, 7.5, -69]], [[-10, 6, -34], [8, 9, -52], [0, 1, -66], [0, 6, -97]], [[24, 9, -120], [-24, 6, -122], [0, 5, -140], [0, 6, -150]], [[12, 1.3, -47], [-6, 1.6, -46], [0, 3, -62], [0, 3, -66]],
];
let shot = 0, shotT = 0; const v3 = new THREE.Vector3(), L3 = new THREE.Vector3();
function cinema(dt) {
  const len = mode === 'watch' ? 6.86 : 9; shotT += dt; if (shotT > len) { shotT = 0; shot = (shot + 1) % SHOTS.length; grade.uniforms.uFade.value = mode === 'watch' ? .3 : 1; }
  const s = SHOTS[shot], p = shotT / len, q = p * p * (3 - 2 * p); cam.position.set(...s[0]).lerp(v3.set(...s[1]), lerp(p, q, .4)); L3.set(...s[2]).lerp(v3.set(...s[3]), q); cam.lookAt(L3);
  const r = ROOMS.find(r => cam.position.x > r.x0 && cam.position.x < r.x1 && cam.position.z > r.z0 && cam.position.z < r.z1); if (r && music && music.room !== r.id) music.setRoom(r.id);
  if (mode === 'watch' && shotT === 0 && r) { const k = KINDS[Math.random() * KINDS.length | 0]; if (Math.random() < .6 && !['temple', 'oasis', 'archive'].includes(r.id)) { const a = lerp(.55, .8, Math.random()); cam.getWorldDirection(v3); const d = 6 + Math.random() * 3; spawnAnimal(k, cam.position.x + v3.x * d + v3.z * 2.4 * a, cam.position.z + v3.z * d - v3.x * 2.4 * a, len - .3); } }
}
let fin = 0, partyAt = 0, show = null;
const perfect = () => S.notes.length === NOTES.length;
function startFinale() {
  const all = perfect(); mode = 'finale'; fin = 0; partyAt = 0; S.drunk = S.eat = 0; pub.t = -1; S.done = true; if (all) S.party = true; $('card').hidden = true; show = { all, len: all ? 46 : 32, beat: 0, n: 0, shot: -1 }; keys.clear();
  music.setRoom('drop'); hud(); $('fw').hidden = true; $('hud').classList.add('fin'); music.finale = true; applyLayers(); music.buildUp(); toast(all ? 'All forty-two' : 'Hold on', all ? 'Hold on to something.' : '', [1, .8, 0], 2.5); document.exitPointerLock?.(); $('prompt').hidden = true;
  for (const a of herd.splice(0)) scene.remove(a.g); const list = all ? KINDS : S.herd.length ? S.herd : ['goat', 'chicken'], n = all ? 18 : Math.max(8, list.length);
  for (let i = 0; i < n; i++) { const a = spawnAnimal(list[i % list.length], 0, -138, 1e6); a.big = 1.35; a.ring = all && i >= 7 ? 1 : 0; a.k = a.ring ? (i - 7) / (n - 7) : i / (all ? 7 : n); party.hat(a, i); }
}
function showCard() {
  if (!$('card').hidden) return; const all = perfect(), m = Math.floor(S.time / 60), miss = NOTES.length - S.notes.length; fin = Math.max(fin, show.len); $('toast').classList.remove('on'); $('card').style.setProperty('--k', all ? '#ffc21a' : '#ff1a9e');
  $('cardT').textContent = all ? 'Every note found' : 'The signal is whole'; $('cardP').textContent = all ? 'You heard all of it. Nothing in this world is dark any more.' : 'All five tones are playing together again.';
  $('cTime').textContent = m ? `${m} min ${Math.floor(S.time % 60)} s` : `${Math.floor(S.time)} s`; $('cNotes').textContent = `${S.notes.length} of ${NOTES.length}`; $('cHerd').textContent = `${S.herd.length} of ${KINDS.length}`;
  $('cardN').textContent = all ? (document.body.classList.contains('touch') ? 'Fireworks are yours now. Tap the Fireworks button anywhere.' : 'Fireworks are yours now. Press F anywhere to launch one.') : `${miss} ${miss === 1 ? 'note is' : 'notes are'} still out there. Find every one for a much bigger party.`; $('card').hidden = false; $('join').focus({ preventScroll: true });
}
function endFinale() {
  if (mode !== 'finale') return; $('card').hidden = true; $('hud').classList.remove('fin'); mode = 'play'; P.x = 0; P.z = -123; P.yaw = P.pitch = P.vx = P.vz = P.y = P.fall = 0; room = ROOM.drop; if (!S.seen.includes('drop')) S.seen.push('drop'); for (const a of herd) if (S.herd.includes(a.kind)) a.met = true; else a.until = U.uTime.value + 60; nextAnimal = U.uTime.value + 60; grade.uniforms.uFade.value = .6; hud(); save(); cv.focus();
}
function endGame() { // from the ending card or the menu: save, then go back to the title screen
  if (mode === 'finale') endFinale(); else if (mode === 'pause') { pause(false); save(); } else return;
  P.fall = 0; $('toast').classList.remove('on'); for (const a of herd.splice(0)) scene.remove(a.g); toTitle(); $($('cont').hidden ? 'play' : 'cont').focus({ preventScroll: true });
}
// The ending is cut like a music video: a new camera move every four bars after the drop.
const CUTS = [
  q => [[Math.sin(q * 1.4) * 17, 3 + q * 3, -138 + Math.cos(q * 1.4) * 17], [0, 8, -141]], q => [[-15 + q * 8, 1.1, -131 + q * 3], [2, 6 + q * 3, -141]], q => [[14 - q * 28, 10 + Math.sin(q * 3.1) * 3, -114], [0, 9, -146]],
  q => [[Math.sin(q * 4 + 1) * 9, 1.5 + q * 13, -138 + Math.cos(q * 4 + 1) * 9], [0, 3 + q * 9, -138]], q => [[Math.sin(q * 1.2 - 2) * 20, 2.2, -138 + Math.cos(q * 1.2 - 2) * 20], [0, 10, -138]], q => [[0, 1.4 + q * 5, -119 + q * 6], [0, 8, -150]],
];
function finaleCam(dt) {
  fin += dt; const T = 960 / (music?.stems?.man.bpm || 140), k = fin < 3.4 ? 0 : Math.floor((fin - 3.4) / T), done = fin > show.len, i = done ? 0 : k % CUTS.length;
  if (fin < 3.4) { const q = clamp(fin / 3, 0, 1); v3.set(0, 2, -124); cam.position.lerp(v3, fin < dt * 1.5 ? 1 : q * q * .2); L3.set(0, 3 + q * 4, -142); cam.lookAt(L3); }
  else { const q = done ? (fin - show.len) * .06 : ((fin - 3.4) % T) / T, [p, l] = CUTS[i](q); if (done) p[1] = 4; cam.position.set(...p); cam.lookAt(...l); if (show.shot !== (done ? 99 : k)) { show.shot = done ? 99 : k; if (k) grade.uniforms.uFade.value = calm ? .15 : .35; } }
  if (fin > 12 && !show.said) { show.said = true; toast(show.all ? 'Every note found' : 'The signal is whole', show.all ? 'You made this place sing.' : `${S.notes.length} notes and ${S.herd.length} animals came with you.`, [1, .1, .4], 5); }
  if (fin > show.len) showCard();
}
const SHAPES = ['cow', 'taco', 'heart', 'goat', 'pig', 'camel', 'chicken', 'sheep'];
let boomAt = 0, shapeI = 0, fwAt = 0, ambient = 0;
function shoot(shape, size = 1, spot) {
  const a = Math.random() * 6.283, r = 20 + Math.random() * 16, [x, y, z] = spot || [Math.cos(a) * r, 15 + Math.random() * 11, -138 + Math.sin(a) * r], beat = 60 / (music?.stems?.man.bpm || 140), b = music ? music.beat : 0, delay = (Math.ceil(b + 1.4) - b) * beat;
  party.rocket(x, y, z, cam, { shape, delay, size, pal: show?.all && mode === 'finale' && Math.random() < .5 ? PALETTES.GOLD : PALETTES.NEON }); const t = U.uTime.value; if (music && t > boomAt) { boomAt = t + .22; music.firework(delay, mode === 'finale' ? .8 : 1); }
}
const ahead = d => { cam.getWorldDirection(v3); const h = Math.hypot(v3.x, v3.z) || 1; return [cam.position.x + v3.x / h * d, 0, cam.position.z + v3.z / h * d]; };
function launch() { // the reward for finding every note
  const t = U.uTime.value; if (!S.done || !perfect() || t < fwAt) return; fwAt = t + .25; const [x, , z] = ahead(24); shoot(Math.random() < .55 ? SHAPES[shapeI++ % 8] : ['ball', 'ring', 'willow'][Math.random() * 3 | 0], .9, [x + (Math.random() - .5) * 12, 11 + Math.random() * 5, z]);
}
function celebrate(dt, t) {
  const inDrop = Math.abs(cam.position.x) < 30 && cam.position.z < -108, live = mode === 'finale', level = live ? 1 : inDrop && ((mode === 'play' && S.done) || mode === 'watch') ? .55 : 0, b = music ? music.beat : 0, pal = live && show.all ? [...PALETTES.GOLD, ...PALETTES.NEON] : PALETTES.NEON;
  if (live && fin > 3.4) {
    if (!show.drop) { show.drop = true; onDrop(); party.cannons(pal); if (show.all) party.confetti(500, pal); const all = show.all ? 'all' : 'name'; shoot(all, 1.9, [ahead(30)[0], 13, ahead(30)[2]]); for (let i = 0; i < (calm ? 3 : show.all ? 8 : 5); i++) shoot(['ball', 'ring', 'willow'][i % 3]); (show.all ? KINDS : S.herd).forEach((k, i) => setTimeout(() => mode === 'finale' && music.animal(k), 1500 + i * 430)); }
    const nb = Math.floor(b / (calm ? 2 : 1)); if (nb !== show.beat) { show.beat = nb; const n = ++show.n; // something goes up on nearly every beat
      if (n % 4 === 0) { cam.getWorldDirection(v3); const [x, , z] = ahead(27); shoot(SHAPES[shapeI++ % 8], show.all ? 1.25 : 1, [x + (Math.random() - .5) * 26, 15 + Math.random() * 5, z]); } else if (n % 2 === 0 || show.all) shoot(['ball', 'ring', 'willow'][n % 3], .8 + Math.random() * .5);
      if (n % 16 === 0) { party.cannons(pal); pulse(0, -138, calm ? .5 : 2); } if (n % 8 === 0) party.confetti(show.all ? 260 : 140, pal); if (n % 32 === 20) shoot(show.all ? 'all' : 'name', 1.9, [ahead(30)[0], 13, ahead(30)[2]]); }
  } else if (level && !live) { const nb = Math.floor(b / 4); if (nb !== ambient) { ambient = nb; const [x, , z] = ahead(24); shoot(nb % 2 ? SHAPES[shapeI++ % 8] : pickBurst(), .9, [x + (Math.random() - .5) * 16, 13 + Math.random() * 6, z]); if (nb % 2) party.confetti(70, pal); } }
  // everyone you have met keeps dancing in Zerune, however often you come back
  if (mode === 'play' && S.done && level && S.herd.length && !herd.some(a => a.k !== undefined)) S.herd.forEach((k, i) => { const a = spawnAnimal(k, 0, -138, 1e6); a.big = 1.35; a.met = true; a.k = i / S.herd.length; party.hat(a, i); });
  for (const a of herd) if (a.k !== undefined) { const q = a.k * 6.283 + (a.ring ? -1 : 1) * t * .32, r = a.ring ? 10.8 : 6.6; a.g.position.x = Math.cos(q) * r; a.g.position.z = -138 + Math.sin(q) * r; if (live && fin > 3.4) a.hop = Math.max(a.hop, a.ring ? .7 : .4); }
  party.update(dt, cam, { level, found: mode === 'watch' ? NOTES.map((_, i) => i) : S.notes, perfect: live && show.all, sign: fin > 3.4 && fin < show?.len, calm, beat: b, uH: U.uRes.value.y * 2 });
}
const pickBurst = () => ['ball', 'ring', 'willow'][Math.random() * 3 | 0];

// ---------- per-frame game logic ----------
const flash = { lit: ROOMS.map(() => 0) };
function world(dt, t) {
  const play = mode === 'play', b = U.uBeat.value, all = mode === 'title' || mode === 'watch';
  for (const id in dyn.doors) { const d = dyn.doors[id]; doorSeq(d, dt, t); d.open = damp(d.open, all ? 1 : Math.max(d.target, d.crack || 0), d.target ? 9 : 5, dt); d.shake = (d.shake || 0) * Math.exp(-dt * 8); const o = d.open * 2.35 + .001, s = Math.sin(t * 60) * d.shake * .08; d.panels[0].position.x = -o + s; d.panels[1].position.x = o + s; d.panels[0].visible = d.panels[1].visible = d.open < .985; }
  STEM_IDS.forEach((id, i) => { const got = has(id) || mode === 'watch', q = dyn.stems[id], show = !got && (id !== 'guitar' || puzzle.solved || all) && (id !== 'voice' || puzzle.lamps.size > 4 || all); q.g.visible = q.beam.visible = show; q.g.rotation.y = t * 1.3 + i; q.g.position.y = 1.6 + Math.sin(t * 2 + i) * .12; dyn.sockets[i].visible = got; dyn.sockets[i].rotation.y = t * 2 + i; dyn.sockets[i].position.y = 1.2 + .25 * Math.sin(b * 1.57 + i); });
  dyn.emblem.rotation.y = t * .5; dyn.emblem.position.y = 3.7 + U.uKick.value * .15; for (const c of dyn.cones) c.scale.set(1 + U.uBass.value * .05, 1 + U.uBass.value * .05, .35 + U.uBass.value * .8 + U.uKick.value * .35);
  { if (U.uSnare.value > .97 && t - (dyn.bt || 0) > (calm ? 6 : 1.6) && U.uEnergy.value > .45) { dyn.bt = t; dyn.bi = Math.random() * dyn.bolts.length | 0; } const age = t - (dyn.bt ?? -9); dyn.bolts.forEach((g, i) => g.visible = i === dyn.bi && age < .34 && (calm || age < .1 || age > .17)); } dyn.plants.foot.set(cam.position.x, 0, cam.position.z); dyn.dinerMoon.rotation.y = t * .08; dyn.beams.rotation.y = t * .25; dyn.halos.forEach((h, i) => { h.rotation.y = t * (i % 2 ? -.4 : .3); h.position.y = 10 + i * 2.4 + U.uBass.value * (i + 1) * .35; }); dyn.oracle.scale.set(4.8, 4.8 + U.uBass.value * .1, 4.8); for (const o of dyn.orbits) o.rotation.z = t * .09; dyn.mother.rotation.y = t * .12; dyn.mother.position.y = 17 + Math.sin(t * .5) * .5 + U.uKick.value * .2; dyn.balloons.forEach((g, i) => { const u = g.userData; g.position.set(u.x + Math.sin(t * .06 + i * 2) * 5, u.y + Math.sin(t * .35 + i) * .9, u.z + Math.cos(t * .05 + i) * 4); g.rotation.y = t * .1 + i; });
  { const l = mode === 'play' ? lost() : []; dyn.finders.forEach((g, i) => { g.visible = i < l.length; if (g.visible) g.position.set(NOTES[l[i]][0], 0, NOTES[l[i]][1]); }); }
  dyn.notes.forEach((n, i) => { n.visible = !S.notes.includes(i); n.rotation.y = t * 2 + i; n.position.y = 1.2 + .15 * Math.sin(t * 3 + i); });
  dyn.lamps.forEach((l, i) => { l.visible = !puzzle.lamps.has(i); l.position.set(LAMPS[i][0] + Math.sin(t * .5 + i * 2) * 1.2, 1.4 + .25 * Math.sin(t * 1.7 + i), LAMPS[i][1] + Math.cos(t * .43 + i) * 1.2); });
  const bt = music ? music.beat : b; dyn.lasers.forEach((l, i) => { const q = (bt + LASERS[i].off) % 8; l.visible = q < 4.2 || (q > 7.2 && Math.sin(t * 50) > 0); l.scale.y = q < 4.2 ? 1 : .3; }); dyn.tiles.forEach((g, i) => { const q = (bt + (TILES[i].g ? 4 : 0)) % 8; g.visible = q < 6 && (q < 4.8 || Math.sin(t * 28) > -.3); g.position.y = .02 - (q > 5 ? (q - 5) * .25 : 0); });
  ROOMS.forEach((r, i) => { const n = S.notes.filter(k => k >= i * 6 && k < i * 6 + 6).length; flash.lit[i] = damp(flash.lit[i], all ? .4 : n / 6, 2, dt); U.uLit.value[i] = flash.lit[i]; });
  puzzle.glow = puzzle.glow.map(g => g * Math.exp(-dt * 2.4)); dyn.stoneFx.forEach((g, i) => { const k = puzzle.solved ? .35 + .3 * U.uKick.value : puzzle.glow[i]; g.visible = k > .06; g.scale.set(1, k, 1); });
  if (!play) return; S.time += dt;

  const r = ROOMS.find(r => P.x > r.x0 && P.x < r.x1 && P.z > r.z0 && P.z < r.z1); if (r && r !== room) { const first = !S.seen.includes(r.id); room = r; if (first) S.seen.push(r.id); music.setRoom(r.id); if (first || Math.random() < .5) toast(r.name, '', r.c, first ? 2.8 : 1.4); hud(); save(); }
  for (const id of STEM_IDS) if (dyn.stems[id].g.visible && Math.hypot(P.x - STEMS[id].pos[0], P.z - STEMS[id].pos[1]) < 1.6) collect(id);
  NOTES.forEach(([x, z], i) => { if (!S.notes.includes(i) && Math.hypot(P.x - x, P.z - z) < 1.5) { S.notes.push(i); music.note(i); pulse(x, z, .9); const k = i / 6 | 0; if (S.notes.filter(n => (n / 6 | 0) === k).length === 6) toast(`${ROOMS[k].name} is fully lit`, 'All six notes found', ROOMS[k].c, 2.6); if (perfect()) { music.win(); if (S.done) partyAt = U.uTime.value + 2.6; toast('Every note found', S.done ? 'Get ready.' : 'The ending just got a lot bigger.', [1, .8, .1], 4); } hud(); save(); } });
  if (room?.id === 'oasis') dyn.lamps.forEach((l, i) => { if (!puzzle.lamps.has(i) && Math.hypot(P.x - l.position.x, P.z - l.position.z) < 1.7) { puzzle.lamps.add(i); music.note(i + 1); pulse(P.x, P.z, 1); if (puzzle.lamps.size === 5) { toast('The bloom opens', '', [.1, 1, .3]); pulse(66, -62, 2); } hud(); } });
  if (room?.id === 'dune' && !puzzle.solved && Math.hypot(P.x, P.z + 62) < 24) {
    const on = STONES.findIndex(s => Math.hypot(P.x - s.x, P.z - s.z) < 1.9);
    if (on !== puzzle.on) { puzzle.on = on; if (on >= 0) { if (puzzle.seq[puzzle.step] === on) { puzzle.step++; puzzle.glow[on] = 1.4; music.stone(on, .8); puzzle.showAt = b + 14; if (puzzle.step === 4) { puzzle.solved = true; toast('The stones sing back', '', STEMS.guitar.c); music.win(); pulse(0, -62, 2.4); hud(); } } else { puzzle.step = 0; puzzle.showAt = b + 3; music.deny(); hurt('Listen again'); } } }
    if (!puzzle.solved && b > puzzle.showAt) { const k = Math.floor(b - puzzle.showAt); if (k !== puzzle.k) { puzzle.k = k; if (k < 4) { puzzle.glow[puzzle.seq[k]] = 1.2; music.stone(puzzle.seq[k]); } } if (k >= 9) { puzzle.showAt = b; puzzle.k = -1; puzzle.step = 0; } }
  }
  // what can be opened or greeted right now
  near = null; if (Math.abs(P.x - BAR.x) < 4.4 && P.z < -4.7 && P.z > -8.5 && room?.id === 'motel' && pub.t < 0) near = { bar: true }; for (const a of herd) if (!a.met && Math.hypot(P.x - a.g.position.x, P.z - a.g.position.z) < 3.4) near = { animal: a };
  for (const id in dyn.doors) { const d = dyn.doors[id]; if (!d.target && !d.seq && Math.hypot(P.x - d.x, P.z - d.z) < 4.2) near = { door: d }; } if (Math.hypot(P.x - TACO.x, P.z - TACO.z) < 3.2 || Math.hypot(P.x - TRUCK.x, P.z - TRUCK.z) < 2.2) near = { taco: true }; if (!S.fed && !tc.fly.length && Math.hypot(P.x - CAMEL.x, P.z - CAMEL.z) < 7.5) near = { camel: true }; if (!near && S.done && Math.hypot(P.x, P.z + 138) < 5) near = { party: true };
  const pr = $('prompt'); if (near) { const press = document.body.classList.contains('touch') ? 'Tap to ' : 'Space to '; let txt, c; if (near.taco) { txt = press + (S.drunk ? 'eat a taco' : P.z < 0 ? 'order a taco' : 'ring for a taco'); c = [1, .4, 0]; } else if (near.camel) { txt = press + (S.tacos >= CAMEL.need ? 'feed the camel' : 'talk to the camel'); c = [1, .8, .1]; } else if (near.bar) { const d = DRINKS[Math.min(2, S.drunk)]; txt = press + (S.drunk > 2 ? 'ask for one more' : `order a ${d.name}`); c = d.c; } else if (near.party) { txt = press + 'start the party again'; c = [1, .1, .6]; } else if (near.animal) { txt = press + `greet the ${near.animal.kind}`; c = [.15, 1, .3]; } else { const miss = near.door.req.filter(q => !has(q)); c = miss.length ? STEMS[miss[0]].c : ROOM[near.door.b].c; txt = miss.length ? `Locked. Needs ${miss.map(m => STEMS[m].name).join(' and ')}` : press + 'open'; } if (pr.textContent !== txt) pr.textContent = txt; pr.style.setProperty('--k', css(c)); } pr.hidden = !near;
  if (room?.id === 'drop' && !S.done && Math.hypot(P.x, P.z + 138) < 8) startFinale(); else if (partyAt && t > partyAt && (music.stems || t > partyAt + 10)) startFinale();
}

// ---------- main loop ----------
const doorPull = () => { let k = 0; for (const id in dyn.doors) { const q = dyn.doors[id].seq; if (q) k = Math.max(k, (q.t / q.T) ** 1.5); } return k; };
let last = 0, slow = 0, frames = 0, mapT = 0;
function step(dt) {
  U.uTime.value += dt; const t = U.uTime.value; react(dt); dropKick *= Math.exp(-dt * 2.2);
  if (mode === 'play') move(dt); else look.dx = look.dy = 0;
  if (mode === 'title' || mode === 'watch') cinema(dt); else if (mode === 'finale') finaleCam(dt);
  else { cam.position.set(P.x, 1.7 + P.y + Math.sin(P.bob * 1.7) * (calm ? 0 : .045), P.z); cam.rotation.set(P.pitch, P.yaw, calm ? 0 : -(P.turn || 0) * .02); if (!calm) { cam.position.x += Math.sin(t * 71) * dropKick * .035; cam.position.y += Math.sin(t * 83) * dropKick * .035; const q = pub.level; cam.rotation.z += (Math.sin(t * .83) * .075 + Math.sin(t * 1.9) * .02) * q; cam.rotation.y += Math.sin(t * .61) * .05 * q; cam.rotation.x += Math.sin(t * .97) * .028 * q + pub.jolt * .07; cam.position.y += Math.sin(t * 1.2) * .06 * q + pub.jolt * .1; } }
  world(dt, t); animals(dt, t); tacos(dt, t); drinks(dt, t); dispensary(t); helloFrame(dyn, dt, P, mode === 'play'); fx.update(dt, U.uRes.value.y * 2); celebrate(dt, t);
  const fov = 74 + (calm ? 0 : U.uKick.value * 1.2 * U.uEnergy.value + dropKick * 9 - doorPull() * 13 + Math.sin(t * .7) * 5 * pub.level) + (keys.has('ShiftLeft') && mode === 'play' ? 4 : 0); cam.fov = damp(cam.fov, fov, 14, dt); cam.updateProjectionMatrix();
  bloom.strength = (calm ? .22 : .24) + (calm ? .04 : .14) * U.uKick.value * U.uEnergy.value + dropKick * .3; bloom.strength *= clamp(Math.min(innerWidth, innerHeight) / 620, .4, 1); const g = grade.uniforms; g.uAb.value = calm ? 0 : .012 + .05 * U.uSnare.value * U.uEnergy.value + dropKick * .12; if (!P.fall) g.uFade.value *= Math.exp(-dt * 5); g.uTint.value.multiplyScalar(Math.exp(-dt * 5));
  playerFrame(); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if (mode === 'play' && (mapT += dt) > .1) { mapT = 0; drawMap(); $('stems').style.setProperty('--b', U.uBass.value.toFixed(2)); }
}
function frame(ms) {
  requestAnimationFrame(frame); const raw = (ms - last) / 1000; last = ms; if (window.__hold || document.hidden) return; const dt = clamp(raw, .001, .05); if (mode === 'pause') { react(dt); drawMenu(); if (resized) { resized = false; composer.render(); } return; }
  step(dt); composer.render();
  if (raw < .5) { frames++; if (raw > .024) slow++; if (frames > 90) { if (slow > 45 && quality > .45) { quality = Math.max(.45, quality - .18); if (quality < .6) bloom.enabled = false; resize(); } frames = slow = 0; } }
}
setInterval(save, 5000);
$('play').disabled = false; $('play').textContent = 'Play'; $('cont').hidden = !canContinue(); if (new URLSearchParams(location.search).has('debug')) window.__game = {pub, dyn, herd, party, startFinale, get fin() { return fin; },   P, get S() { return S; }, get mode() { return mode; }, get music() { return music; }, get near() { return near; }, keys, step, cam, U, composer, spawnAnimal, puzzle, feed, tc, begin, bloom, laserOn, LASERS, tileOn, TILES, shots: SHOTS, setShot(i) { shot = i; shotT = 3; } };
requestAnimationFrame(frame);
requestAnimationFrame(() => requestAnimationFrame(() => dispatchEvent(new Event('ondral-ready')))); // the first frame is on screen, so the loader in index.html can open
window.claude?.hot?.snapshot?.(() => (save(), {}));
