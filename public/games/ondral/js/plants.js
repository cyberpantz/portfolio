// Living things: arching grass, glass feather leaves, the great tree in Virell and tufts pushing up through the other rooms.
// Everything here is instanced and drawn twice, right way up and dimmed below the floor, like the rest of the world.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, U, B, C, NOISE } from './lines.js';

const TAU = Math.PI * 2, rng = q => () => (q = q * 16807 % 2147483647) / 2147483647, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const uFoot = { value: new THREE.Vector3(0, 0, 999) }; // where the player stands, so the grass can lean away
const HOT = [[1, .12, .16], [1, .1, .5], [0, .8, 1], [.45, .25, 1]];

const material = (vert, frag, mirror, extra = {}) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uFoot, uMir: { value: mirror ? -1 : 1 } }, ...extra,
  vertexShader: `attribute vec4 iP,iS; attribute vec3 iC; uniform float uTime,uBass,uKick,uMir; uniform vec3 uFoot; varying vec2 v; varying vec3 vC; varying float vR,vD,vY; ${NOISE}
    void main(){ v=uv; vC=iC; vR=iS.w; vec3 p; ${vert} vY=p.y; p.y*=uMir; vec4 q=viewMatrix*vec4(p,1.); vD=length(q.xyz); gl_Position=projectionMatrix*q; }`,
  fragmentShader: `varying vec2 v; varying vec3 vC; varying float vR,vD,vY; uniform float uTime,uBass,uKick,uEnergy,uMir; ${NOISE} void main(){ vec3 c; ${frag} gl_FragColor=vec4(c*exp(-vD*.015)*(uMir<0.?.28*exp(-vY*.12):1.),1.); }` });

function field(scene, base, list, vert, frag, extra, order = 0) { // list: [x, y, z, yaw, s0, s1, s2, rand, colour]
  const n = list.length, P = new Float32Array(n * 4), S = new Float32Array(n * 4), Co = new Float32Array(n * 3); list.forEach((l, i) => { P.set(l.slice(0, 4), i * 4); S.set(l.slice(4, 8), i * 4); Co.set(l[8], i * 3); });
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(Co, 3)); g.instanceCount = n;
  const grp = new THREE.Group(); for (const m of [false, true]) { const o = new THREE.Mesh(g, material(vert, frag, m, extra)); o.frustumCulled = false; o.renderOrder = order; grp.add(o); } scene.add(grp); return grp;
}

const SWAY = `float sw=sin(uTime*1.3+iP.x*.35+iP.z*.28)*.5+sin(uTime*2.9+iS.w*20.)*.16+uBass*.55*sin(uTime*7.+iS.w*30.); vec2 away=iP.xz-uFoot.xz; float near=smoothstep(1.7,.2,length(away)); away=normalize(away+.001);`;
const blades = (scene, list) => field(scene, new THREE.PlaneGeometry(1, 1, 1, 8), list, // s: height, reach, width, random
  `float t=uv.y; vec2 d=vec2(cos(iP.w),sin(iP.w)), s=vec2(-d.y,d.x); ${SWAY} float r=iS.y*t*t*(1.+.18*sw); p=iP.xyz; p.xz+=d*r+s*((uv.x-.5)*iS.z*(1.-pow(t,2.2))*(.55+.9*t*(1.-t)*2.)+sw*.07*t*t)+away*near*t*.8; p.y+=iS.x*(t-.42*(iS.y/iS.x)*t*t*t)*(1.-.45*near); p.y=max(p.y,0.);`,
  `float t=v.y, x=abs(v.x-.5)*2.; float fib=.7+.5*vn(vec2(v.x*22.+vR*50.,t*3.)); vec3 dark=mix(vec3(.05,.12,.07),vec3(.16,.07,.14),step(.6,fract(vR*7.))); c=mix(dark,vC*.42,smoothstep(.15,1.,t))*fib; c*=.55+.6*smoothstep(1.,.2,x); c+=vC*.10*smoothstep(.16,.0,x)*t;
   float hot=step(.93,fract(vR*13.7)); c+=vC*hot*(.35+.75*smoothstep(.1,.9,t))*(.7+.9*uBass); c+=vec3(0.,.12,.16)*exp(-vY*3.)*(.5+uBass);`);
