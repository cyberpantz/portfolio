// The dispensary at FUEL, under the leaf: three products to look at. main.js shows the names as you walk up.
import * as THREE from 'three';
import { Kit, U, B, C, NOISE } from './lines.js';

export const SHELF = { z: -8.2, reach: 2.9 };
export const PRODUCTS = [
  { x: 50, name: 'Wait, Which Moon', sub: 'Grown on one of them. We wrote it down somewhere.', c: C.green },
  { x: 52, name: 'Gravity Is a Rumor', sub: 'Lights itself. Has already been smoked, tomorrow.', c: C.orange },
  { x: 54, name: 'Dude, Saturn', sub: 'Take half. The other half takes you.', c: C.magenta },
];
const TOP = 1.0, FLOAT = 1.62; // pedestal height, and where the products hover

const VERT = 'varying vec3 p,n; void main(){ p=position; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const glow = (body, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 p,n; uniform float uTime,uBass,uKick; ${NOISE} void main(){ float rim=1.-abs(normalize(n).z); ${body} }`, ...o });

function moon() { // a frosty nug with its own ring
  const g = new THREE.IcosahedronGeometry(.3, 12), v = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < v.count; i++) { q.fromBufferAttribute(v, i); const d = q.clone().normalize(), b = Math.abs(Math.sin(d.x * 6 + d.y * 3) * Math.sin(d.y * 7 - d.z * 2) * Math.sin(d.z * 6 + d.x * 2)); q.multiplyScalar(.8 + b * .55); v.setXYZ(i, q.x, q.y * 1.2, q.z); }
  g.computeVertexNormals();
  const mat = glow(`float l=length(p*vec3(1.,.83,1.)), h=smoothstep(.23,.36,l); vec3 c=mix(vec3(.01,.10,.03),vec3(.16,.62,.10),h); c+=vec3(.35,.05,.5)*rim*rim*.7; c+=vec3(.8,1.,.7)*step(.95,h1(floor(p.xy*70.)+floor(p.z*70.)))*(.35+.5*uKick); c+=vec3(1.,.4,.05)*smoothstep(.93,1.,sin(p.x*31.+sin(p.y*23.)*2.)*sin(p.z*27.))*.6; gl_FragColor=vec4(c*(.8+.4*uBass),1.);`);
  const k = new Kit([], 'flat'); k.at(0, 0, 0, 0, q => { q.ring(0, 0, 0, .56, C.yellow, { n: 40, w: .014, b: B.BASS }); q.ring(0, 0, 0, .63, C.violet, { n: 40, w: .01 }); q.at(.56, 0, 0, 0, r => { r.arc(0, 0, .045, C.cyan, { n: 10, w: .016, b: B.KICK }); }); }, 1, .38);
  const o = k.build(false); o.add(new THREE.Mesh(g, mat)); return o;
}

function preroll() { // leans in mid-air, always lit
  const o = new THREE.Group(), stick = new THREE.Group();
  const paper = new THREE.CylinderGeometry(.085, .045, .85, 20, 1);
  stick.add(new THREE.Mesh(paper, glow(`float s=.5+.5*sin(atan(p.z,p.x)+p.y*26.), tip=smoothstep(-.24,-.26,p.y), hot=smoothstep(.34,.42,p.y); vec3 c=vec3(.42,.40,.50)*(1.-rim*.6)+vec3(.05,.25,.3)*smoothstep(.9,1.,s); c=mix(c,vec3(.45,.08,.55)*(1.-rim*.5),tip); c=mix(c,vec3(1.,.28,.03)*(.8+.7*uKick),hot); gl_FragColor=vec4(c,1.);`)));
  const k = new Kit([], 'flat'); k.ring(0, .43, 0, .088, C.orange, { n: 18, w: .014, b: B.KICK }); k.ring(0, -.25, 0, .062, C.magenta, { n: 16, w: .01, b: B.BASS }); stick.add(k.build(false));
  stick.rotation.z = -.75; o.add(stick);
  const s = new Kit([], 'flat'); for (const [j, c] of [C.cyan, C.violet, C.magenta].entries()) { const v = []; for (let i = 0; i <= 22; i++) { const t = i / 22; v.push([.3 + Math.sin(t * 7 + j * 2.1) * (.03 + t * .13), .33 + t * .75, Math.cos(t * 6 + j * 2.1) * (.02 + t * .1)]); } s.line(v, c, { w: .011, b: B.WIGGLE, p: j, k: .65 }); }
  o.add(s.build(false)); return o;
}

function gummy() { // a cube with weather inside
  const mat = glow(`float a=atan(p.y,p.x), r=length(p.xy)*8.; float s=.5+.5*sin(a*2.+r-uTime*1.1+sin(p.z*9.+uTime*.7)*1.6), u=.5+.5*sin(p.y*11.+p.z*8.+uTime*.8); vec3 c=mix(vec3(.75,.02,.42),vec3(.08,.18,.95),s); c=mix(c,vec3(1.,.55,.05),u*u*.45); c+=vec3(1.)*step(.982,h1(floor(p.xy*42.)+floor(p.z*42.)))*.8; gl_FragColor=vec4(c*(.65+.4*uBass),.86);`, { transparent: true });
  const k = new Kit([], 'flat'); k.at(0, -.26, 0, 0, q => q.box(.52, .52, .52, C.magenta, { w: .014, b: B.BASS, solid: false }));
  k.at(0, 0, 0, 0, q => q.ring(0, 0, 0, .55, C.yellow, { n: 40, w: .013, b: B.CHASE, dp: .025 }), 1, -.35);
  const o = k.build(false); o.add(new THREE.Mesh(new THREE.BoxGeometry(.51, .51, .51), mat)); return o;
}

export function buildDispensary(scene, colliders, dyn) {
  const K = new Kit(colliders);
  K.at(52, 2.48, -9.1, 0, k => k.text('DISPENSARY', .4, C.green, { w: .024, b: B.STEADY }));
  K.at(52, 0, SHELF.z, 0, k => k.collide(2.5, .45));
  for (const { x, c } of PRODUCTS) K.at(x, 0, SHELF.z, 0, k => {
    k.box(.62, TOP, .62, c, { w: .022, b: B.BASS }); k.ring(0, TOP + .02, 0, .24, C.white, { n: 24, w: .014, b: B.KICK });
    for (let i = 1; i < 4; i++) k.line([[-.2, i * .25, .33], [.2, i * .25, .33]], c, { w: .014, b: B.CHASE, p: i * .25 });
  });
  scene.add(K.build());
  dyn.products = [moon, preroll, gummy].map((make, i) => { const g = make(); g.position.set(PRODUCTS[i].x, FLOAT, SHELF.z); scene.add(g); return g; });
}

export function dispensaryFrame(dyn, t) {
  const [nug, joint, cube] = dyn.products, lift = U.uKick.value * .03;
  dyn.products.forEach((g, i) => { g.position.y = FLOAT + Math.sin(t * .9 + i * 2.1) * .06 + lift; });
  nug.rotation.y = t * .45; joint.rotation.y = Math.sin(t * .4) * .5; cube.rotation.y = t * .35; cube.rotation.x = Math.sin(t * .5) * .2;
}

// Index of the product the player is standing at, or -1.
export function productAt(x, z) {
  if (z < SHELF.z || z > SHELF.z + SHELF.reach) return -1;
  return PRODUCTS.findIndex(p => Math.abs(p.x - x) < .95);
}
