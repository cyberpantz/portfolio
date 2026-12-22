// Neon line renderer. Every glowing tube in the game is one instance of a camera-facing quad.
// Each instance is drawn twice: once normally and once flipped under the floor, which is the "mirror" look.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Uniforms shared by every shader, driven by the music each frame.
export const U = {
  uTime: { value: 0 }, uBeat: { value: 0 }, uKick: { value: 0 }, uSnare: { value: 0 },
  uBass: { value: 0 }, uMid: { value: 0 }, uHigh: { value: 0 }, uEnergy: { value: 0.2 },
  uCalm: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
  uPulses: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 999, 0)) },
  uSpec: { value: new Float32Array(16) }, uLit: { value: new Float32Array(8) },
};

// How a line reacts to the music.
export const B = { STEADY: 0, KICK: 1, BASS: 2, MID: 3, SNARE: 4, CHASE: 5, FLICKER: 6, WIGGLE: 7, EQ: 8, RAIN: 9 };

export const C = {
  cyan: [0.0, 0.85, 1.0], magenta: [1.0, 0.0, 0.62], orange: [1.0, 0.36, 0.0], yellow: [1.0, 0.82, 0.05],
  green: [0.12, 1.0, 0.2], violet: [0.48, 0.16, 1.0], red: [1.0, 0.06, 0.14], blue: [0.05, 0.25, 1.0], white: [0.9, 0.95, 1.0],
};

const pulseGLSL = `
uniform vec4 uPulses[4];
float pulses(vec2 p){ float s=0.; for(int i=0;i<4;i++){ float d=(distance(p,uPulses[i].xy)-uPulses[i].z)/2.6; s+=uPulses[i].w*exp(-d*d);} return s; }`;

export const lineMaterial = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `
attribute vec3 iA, iB, iC; attribute vec4 iM;
uniform float uTime,uBeat,uKick,uSnare,uBass,uMid,uEnergy,uSpec[16]; uniform vec2 uRes;
varying vec3 vC, vW; varying float vI, vS; varying vec2 vL;
void main(){
  vec3 a=(modelMatrix*vec4(iA,1.)).xyz, b=(modelMatrix*vec4(iB,1.)).xyz;
  int band=int(iM.y+.5); float ph=iM.z, I=1.;
  if(band==0) I=.62;
  else if(band==1) I=.62+uKick*1.3;
  else if(band==2) I=.55+uBass*1.7;
  else if(band==3) I=.6+uMid*1.6;
  else if(band==4) I=.55+uSnare*1.9;
  else if(band==5) I=.28+2.2*smoothstep(.62,1.,fract(uBeat*.5-ph));
  else if(band==6){ float n=fract(sin(floor(uTime*9.+ph*31.)*12.9898+ph*78.2)*43758.5); I=n>.9?.3:1.05+uKick*.4; }
  else if(band==7){ float k=uBass*.22; a+=k*vec3(sin(a.y*2.+uTime*9.),0.,cos(a.y*2.3+uTime*8.)); b+=k*vec3(sin(b.y*2.+uTime*9.),0.,cos(b.y*2.3+uTime*8.)); I=.75+uBass; }
  else if(band==8){ float s=.08+uSpec[int(ph+.5)]; a.y*=s; b.y*=s; I=.5+s*1.4; }
  else if(band==9){ float q=16.-mod(uTime*17.+ph*16.,16.); a.y+=q; b.y+=q; I=.5; }
  a.y*=iM.w; b.y*=iM.w;
  vec4 va=viewMatrix*vec4(a,1.), vb=viewMatrix*vec4(b,1.);
  float n=-.09;
  if(va.z>n&&vb.z>n){ gl_Position=vec4(3.,3.,3.,1.); return; }
  if(va.z>n) va.xyz=mix(vb.xyz,va.xyz,(n-vb.z)/(va.z-vb.z));
  if(vb.z>n) vb.xyz=mix(va.xyz,vb.xyz,(n-va.z)/(vb.z-va.z));
  va.xyz*=.997; vb.xyz*=.997;
  vec4 ca=projectionMatrix*va, cb=projectionMatrix*vb;
  vec2 sa=ca.xy/ca.w*uRes, sb=cb.xy/cb.w*uRes, d=sb-sa; float len=length(d);
  d=len>1e-3?d/len:vec2(1.,0.);
  vec4 c=mix(ca,cb,position.y);
  float want=iM.x*6.*projectionMatrix[1][1]*uRes.y/c.w, w=clamp(want,3.2,uRes.y*.22);
  float e=position.y*2.-1.;
  c.xy+=(vec2(-d.y,d.x)*position.x+d*e)*w/uRes*c.w;
  gl_Position=c;
  vS=position.x; vL=vec2(position.y*(len+2.*w)-w,len)/w;
  vW=mix(a,b,position.y); vC=iC;
  float dist=length(mix(va.xyz,vb.xyz,position.y));
  vI=I*exp(-dist*.011)*mix(.35,1.,clamp(want/3.2,0.,1.));
  if(iM.w<0.) vI*=.34*exp(min(vW.y,0.)*.13);
}`,
  fragmentShader: `
varying vec3 vC, vW; varying float vI, vS; varying vec2 vL; ${pulseGLSL}
void main(){
  float e=max(max(-vL.x,vL.x-vL.y),0.); float r=length(vec2(vS,e)); if(r>1.) discard;
  float core=smoothstep(.26,.10,r), halo=pow(1.-r,2.6);
  float I=vI*(1.+pulses(vW.xz)*1.3);
  gl_FragColor=vec4(vC*(core*1.05+halo*.11)*I+vec3(core*core*.16*I),1.);
}`,
});
export const PULSE_GLSL = pulseGLSL;