const feathers = (scene, list) => field(scene, new THREE.PlaneGeometry(1, 1, 1, 6), list, // s: height, lean, width, random
  `float t=uv.y; vec2 d=vec2(cos(iP.w),sin(iP.w)), s=vec2(-d.y,d.x); ${SWAY} p=iP.xyz; p.xz+=s*(uv.x-.5)*iS.z+d*iS.y*t*t*(1.+.12*sw)+s*sw*.05*t*t+away*near*t*.6; p.y+=iS.x*t+.12;`,
  `float t=v.y, x=(v.x-.5)*2., a=abs(x), sd=x>0.?.0:.5; float k=t*9.-a*2.6+sd, f=fract(k), body=sin(clamp(t*1.04,0.,1.)*3.1416); body=pow(max(body,0.),.62)*(1.-.35*t); float edge=body*(.62+.38*f); if(a>edge) discard;
   float rib=smoothstep(.05,.0,a)+smoothstep(.10,.0,abs(f-.04))*.8, fine=smoothstep(.25,.0,abs(fract(k*5.)-.5))*.22; float rim=smoothstep(.10,.0,edge-a);
   vec3 h=mix(vC,vC.gbr*.6+vec3(.1,.2,.5),smoothstep(.1,1.,t+.25*sin(vR*40.+t*4.))); float glass=.10+.13*vn(vec2(x*3.+vR*9.,t*6.-uTime*.25)); c=h*(glass+fine*.35+rib*.30+rim*.65)*(.75+.55*uBass+.3*smoothstep(.8,1.,sin(uTime*.9+vR*50.)));`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, 4);

const barkMat = m => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uMir: { value: m } }, vertexShader: 'varying vec3 w,n; varying vec2 v; uniform float uMir; void main(){ v=uv; w=position; n=normal; vec3 p=position; p.y*=uMir; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
  fragmentShader: `varying vec3 w,n; varying vec2 v; uniform float uBass,uTime,uMir; ${NOISE} void main(){ vec2 u=vec2(v.x*9.,v.y); float r=vn(vec2(u.x*2.+vn(u*1.3)*2.,u.y*1.4)), g=smoothstep(.28,.62,r), fine=vn(vec2(u.x*9.,u.y*5.)); vec3 a=mix(vec3(.015,.012,.03),vec3(.20,.11,.17),g)*(.6+.7*fine); vec3 N=normalize(n);
    vec3 l=vec3(.1,.75,1.)*max(0.,N.y*.7+.35)*1.1+vec3(1.,.15,.6)*max(0.,N.x*.6-N.z*.2)*.9+vec3(.15,.12,.22); float d=length(w-cameraPosition); vec3 c=a*l*(1.1+.7*uBass)+vec3(1.,.1,.45)*smoothstep(.10,.0,abs(r-.30))*.10*(.4+uBass); gl_FragColor=vec4(c*exp(-d*.013)*(uMir<0.?.3:1.),1.); }` });

