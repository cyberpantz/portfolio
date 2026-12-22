// LOW END: a martini bar with an eight-armed barkeep. The drinking itself lives in main.js.
import * as THREE from 'three';
import { Kit, U, B, C, NOISE, MATS } from './lines.js';
import { makeAnimal } from './animals.js';

export const BAR = { x: 68.5, z: -6.4 };
export const DRINKS = [{ name: 'Blue Static', sub: 'Tastes like licking a guitar amp.', c: [.05, .6, 1] }, { name: 'Sour Comet', sub: 'Your knees are now optional.', c: [.55, 1, .1] }, { name: 'Pink Gravity', sub: 'The floor is more of a suggestion.', c: [1, .15, .6] }];
const TAU = Math.PI * 2;

// A martini glass standing on y = 0, about 1.6 tall at scale 1.
const glass = (k, c, w = .03) => { k.ring(0, 0, 0, .42, c, { n: 22, w }); k.line([[0, 0, 0], [0, .75, 0]], c, { w: w * 1.2 }); k.ring(0, 1.5, 0, .78, c, { n: 30, w: w * 1.2, b: B.KICK }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.line([[0, .75, 0], [Math.cos(a) * .78, 1.5, Math.sin(a) * .78]], c, { w: w * .8 }); } };
const olive = (k, w) => { k.line([[-.75, 1.75, .1], [.35, 1.02, -.05]], C.yellow, { w: w * .8 }); for (const [x, y] of [[-.2, 1.39], [.02, 1.24]]) for (const r of [0, 1.57]) k.at(x, y, .03, r, q => q.arc(0, 0, .13, C.green, { n: 12, w })); k.arc(.02, 1.24, .04, C.red, { n: 6, w, z: .17 }); };
const liquid = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, uC: { value: new THREE.Color(...c) }, uFill: { value: 1 } }, vertexShader: 'varying vec3 p; uniform float uTime,uBass; void main(){ p=position; vec3 q=p; if(p.y>1.3) q.y+=(sin(p.x*3.+uTime*3.)+cos(p.z*3.+uTime*2.3))*.025*(1.+uBass*2.); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',
  fragmentShader: `varying vec3 p; uniform vec3 uC; uniform float uTime,uBass;  ${NOISE} void main(){ float s=.5+.5*sin(atan(p.z,p.x)*3.+uTime*1.5+p.y*6.); vec2 b=vec2(atan(p.z,p.x)*5.,p.y*9.-uTime*1.3); float bub=smoothstep(.13,.05,length(fract(b)-.5))*step(.7,h1(floor(b))); gl_FragColor=vec4(uC*(.16+.16*s+.30*uBass)+vec3(.6)*bub*.5,1.); }` });
const drinkMesh = m => { const g = new THREE.Group(), cone = new THREE.CylinderGeometry(.68, .02, .62, 28, 4, true); cone.translate(0, 1.09, 0); const top = new THREE.CircleGeometry(.68, 28); top.rotateX(-Math.PI / 2); top.translate(0, 1.4, 0); g.add(new THREE.Mesh(cone, m), new THREE.Mesh(top, m)); return g; };

