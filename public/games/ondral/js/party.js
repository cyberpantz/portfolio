// The party: fireworks, confetti, dance floor, laser fans, taco rain, hats and a column of every note you found.
import * as THREE from 'three';
import { Kit, U, B, C } from './lines.js';
import { ANIMALS } from './animals.js';
import { taco, NOTES } from './world.js';

const N = 14000, CX = 0, CZ = -138, TAU = Math.PI * 2, R = Math.random, pick = a => a[R() * a.length | 0];
const NEON = [C.magenta, C.cyan, C.yellow, C.orange, C.green, C.violet], GOLD = [[1, .72, .12], [1, .9, .5], [1, .5, .08]];
const segsOf = fn => { const k = new Kit([], 'flat'); fn(k); return k.d.map(([a, b]) => [a.x, a.y, b.x, b.y]); };
const outline = kind => { const a = ANIMALS[kind], p = [...a.out, a.out[0]]; return [p, ...a.in].flatMap(l => l.slice(1).map((q, i) => [l[i][0], l[i][1], q[0], q[1]])); };
const sample = (segs, n) => { // evenly spaced points along line segments, centred and scaled to one unit tall or two wide
  const len = segs.map(s => Math.hypot(s[2] - s[0], s[3] - s[1])), tot = len.reduce((a, b) => a + b, 0), xs = segs.flatMap(s => [s[0], s[2]]), ys = segs.flatMap(s => [s[1], s[3]]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = 1 / Math.max((x1 - x0) / 2, y1 - y0), out = [];
  for (let i = 0; i < n; i++) { let d = (i + .5) / n * tot, j = 0; while (d > len[j] && j < len.length - 1) d -= len[j++]; const s = segs[j], q = d / (len[j] || 1); out.push([(s[0] + (s[2] - s[0]) * q - (x0 + x1) / 2) * k, (s[1] + (s[3] - s[1]) * q - (y0 + y1) / 2) * k]); }
  return out;
};

export class Party {
  constructor(scene, dyn) {
    this.dyn = dyn; this.level = 0; this.i = 0; this.dirty = []; this.nextBeat = 0; this.homes = dyn.mother.position.clone(); this.ship = 0;
    const g = this.g = new THREE.BufferGeometry(); this.at = {};
    for (const [k, n] of [['position', 3], ['aV', 3], ['aC', 3], ['aT', 4]]) { const a = this.at[k] = new THREE.BufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    this.at.aT.array.fill(-99);
    this.uH = { value: 600 };
    // every spark is worked out on the GPU from where and when it started. aT: birth time, life, size, kind (0 spark, 1 confetti, 2 picture)
    const mat = m => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uH: this.uH }, vertexShader: `attribute vec3 aV,aC; attribute vec4 aT; uniform float uTime,uH; varying vec4 c; varying float vK,vR;
      void main(){ float a=uTime-aT.x, L=aT.y, k=aT.w<.5?1.15:aT.w<1.5?1.6:3.2, q=clamp(a/max(L,.01),0.,1.); vec3 p=position+aV*(1.-exp(-k*max(a,0.)))/k; p.y-=(aT.w<.5?1.5:aT.w<1.5?.0:.35)*a*a;
        if(aT.w>.5&&aT.w<1.5){ p.y-=a*1.9; p.x+=sin(a*2.3+position.z*9.)*.5; p.z+=cos(a*1.9+position.x*7.)*.5; }
        p.y=max(p.y,.05); float f=aT.w>1.5?1.-smoothstep(.6,1.,q):pow(1.-q,1.4); float tw=aT.w<.5?mix(1.,.35+.65*step(.4,fract(sin(position.x*91.+aV.x*37.+floor(uTime*18.))*437.)),smoothstep(.45,.8,q)):1.;
        c=vec4(mix(aC,vec3(1.),.55*(1.-smoothstep(0.,.12,q))),f*tw); vK=aT.w; vR=a*6.+position.x*20.; ${m ? 'p.y=-p.y; c.a*=.3;' : ''}
        vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(aT.z*uH/max(.3,-v.z),1.5,uH*.12); if(a<0.||a>L) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec4 c; varying float vK,vR; void main(){ vec2 p=gl_PointCoord-.5; if(vK>.5&&vK<1.5){ float s=sin(vR),o=cos(vR); p=mat2(o,-s,s,o)*p; if(abs(p.x)>.36||abs(p.y)>.10+.18*abs(sin(vR*.7))) discard; gl_FragColor=vec4(c.rgb*c.a*.85,1.); return; } float r=length(p)*2.; if(r>1.) discard; gl_FragColor=vec4(c.rgb*c.a*(pow(1.-r,2.2)*1.5+smoothstep(.35,.1,r)*.7),1.); }` });
    for (const m of [0, 1]) { const o = new THREE.Points(g, mat(m)); o.frustumCulled = false; o.renderOrder = 7; scene.add(o); }

    this.shapes = {}; for (const k in ANIMALS) this.shapes[k] = sample(outline(k), 260);
    this.shapes.taco = sample(segsOf(k => taco(k, 1)), 300); this.shapes.name = sample(segsOf(k => k.text('ONDRAL', 1, C.white)), 420); this.shapes.all = sample(segsOf(k => k.text('42 OF 42', 1, C.white)), 420);
    const heart = []; for (let i = 0; i < 40; i++) { const f = q => { const a = q / 40 * TAU; return [16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)]; }; heart.push([...f(i), ...f(i + 1)]); } this.shapes.heart = sample(heart, 200);

    const root = this.root = new THREE.Group(); root.position.set(CX, 0, CZ); root.visible = false; scene.add(root);
    this.uP = { value: 0 }; this.uCalm = { value: 0 }; this.uGold = { value: 0 };
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12.9, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uP: this.uP, uCalm: this.uCalm, uGold: this.uGold }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uBeat,uKick,uBass,uP,uCalm,uGold; float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
      void main(){ vec2 g=v/1.55, i=floor(g), f=abs(fract(g)-.5); float bt=floor(uBeat*mix(1.,.25,uCalm)); float s=h(i+mod(bt,64.)*1.7), wave=.5+.5*sin(length(i)*1.1-uBeat*1.57); vec3 c=.5+.5*cos(6.283*(s+vec3(0.,.33,.67))+vec3(.4,2.,4.)); c=mix(c*c,vec3(1.,.55,.08)*(.4+s),uGold*.6);
        float on=step(.45,s)*(.35+.65*wave), e=smoothstep(.47,.43,max(f.x,f.y)); gl_FragColor=vec4(c*e*(on*(.30+.30*uKick*(1.-uCalm)+.15*uBass)+.03)*uP*smoothstep(12.9,11.,length(v)),1.); }` }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = .02; floor.renderOrder = 3; root.add(floor);
    const add = (fn, m) => { const k = new Kit([], 'flat'); fn(k); const o = k.build(m); root.add(o); return o; };
    this.fans = [-1, 1].map(s => { const o = add(k => { for (let i = -5; i <= 5; i++) { const a = i * .13; k.line([[0, 0, 0], [Math.sin(a) * 60, Math.cos(a) * 60, 0]], i % 2 ? C.magenta : C.cyan, { w: .05, b: B.KICK, k: .7 }); } }, false); o.position.set(s * 17, .3, -12); return o; });
    this.tacos = Array.from({ length: 26 }, () => 0); const t0 = add(k => { for (const z of [-.12, .12]) k.at(0, 0, z, 0, q => taco(q, .4)); }); this.tacos = this.tacos.map((_, i) => { const o = i ? t0.clone() : t0; if (i) root.add(o); o.userData = { a: R() * TAU, r: 3 + R() * 13, p: R(), s: .7 + R() * .6 }; return o; });
    const sign = (s, c, d) => add(k => { k.text(s, 1.15, C.white, { w: .05 }); k.at(0, 0, -.14, 0, q => q.text(s, 1.15, c, { w: .045, b: B.KICK })); k.line([[-d, -.5], [d, -.5]], c, { w: .05, b: B.CHASE }); k.line([[-d, 1.65], [d, 1.65]], c, { w: .05, b: B.CHASE }); }, false);
    this.signs = [sign('SIGNAL WHOLE', C.magenta, 6), sign('EVERY NOTE', C.yellow, 5)];
  }

  put(x, y, z, vx, vy, vz, c, birth, life, size, kind) {
    const i = this.i = (this.i + 1) % N; this.at.position.setXYZ(i, x, y, z); this.at.aV.setXYZ(i, vx, vy, vz); this.at.aC.setXYZ(i, c[0], c[1], c[2]); this.at.aT.setXYZW(i, birth, life, size, kind); this.touched = Math.min(N, (this.touched || 0) + 1);
  }
  // One rocket: a climbing trail, then a burst after `delay` seconds. Shape is a name from this.shapes, or 'ball', 'ring', 'willow'.
  rocket(x, y, z, cam, { shape = 'ball', delay = .9, pal = NEON, size = 1 } = {}) {
    const t = U.uTime.value, c = pick(pal), c2 = pick(pal), T = t + delay, x0 = x + (R() - .5) * 5;
    for (let i = 0; i < 26; i++) { const q = i / 26, e = 1 - (1 - q) ** 2; this.put(x0 + (x - x0) * e, .4 + (y - .4) * e, z, (R() - .5) * .5, -.8, (R() - .5) * .5, [1, .75, .4], t + delay * q, .45, .16, 0); }
    if (this.shapes[shape]) { // pictures face whoever is watching
      const a = Math.atan2(cam.position.x - x, cam.position.z - z), rx = Math.cos(a), rz = -Math.sin(a), s = 4.6 * size * 3.2, life = shape === 'name' || shape === 'all' ? 3.6 : 2.7; if (life > 3) this.words = T + life;
      for (const [u, v] of this.shapes[shape]) this.put(x, y, z, u * rx * s + (R() - .5) * .3, v * s + (R() - .5) * .3, u * rz * s + (R() - .5) * .3, v > .1 ? c : c2, T, life + R() * .5, .26 * Math.sqrt(size), 2);
      for (let i = 0; i < 40; i++) { const b = R() * TAU, w = R() * 2 - 1, q = Math.sqrt(1 - w * w) * 8; this.put(x, y, z, Math.cos(b) * q, w * 8, Math.sin(b) * q, c2, T, .9, .14, 0); }
      return;
    }
    const n = shape === 'willow' ? 300 : 280, sp = (shape === 'willow' ? 9 : 14) * size;
    for (let i = 0; i < n; i++) { let b = R() * TAU, w = R() * 2 - 1, q = Math.sqrt(1 - w * w), k = sp * (.82 + R() * .25), inner = i % 4 === 0; if (shape === 'ring') { w = (R() - .5) * .08; q = 1; } if (inner) k *= .5; this.put(x, y, z, Math.cos(b) * q * k, w * k + (shape === 'ring' ? Math.sin(b) * k * .35 : 0), Math.sin(b) * q * k, inner ? c2 : c, T, (shape === 'willow' ? 2.8 : 1.8) + R() * .7, .4, 0); }
  }
  confetti(n, pal) { const t = U.uTime.value; for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 17; this.put(CX + Math.cos(a) * r, 9 + R() * 9, CZ + Math.sin(a) * r, (R() - .5) * 2, R() * 2, (R() - .5) * 2, pick(pal), t + R() * 1.2, 5 + R() * 3, .24, 1); } }
  cannons(pal) { const t = U.uTime.value; for (let c = 0; c < 6; c++) { const a = c / 6 * TAU + .4, x = CX + Math.cos(a) * 11, z = CZ + Math.sin(a) * 11; for (let i = 0; i < 90; i++) { const s = 5 + R() * 15; this.put(x, .4, z, -Math.cos(a) * s * .35 + (R() - .5) * 5, s * 1.5, -Math.sin(a) * s * .35 + (R() - .5) * 5, pick(pal), t + R() * .12, 3.5 + R() * 3, .24, 1); } } }

  hat(a, i) { // a party hat that fits over whatever horns are in the way
    const q = ANIMALS[a.kind], ex = q.eye[0] - .08, top = Math.max(...q.out.filter(p => Math.abs(p[0] - ex) < .28).map(p => p[1])), k = new Kit([], 'flat'), c = NEON[i % 6], d = NEON[(i + 2) % 6], s = a.kind === 'chicken' ? .13 : .2;
    k.at(ex, top - .02, 0, 0, h => { h.ring(0, 0, 0, s, c, { n: 12, w: .025 }); h.ring(0, s * 1.3, 0, s * .55, d, { n: 10, w: .02, b: B.CHASE }); for (let j = 0; j < 5; j++) { const b = j / 5 * TAU; h.line([[Math.cos(b) * s, 0, Math.sin(b) * s], [0, s * 2.8, 0]], c, { w: .02 }); } h.arc(0, s * 2.9, s * .3, C.white, { n: 7, w: .035, b: B.SNARE }); }); a.g.add(k.build());
  }
  stop() { this.level = 0; this.root.visible = false; }

  update(dt, cam, o) { // o: { level 0-1, found: note indexes, perfect, calm, beat, uH }
    const t = U.uTime.value, d = this.dyn; this.uH.value = o.uH; this.uCalm.value = o.calm ? 1 : 0; this.uGold.value = o.perfect ? 1 : 0;
    this.level += (o.level - this.level) * (1 - Math.exp(-dt * 2.5)); if (o.level === 0 && this.level < .02) this.level = 0; const L = this.level, on = L > 0; this.root.visible = on; this.uP.value = L;
    if (this.touched) { const s = this.i - this.touched + 1; for (const k in this.at) { const a = this.at[k]; if (s < 0) { a.addUpdateRange(0, (this.i + 1) * a.itemSize); a.addUpdateRange((N + s) * a.itemSize, -s * a.itemSize); } else a.addUpdateRange(s * a.itemSize, this.touched * a.itemSize); a.needsUpdate = true; } this.touched = 0; }
    // the mothership comes over to watch
    this.ship += ((o.level === 1 ? 1 : 0) - this.ship) * (1 - Math.exp(-dt * .7)); const q = this.ship; d.mother.position.x = this.homes.x + (CX - this.homes.x) * q; d.mother.position.z = this.homes.z + (CZ - this.homes.z) * q; d.mother.position.y += 10 * q;
    if (on !== this.was) { this.was = on; if (!on) d.notes.forEach((n, i) => { n.position.x = NOTES[i][0]; n.position.z = NOTES[i][1]; n.scale.setScalar(1); }); }
    if (!on) return;
    const m = o.found.length; o.found.forEach((id, i) => { const n = d.notes[id], h = ((i + .5) / m + t * .035) % 1, a = i / m * TAU * 4 + t * .8, r = 2.6 + 3.6 * Math.sin(h * Math.PI) + U.uBass.value * .5; n.visible = true; n.position.set(CX + Math.cos(a) * r, .8 + h * 15, CZ + Math.sin(a) * r); n.rotation.y = t * 2 + i; n.scale.setScalar((1.5 + .5 * U.uKick.value) * Math.min(1, h * 8, (1 - h) * 8) * Math.min(1, L * 1.6) + .001); });
    const sw = Math.sin(o.beat * Math.PI / 8); this.fans.forEach((f, i) => { f.visible = o.level === 1; f.rotation.set(.35 * Math.sin(t * .4), 0, (i ? 1 : -1) * (.15 + .45 * sw)); });
    this.tacos.forEach(g => { const u = g.userData, h = 1 - (u.p + t * .13 * u.s) % 1; g.visible = o.level === 1; g.position.set(Math.cos(u.a) * u.r, h * 20 - .5, Math.sin(u.a) * u.r); g.rotation.set(t * u.s, t * 2.2 * u.s + u.a, 0); });
    this.signs.forEach((s, i) => { s.visible = o.level === 1 && o.sign && t > (this.words || 0) && (i === 1) === !!o.perfect; s.position.y = 7.4 + .2 * Math.sin(t * 1.5) + U.uKick.value * .15; s.rotation.y = Math.atan2(cam.position.x - CX, cam.position.z - CZ); });
  }
}
export const PALETTES = { NEON, GOLD };