function tree(scene, X, Z) {
  const R = rng(4242), tubes = [], leaves = [], k = new Kit([], 'flat'), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const tube = (pts, r0, r1, seg = 9) => { const c = new THREE.CatmullRomCurve3(pts), n = pts.length * 3, g = new THREE.TubeGeometry(c, n, 1, seg), p = g.attributes.position, u = g.attributes.uv, q = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const r = r0 + (r1 - r0) * (i / n) ** .8; for (let j = 0; j <= seg; j++) { const a = i * (seg + 1) + j, f = r * (1 + .14 * Math.sin(j / seg * TAU * 3 + i * .3)); p.setXYZ(a, q.x + (p.getX(a) - q.x) * f, q.y + (p.getY(a) - q.y) * f, q.z + (p.getZ(a) - q.z) * f); u.setXY(a, j / seg, i / n * c.getLength()); } } tubes.push(g); return c; };
  // light running up the bark
  const vein = (c, r0, r1, off, col) => { const v = []; for (let i = 0; i <= 14; i++) { const t = i / 14, p = c.getPointAt(t), T = c.getTangentAt(t), s = V(0, 0, 1).cross(T).normalize(), b = T.clone().cross(s), a = off + Math.sin(i * 1.9 + off) * .5, r = (r0 + (r1 - r0) * t ** .8) * 1.13; p.addScaledVector(s, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r); v.push([p.x, p.y, p.z]); } k.line(v, col, { w: .03, b: B.CHASE, dp: .07, p: off }); };
  const cx = V(X, 10.4, Z);
  const puff = (p, n, s) => { for (let i = 0; i < n; i++) { const a = R() * TAU, h = R() * 2 - 1, q = Math.sqrt(1 - h * h), r = s * (.45 + .55 * R()), x = p.x + Math.cos(a) * q * r, y = p.y + h * r * .62, z = p.z + Math.sin(a) * q * r, out = Math.min(1, Math.hypot(x - cx.x, (y - cx.y) * 1.5, z - cx.z) / 8.2); const col = mix([.05, .7, 1], [1, .16, .62], Math.min(1, Math.max(0, (out - .42) * 2.6 + (R() - .5) * .5))); leaves.push([x, y, z, R() * TAU, .34 + R() * .4, R() * 2 - 1, 0, R(), col]); } };
  const grow = (p, d, len, r, depth) => {
    const pts = [p.clone()], q = p.clone(), e = d.clone(); for (let i = 0; i < 3; i++) { e.x += (R() - .5) * .5; e.z += (R() - .5) * .5; e.y += (R() - .4) * .22 - (depth > 1 ? .05 : 0); e.normalize(); q.addScaledVector(e, len / 3); pts.push(q.clone()); }
    const r1 = r * .52, c = tube(pts, r, r1, depth > 1 ? 5 : 8); if (depth < 2) vein(c, r, r1, R() * TAU, depth ? C.magenta : C.cyan);
    if (depth >= 1) puff(c.getPointAt(.62), depth > 2 ? 34 : 24, 1.0); if (depth === 3) { puff(q, 74, 1.25); return; }
    const n = depth === 0 ? 3 : 2 + (R() < .55); for (let i = 0; i < n; i++) { const a = R() * TAU, s = .62 + R() * .3, nd = e.clone().add(V(Math.cos(a) * s, (R() - .35) * .55, Math.sin(a) * s)).normalize(); grow(i ? c.getPointAt(.55 + R() * .4) : q, nd, len * (.66 + R() * .16), r1 * .92, depth + 1); }
  };
  const trunk = tube([V(X, -.1, Z), V(X + .25, 1.7, Z + .1), V(X - .15, 3.6, Z), V(X + .1, 5.4, Z + .1)], 1.15, .72, 14); for (let i = 0; i < 6; i++) vein(trunk, 1.15, .72, i * 1.05, i % 2 ? C.magenta : C.cyan);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; grow(V(X + .1, 4.7 + i % 3 * .35, Z + .1), V(Math.cos(a) * .95, .72 + (i % 2) * .35, Math.sin(a) * .95).normalize(), 4.3, .46, 0); } grow(V(X + .1, 5.3, Z + .1), V(.05, 1, 0), 4.4, .5, 0);
  for (const [y, r] of [[2.1, 1.12], [2.3, 1.1]]) k.ring(X + .1, y, Z + .05, r, C.cyan, { n: 26, w: .05, b: B.KICK });
  // roots reach over the water and turn into light
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, L = 3 + R() * 1.6, at = (r, y, w) => V(X + Math.cos(a + w) * r, y, Z + Math.sin(a + w) * r), w = (R() - .5) * .5; tube([at(.5, 1.15, 0), at(1.4, .42, w * .3), at(L * .7, .16, w), at(L, -.04, w * 1.6)], .42, .07, 7);
    const v = []; let b = a + w * 1.4; for (let j = 0; j < 26; j++) { const r = 1.6 + j * .62; b += (R() - .5) * .16 * 4 / (r + 1); const x = X + Math.cos(b) * r, z = Z + Math.sin(b) * r; if (Math.hypot(x - 66, z + 62) > 13.7) break; v.push([x, j < 5 ? .34 - j * .065 : .035, z]); } if (v.length > 2) k.line(v, i % 3 ? C.magenta : C.red, { w: .05, b: B.CHASE, dp: .05, p: i * .13 }); }
  scene.add(k.build()); const wood = mergeGeometries(tubes); for (const m of [1, -1]) { const o = new THREE.Mesh(wood, barkMat(m)); o.frustumCulled = false; scene.add(o); }
  field(scene, new THREE.PlaneGeometry(1, 1), leaves, `float f=sin(uTime*2.2+iS.w*60.)*.35+uBass*.7*sin(uTime*9.+iS.w*40.); vec3 n=normalize(vec3(cos(iP.w),iS.y,sin(iP.w))), s=normalize(cross(n,vec3(.01,1.,.02))), b=cross(s,n); s=normalize(s+n*f*.5); p=iP.xyz+(s*(uv.x-.5)+b*(uv.y-.5))*iS.x*(1.+.12*uKick); p.y+=uBass*.10*sin(iP.x+uTime*3.);`,
    `vec2 q=(v-.5)*2.; float t=q.y*.5+.5, lob=.30+.34*abs(sin(t*9.4))*(1.-.4*t); float w=sin(t*3.1416)*lob*1.9; if(abs(q.x)>w) discard; float rib=smoothstep(.09,.0,abs(q.x))+.5*smoothstep(.10,.0,abs(fract(t*5.-abs(q.x)*1.6)-.5)-.36); float lum=.13+.55*vR*vR+.26*rib+.42*uBass*fract(vR*7.); c=mix(vC,vC*vC+vec3(.12,.05,.22),step(.62,fract(vR*3.7)))*lum*(.7+.6*smoothstep(5.,14.,vY)); c+=vC*step(.965,fract(vR*31.+floor(uTime*2.)*.13))*.7;`);
}