export const NOISE = `float h1(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*8.7)*.08; }`;
// Worn industrial plating: seams, rivets, scratches, rust, drips and the odd hazard stripe. Lit by the street, not by itself.
export const METAL = `${NOISE}
vec3 metal(vec2 uv, float y){
  float row=floor(uv.y/1.15); vec2 q=vec2(uv.x/1.9+h1(vec2(row,2.))*.7,uv.y/1.15), id=floor(q), f=fract(q); vec2 e=min(f,1.-f)*vec2(1.9,1.15);
  float d=min(e.x,e.y), seam=smoothstep(.0,.035,d), bevel=smoothstep(.09,.035,d)*seam;
  float n=fbm(uv*1.7), fine=vn(uv*vec2(38.,5.)), h=h1(id);
  vec3 a=mix(vec3(.20,.22,.26),vec3(.36,.37,.41),h)*(.55+.6*n)*(.86+.28*fine);
  float rust=smoothstep(.52,.72,fbm(uv*.9+id*3.1)+(.09-d)*.8); a=mix(a,vec3(.42,.17,.06)*(.5+n),rust*.75);
  a*=1.-.5*smoothstep(.45,.8,vn(vec2(uv.x*5.,uv.y*.35)))*smoothstep(3.5,0.,y); // drips
  vec2 rv=abs(e-vec2(.12)); a+=.22*smoothstep(.035,.015,length(rv));
  if(h>.93){ float st=step(.5,fract((uv.x+uv.y)*2.2)); a=mix(a,mix(vec3(.03),vec3(.62,.42,.04),st)*(.4+n),step(.18,d)*.85); }
  return a*seam+bevel*.10; }
vec3 street(vec3 w, vec3 n){ // faked bounce light: teal one way, magenta the other, warm from the floor
  vec3 k=mix(vec3(0.,.55,.75),vec3(.85,.08,.5),smoothstep(-.8,.8,sin(w.x*.09+w.z*.07)));
  return k*(.30+.45*max(0.,n.x*.6+n.z*.7+.2))+vec3(.75,.32,.12)*(.18+.3*max(0.,-n.x*.7+n.z*.2))+vec3(.09,.1,.14); }`;