export function buildBar(scene, colliders, dyn) { // line widths are in metres, so small glasses need thin lines
  const K = new Kit(colliders);
  const X = BAR.x, bar = dyn.bar = { hail: 0 };
  // back wall of lit bottles
  const wall = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 w; uniform float uTime,uBass,uSpec[16]; ${NOISE} void main(){ float y=abs(w.y)-.95, m=w.y<0.?.25:1.; float r=floor(y/.62), fy=fract(y/.62), x=w.x*3.4+r*.5, id=floor(x), h=h1(vec2(id,r+3.)), h2=h1(vec2(id+7.,r)); float fx=abs(fract(x)-.5), neck=step(.55+.15*h2,fy), bw=mix(.33-.08*h2,.09,neck), on=step(fx,bw)*step(.07,fy)*step(fy,.90+.06*h);
      vec3 col=.5+.5*cos(6.283*(h+vec3(0.,.33,.67))); col=mix(col,vec3(1.,.2,.6),.25); float sp=uSpec[int(mod(abs(id),16.))]; vec3 back=mix(vec3(.10,.02,.16),vec3(.02,.10,.18),fy)*(.7+.5*uBass); vec3 c=mix(back,col*(.16+.32*smoothstep(bw,.0,fx)+.55*sp*step(fy,sp*1.3)),on); c+=vec3(1.,.5,.2)*step(fy,.06)*.4; gl_FragColor=vec4(c*m,1.); }` });
  const pl = new THREE.PlaneGeometry(8.4, 1.86); pl.translate(X, 1.88, -9.08); for (const g of [pl, pl.clone().scale(1, -1, 1)]) scene.add(new THREE.Mesh(g, wall));
  // counter, stools, sign
  K.at(X, 0, -7.75, 0, k => {
    k.collide(3.9, .45); k.box(7.6, 1.08, .75, C.magenta, { w: .03, b: B.BASS }); k.at(0, 1.08, 0, 0, q => q.box(8, .09, 1.0, C.cyan, { w: .025 })); for (let i = 0; i < 13; i++) k.line([[-3.6 + i * .6, .12, .39], [-3.3 + i * .6, .95, .39]], i % 2 ? C.violet : C.magenta, { w: .035, b: B.EQ, p: i });
    k.line([[-3.7, .16, .6], [3.7, .16, .6]], C.yellow, { w: .025 });
    for (let i = 0; i < 5; i++) k.at(-3 + i * 1.5, 0, 1.15, 0, q => { q.ring(0, .74, 0, .3, [C.cyan, C.yellow, C.magenta, C.green, C.orange][i], { n: 16, w: .045, b: B.KICK }); q.line([[0, 0], [0, .74]], C.white, { w: .025, k: .5 }); q.ring(0, .02, 0, .24, C.white, { n: 12, w: .02, k: .5 }); });
  });
  K.at(X, 3.0, -9.0, 0, k => { k.text('MARTINIS', .62, C.green, { w: .035, b: B.CHASE }); });
  scene.add(K.build());
  // the giant glass on the roof
  const big = new Kit([], 'flat'); glass(big, C.cyan, .06); olive(big, .06); const G = bar.big = big.build(false); G.add(drinkMesh(bar.liquid = liquid(DRINKS[2].c))); G.position.set(X, 6.7, -9.9); G.scale.setScalar(2.9); scene.add(G);
  const R = new Kit([], 'flat'); for (let i = 0; i < 12; i++) { const a = -1.15 + i / 11 * 2.3; R.line([[Math.sin(a) * 3.1, 4.2 + Math.cos(a) * 3.1, 0], [Math.sin(a) * 3.9, 4.2 + Math.cos(a) * 3.9, 0]], i % 2 ? C.magenta : C.yellow, { w: .05, b: B.CHASE, p: i / 12 }); } const rays = R.build(false); rays.position.set(X, 6.7, -10); scene.add(rays);
  // the barkeep
  const o = new Kit([], 'metal'), body = []; for (let i = 0; i <= 18; i++) { const a = Math.PI * (1 - i / 18); body.push([Math.cos(a) * .62, 1.55 + Math.sin(a) * .85]); } body.push([.5, .9], [-.5, .9]); o.line(body, C.violet, { close: true, w: .045, b: B.BASS }); o.solid(new THREE.ShapeGeometry(new THREE.Shape(body.map(p => new THREE.Vector2(...p)))).translate(0, 0, -.05));
  for (const s of [-1, 1]) { o.arc(s * .23, 1.72, .15, C.cyan, { z: .04, n: 16, w: .03 }); o.arc(s * .2, 1.7, .05, C.white, { z: .05, n: 8, w: .035 }); o.line([[s * .02, 1.18, .05], [s * .2, 1.28, .05], [s * .2, 1.07, .05]], C.red, { close: true, w: .03, b: B.KICK }); } o.arc(0, 1.5, .16, C.cyan, { a0: Math.PI * 1.1, a1: Math.PI * 1.9, z: .04, n: 8, w: .03 }); for (const [x, y] of [[-.35, 2.1], [.1, 2.22], [.38, 2.02]]) o.arc(x, y, .06, C.magenta, { z: .03, n: 7, w: .02 });
  o.line([[-.3, 2.38, 0], [.3, 2.38, 0]], C.yellow, { w: .04 }); o.line([[-.2, 2.38, 0], [-.18, 2.72, 0], [.18, 2.72, 0], [.2, 2.38, 0]], C.yellow, { w: .04 });
  bar.keep = o.build(false); bar.keep.position.set(X, .1, -8.55); scene.add(bar.keep);
  bar.arms = [-1, 1].flatMap(s => [0, 1, 2, 3].map(i => { const a = new Kit([], 'flat'), v = []; for (let j = 0; j <= 9; j++) { const t = j / 9; v.push([s * (t * (.75 + i * .28)), Math.sin(t * 3 + i) * .22 + t * (.75 - i * .38), .05 + t * .15]); } a.line(v, i % 2 ? C.magenta : C.violet, { w: .05, b: B.BASS }); for (let j = 2; j < 9; j += 2) a.arc(v[j][0], v[j][1] - .06, .035, C.cyan, { n: 5, w: .02, z: v[j][2] + .02 }); const e = v[9]; // most hands are busy
    if (i === 0) { a.at(e[0], e[1], e[2], 0, q => { q.line([[-.13, 0], [.13, 0], [.17, .38], [-.17, .38]], C.white, { close: true, w: .03, b: B.SNARE }); q.line([[-.1, .38], [-.07, .52], [.07, .52], [.1, .38]], C.white, { w: .03 }); }); } else if (i === 1) a.at(e[0], e[1], e[2], 0, q => glass(q, s > 0 ? C.green : C.orange, .013), .28);
    const g = a.build(false); g.position.set(X + s * .42, 1.25 - i * .07, -8.5); g.userData = { s, i }; scene.add(g); return g; }));
  // a regular
  const hen = bar.hen = makeAnimal('chicken', false); hen.position.set(X - 3, .78, -6.6); hen.rotation.y = Math.PI / 2; hen.scale.setScalar(.95); scene.add(hen);
  for (const [i, x] of [-3, -1.5, 2.2].entries()) { const k = new Kit([], 'flat'); glass(k, [.55, .8, 1], .010); olive(k, .009); const g = k.build(false); g.add(drinkMesh(liquid(DRINKS[i].c))); g.position.set(X + x, 1.18, -7.6); g.scale.setScalar(.3); scene.add(g); }
  // the glass that comes to you
  const m = new Kit([], 'flat'); glass(m, [.5, .75, .9], .0045); olive(m, .005); bar.mine = m.build(false); bar.mineLiquid = liquid(DRINKS[0].c); bar.mine.add(bar.mineFill = drinkMesh(bar.mineLiquid)); bar.mine.visible = false; scene.add(bar.mine);
  // what stops you at the way out
  bar.ropes = [[26.9, 0, Math.PI / 2], [60, -11.3, 0]].map(([x, z, ry]) => { const k = new Kit([], 'flat'); for (const y of [.7, 1.2, 1.7]) { const v = []; for (let i = 0; i <= 14; i++) v.push([-2.6 + i / 14 * 5.2, y + Math.sin(i / 14 * Math.PI * 4) * .09, 0]); k.line(v, C.red, { w: .05, b: B.WIGGLE }); } k.at(0, 2.35, 0, 0, q => q.text('TACOS FIRST', .55, C.yellow, { w: .045, b: B.FLICKER })); const g = k.build(); g.position.set(x, 0, z); g.rotation.y = ry; g.visible = false; scene.add(g); return g; });
}
export function barFrame(dyn, t, b, kick) {
  const { keep, arms, big, hen, hail } = dyn.bar, bob = Math.abs(Math.sin(b * Math.PI / 2)); keep.position.y = .1 + bob * .12; keep.rotation.z = Math.sin(b * Math.PI / 2) * .06; big.rotation.y = t * .35; big.rotation.z = Math.sin(t * .9) * .05;
  for (const a of arms) { const { s, i } = a.userData; a.position.y = 1.35 - i * .07 + bob * .12; a.rotation.z = s * (Math.sin(b * Math.PI / (i === 0 ? .5 : 2) + i * 1.3) * (i === 0 ? .18 + hail * .35 : .13) + hail * .25); } hen.position.y = .8 + bob * .07; hen.rotation.x = 0; hen.rotation.z = Math.sin(t * 1.1) * .12;
}