const FRESH = [[.12, .62, .34], [.05, .55, .5], [.35, .22, .7], [.6, .16, .42], [.1, .4, .75]], DRY = [[.75, .34, .08], [.6, .2, .1], [.7, .1, .3]], GLASS = [[.1, .85, 1], [.2, .95, .75], [.45, .4, 1], [1, .25, .35]];
export function buildPlants(scene, ROOMS, LINKS) {
  const R = rng(77), blade = [], glass = [], pick = a => a[R() * a.length | 0];
  const tuft = (x, z, n, s, pal, tall = 1) => { for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * s, hot = R(), h = (.5 + R() * .95) * tall; blade.push([x + Math.cos(a) * r, 0, z + Math.sin(a) * r, a + (R() - .5) * 1.6, h, h * (.35 + R() * .85), .035 + R() * .05, hot, (hot * 13.7) % 1 > .93 ? pick(HOT) : pick(pal)]); } };
  const plume = (x, z, h) => glass.push([x, 0, z, R() * TAU, h, (R() - .5) * h * .5, h * (.26 + R() * .14), R(), pick(GLASS)]);
  // Virell: a whole meadow around the water, with clear paths to both doors
  for (let i = 0; i < 510; i++) { const x = 44.7 + R() * 42.6, z = -83.3 + R() * 42.6, d = Math.hypot(x - 66, z + 62); if (d < 15 || (x < 53 && Math.abs(z + 62) < 2.6) || (Math.abs(x - 60) < 2.6 && z > -49)) continue; tuft(x, z, 11, .85, FRESH, d > 19 ? 1.25 : .9); if (R() < .36) plume(x, z, .8 + R() * 1.7); }
  for (let i = 0; i < 38; i++) { const a = i / 38 * TAU; if (Math.abs(Math.sin(a)) < .22 && Math.cos(a) < 0) continue; plume(66 + Math.cos(a) * (14.6 + R()), -62 + Math.sin(a) * (14.6 + R()), 1 + R() * 1.3); }
  // everywhere else it pushes up along the walls
  const clear = (x, z) => !LINKS.some(l => l.axis === 'x' ? Math.abs(z - l.at) < 3.6 && x > l.from - 3 && x < l.to + 3 : Math.abs(x - l.at) < 3.6 && z > l.from - 3 && z < l.to + 3);
  for (const [id, n, pal, g] of [['hub', 14, FRESH, .7], ['motel', 7, FRESH, .5], ['archive', 20, FRESH, .55], ['dune', 28, DRY, .12], ['temple', 12, FRESH, .8], ['drop', 11, DRY, .3]]) { const r = ROOMS.find(q => q.id === id); for (let i = 0; i < n; i++) { const side = R() * 4 | 0, e = .5 + R() * .9, x = side < 2 ? (side ? r.x1 - e : r.x0 + e) : r.x0 + 1 + R() * (r.x1 - r.x0 - 2), z = side < 2 ? r.z0 + 1 + R() * (r.z1 - r.z0 - 2) : side === 2 ? r.z0 + e : r.z1 - e; if (!clear(x, z) || (id === 'temple' && x > -79 && x < -53)) continue; tuft(x, z, 46, 1.25, pal, 1.1); for (let j = 0; j < 4; j++) if (R() < g) plume(x + (R() - .5) * 1.6, z + (R() - .5) * 1.6, .8 + R() * 1.5); } }
  blades(scene, blade); feathers(scene, glass); tree(scene, 66, -70.5);
  return { foot: uFoot.value, blades: blade.length, glass: glass.length };
}