const solid = body => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  vertexShader: 'varying vec3 vW,vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec3 vW,vL; uniform float uKick,uBass,uEnergy; ${METAL}
  void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(n,cameraPosition-vW)<0.) n=-n; vec3 an=abs(n); float y=abs(vW.y), m=vW.y<0.?.22*exp(vW.y*.12):1.; ${body}
    float dist=length(vW-cameraPosition); gl_FragColor=vec4(c*m*exp(-dist*.014),1.); }` });
const solidMat = solid(`vec3 p=vL; p.y=abs(p.y); vec2 uv=an.y>.7?p.xz:an.x>an.z?p.zy:p.xy; vec3 c=metal(uv,y)*street(vW,n)*(1.0+1.2*exp(-y*.3)+.25*uBass);`);
const sandMat = solid(`vec3 c=vec3(.42,.17,.09)*(.35+.9*fbm(vW.xz*.7))*(.6+.4*sin(vW.y*9.+fbm(vW.xz*.4)*7.))*(.35+1.1*max(0.,dot(n,normalize(vec3(.2,.5,-.8)))))*(.7+.5*uBass);`);
const flatMat = new THREE.MeshBasicMaterial({ color: 0x030308, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
export const MATS = { metal: solidMat, sand: sandMat, flat: flatMat };

// Stroke font on a 4x6 grid, like bent glass tubing.
const O = '10 01 05 16 36 45 41 30 10', P = '00 06 36 45 44 33 03';
const FONT = {
  A: '00 04 26 44 40|02 42', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00',
  E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '46 41 30 10 01',
  K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O, P, Q: O + '|22 40', R: P + '|23 40',
  S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40',
  Y: '06 23 46|23 20', Z: '06 46 00 40', 0: O, 1: '15 26 20', 2: '05 16 36 45 44 00 40', 4: '30 36 02 42', 5: '46 06 03 33 42 41 30 00', 7: '06 46 10',
};

// Kit: collects lines, solid black occluders and colliders in local space, then bakes them.
export class Kit {
  constructor(colliders, mat = 'metal') { this.mat = mat; this.d = []; this.geos = []; this.m = new THREE.Matrix4(); this.st = []; this.colliders = colliders; }
  at(x, y, z, ry, fn, s = 1, rx = 0) {
    this.st.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(s, s, s)));
    fn(this); this.m = this.st.pop(); return this;
  }
  // o: { w: half width, b: reaction band, p: phase, dp: phase step per segment, close }
  line(pts, c, o = {}) {
    const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0).applyMatrix4(this.m));
    if (o.close) v.push(v[0]);
    const k = o.k ?? 1; let ph = o.p || 0;
    for (let i = 1; i < v.length; i++, ph += o.dp || 0) this.d.push([v[i - 1], v[i], c, o.w || 0.035, o.b || 0, ph, k]);
    return this;
  }
  arc(cx, cy, r, c, o = {}) {
    const n = o.n || 28, a0 = o.a0 || 0, a1 = o.a1 ?? Math.PI * 2, p = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * (o.sy ?? 1), o.z || 0]); }
    return this.line(p, c, o);
  }
  ring(x, y, z, r, c, o = {}) { return this.at(x, y, z, 0, k => k.arc(0, 0, r, c, o), 1, -Math.PI / 2); }
  box(w, h, d, c, o = {}) { // base sits at y=0
    const x = w / 2, z = d / 2;
    for (const y of [0, h]) this.line([[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], c, { ...o, close: true });
    for (const [a, b] of [[-x, -z], [x, -z], [x, z], [-x, z]]) this.line([[a, 0, b], [a, h, b]], c, o);
    if (o.solid !== false) { const g = new THREE.BoxGeometry(w * .995, h * .995, d * .995); g.translate(0, h / 2, 0); this.solid(g); }
    return this;
  }
  solid(g) {
    g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (n !== 'position') g.deleteAttribute(n);
    this.geos.push(g.applyMatrix4(this.m)); return this;
  }
  collide(hw, hd) {
    const p = new THREE.Vector3().applyMatrix4(this.m), e = new THREE.Vector3(hw, 0, hd).transformDirection(this.m);
    const l = Math.hypot(hw, hd), ex = Math.abs(e.x) * l, ez = Math.abs(e.z) * l;
    this.colliders.push({ x0: p.x - ex, x1: p.x + ex, z0: p.z - ez, z1: p.z + ez }); return this;
  }
  text(s, size, c, o = {}) { // centred on x, baseline y=0
    const u = size / 6, adv = [...s].map(ch => ch === ' ' ? 3.4 : ch === 'I' || ch === '1' ? 3 : 5.4), W = adv.reduce((a, b) => a + b, 0) - 1.4;
    let x = -W / 2;
    [...s].forEach((ch, i) => {
      const narrow = ch === 'I' || ch === '1' ? -1.2 : 0;
      (FONT[ch] || '').split('|').forEach(pl => pl && this.line(pl.split(' ').map(q => [(x + narrow + +q[0]) * u, +q[1] * u, 0]), c, { ...o, p: (o.p || 0) + (o.dpc || 0) * i }));
      x += adv[i];
    });
    return this;
  }
  build(mirror = true) {
    const group = new THREE.Group();
    if (this.d.length) {
      const reps = mirror ? 2 : 1, n = this.d.length * reps, A = new Float32Array(n * 3), Bb = new Float32Array(n * 3), Cc = new Float32Array(n * 3), M = new Float32Array(n * 4);
      let i = 0;
      for (let r = 0; r < reps; r++) for (const [a, b, c, w, band, ph, k] of this.d) {
        A.set([a.x, a.y, a.z], i * 3); Bb.set([b.x, b.y, b.z], i * 3); Cc.set([c[0] * k, c[1] * k, c[2] * k], i * 3); M.set([w, band, ph, r ? -1 : 1], i * 4); i++;
      }
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(Bb, 3));
      g.setAttribute('iC', new THREE.InstancedBufferAttribute(Cc, 3)); g.setAttribute('iM', new THREE.InstancedBufferAttribute(M, 4));
      g.instanceCount = n;
      const mesh = new THREE.Mesh(g, lineMaterial); mesh.frustumCulled = false; mesh.renderOrder = 5; group.add(mesh);
    }
    if (this.geos.length) {
      const g = mergeGeometries(this.geos), all = mirror ? mergeGeometries([g, g.clone().scale(1, -1, 1)]) : g;
      const m = new THREE.Mesh(all, MATS[this.mat]); m.frustumCulled = false; group.add(m);
    }
    return group;
  }
}
lineMaterial.side = THREE.DoubleSide;
