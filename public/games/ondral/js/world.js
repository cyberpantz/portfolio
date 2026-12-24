// The level: rooms, corridors, doors, props. All units are metres; -z is north.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, U, B, C, PULSE_GLSL, NOISE, METAL, MATS } from './lines.js';

const H = 7; // wall height
import { buildBar } from './bar.js';
import { buildDispensary } from './dispensary.js';
import { buildPlants } from './plants.js';
import { HELLO, buildHello } from './hello.js';
export const ROOMS = [
  { id: 'hub', name: 'Aulix', x0: -16, x1: 16, z0: -16, z1: 16, c: C.cyan },
  { id: 'motel', name: 'Solvane', x0: 26, x1: 78, z0: -12, z1: 12, c: C.magenta },
  { id: 'archive', name: 'Idexa', x0: -86, x1: -26, z0: -16, z1: 16, c: C.yellow },
  { id: 'dune', name: 'Ochral', x0: -34, x1: 34, z0: -98, z1: -26, c: C.orange },
  { id: 'oasis', name: 'Virell', x0: 44, x1: 88, z0: -84, z1: -40, c: C.green },
  { id: 'temple', name: 'Subrane', x0: -92, x1: -44, z0: -84, z1: -40, c: C.violet },
  { id: 'drop', name: 'Zerune', x0: -30, x1: 30, z0: -168, z1: -108, c: C.red },
];
export const ROOM = Object.fromEntries(ROOMS.map((r, i) => [r.id, Object.assign(r, { i, cx: (r.x0 + r.x1) / 2, cz: (r.z0 + r.z1) / 2 })]));

// Corridors: axis of travel, fixed coordinate, range, door position, and the stems the door asks for.
export const LINKS = [
  { id: 'motel', axis: 'x', at: 0, from: 16, to: 26, door: 17, req: [], a: 'hub', b: 'motel' },
  { id: 'archive', axis: 'x', at: 0, from: -26, to: -16, door: -17, req: ['sub'], a: 'hub', b: 'archive' },
  { id: 'dune', axis: 'z', at: 0, from: -26, to: -16, door: -17, req: ['perc'], a: 'hub', b: 'dune' },
  { id: 'oasis', axis: 'x', at: -62, from: 34, to: 44, door: 35, req: ['guitar'], a: 'dune', b: 'oasis' },
  { id: 'temple', axis: 'x', at: -62, from: -44, to: -34, door: -35, req: ['guitar'], a: 'dune', b: 'temple' },
  { id: 'drop', axis: 'z', at: 0, from: -108, to: -98, door: -99, req: ['voice', 'growl'], a: 'dune', b: 'drop' },
  { id: 'oasisMotel', axis: 'z', at: 60, from: -40, to: -12, door: -39, req: ['voice'], a: 'oasis', b: 'motel' },
  { id: 'templeArchive', axis: 'z', at: -82, from: -40, to: -16, door: -39, req: ['growl'], a: 'temple', b: 'archive' },
];

export const STEMS = {
  sub: { name: 'Undertone', room: 'motel', pos: [72, 0], c: C.magenta, blurb: 'The bass wakes up' },
  perc: { name: 'Cadence', room: 'archive', pos: [-80, 5], c: C.yellow, blurb: 'The rhythm returns' },
  guitar: { name: 'Filament', room: 'dune', pos: [0, -62], c: C.orange, blurb: 'The strings wake' },
  voice: { name: 'Breath', room: 'oasis', pos: [66, -62], c: C.green, blurb: 'The air begins to sing' },
  growl: { name: 'Overtone', room: 'temple', pos: [-86, -62], c: C.violet, blurb: 'The bass finds its voice' },
};
export const STEM_IDS = Object.keys(STEMS);

export const LASERS = [[-42, 8, 0], [-54, -8, 4], [-66, 8, 0]].map(([x, z, off]) => ({ x, z, off }));
export const TACO = { x: 60, z: 8.2 }, TRUCK = { x: 43, z: -3.6 }, CAMEL = { x: -30.5, z: -62, need: 3 };
export const TILES = [-62, -60, -63, -64.5, -62, -60.5].map((z, i) => ({ x: -56 - i * 4, z, g: i % 2 }));
export const VOID = { x0: -78, x1: -54, z0: -84, z1: -40 };
export const STONES = [[-7, -55, C.cyan], [7, -55, C.magenta], [-7, -69, C.yellow], [7, -69, C.green]].map(([x, z, c]) => ({ x, z, c }));
export const LAMPS = [[50, -46], [82, -48], [83, -76], [52, -78], [66, -80]];
export const FINDERS = 6; // beams of light for the last missing notes
export const NOTES = [ // collectable notes, six per room
  [-10, -10], [10, -10], [-10, 10], [10, 10], [0, 11], [0, -12],
  [32, 6], [39, -6], [46, 6], [53, -6], [57, 4.5], [66, -5],
  [-34, -10], [-34, 11], [-48, 0], [-60, -10], [-60, 10], [-74, -10],
  [0, -36], [-15, -45], [15, -45], [-16, -78], [16, -78], [0, -88],
  [56, -50], [76, -50], [56, -73], [76, -73], [84, -62], [49, -66],
  [-49, -45], [-49, -79], [-64, -63], [-83, -46], [-83, -78], [-89, -70],
  [-20, -120], [20, -120], [-22, -155], [22, -155], [0, -162], [-12, -138],
];

// A taco in side view: shell, ruffled lettuce, filling.
export const taco = (k, s) => { const a = []; for (let i = 0; i <= 12; i++) a.push([-Math.cos(i / 12 * Math.PI) * s, Math.sin(i / 12 * Math.PI) * s * .95]); k.line(a, C.yellow, { close: true, w: s * .09 }); const l = []; for (let i = 0; i <= 14; i++) { const q = i / 14 * Math.PI, r = s * (i % 2 ? 1.22 : 1.05); l.push([-Math.cos(q) * r, Math.sin(q) * r * .95 + s * .06]); } k.line(l, C.green, { w: s * .08, b: B.BASS }); for (const [x, y] of [[-.4, .35], [.1, .6], [.45, .25], [-.05, .2]]) k.arc(x * s, y * s, s * .07, C.red, { n: 6, w: s * .05 }); };

const VOR = `vec2 vor(vec2 p){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); vec2 o=fract(sin(vec2(dot(n+g,vec2(127.1,311.7)),dot(n+g,vec2(269.5,183.3))))*43758.5); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return vec2(a,b-a); }`;
const AA = `float ln(float d,float w){ float f=fwidth(d); return 1.-smoothstep(w,w+f*1.4,abs(d)); }`;
// Leaves that creep over the concrete: three loose layers, each leaf with a midrib, veins and its own tilt. Returns colour and coverage.
const CREEP = `vec4 creep(vec2 uv,float amt,float y){ vec4 o=vec4(0.); float hang=smoothstep(3.2,7.,y)*.55+smoothstep(2.6,0.,y)*.5; float m0=fbm(uv*vec2(.33,.22)+17.)+hang*.55; for(int k=0;k<3;k++){ float fk=float(k), s=1.7+fk*.55; vec2 q=uv*s+vec2(fk*3.7,fk*1.9); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q), f=fract(q)-.5; float h=h1(id+fk*9.), h2=h1(id*1.7+4.); float m=smoothstep(1.12-amt,1.17-amt,m0+.12*h); if(m<.01) continue;
    f+=vec2(h-.5,h2-.5)*.16; float a=(h2-.5)*2.4+sin(uTime*1.1+h*20.)*(.05+.12*uBass); f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; float t=f.y/.92+.5, w=.40*pow(max(sin(clamp(t,0.,1.)*3.1416),0.),.75)*(1.15-.6*t), ax=abs(f.x); w*=.9+.1*abs(sin(t*26.)); float on=smoothstep(w,w-.03,ax)*step(0.,t)*step(t,1.)*step(.05,m); if(on<.01) continue;
    float rib=smoothstep(.022,.0,ax), v=smoothstep(.10,.0,abs(fract(t*6.-ax*5.)-.5)-.40); vec3 g=mix(vec3(.02,.20,.11),vec3(.10,.42,.16),h); if(h2>.80) g=vec3(.40,.05,.26); if(h2<.08) g=vec3(.03,.24,.42); g*=.55+.9*smoothstep(-.3,.45,f.x+f.y*.6)+.25*vn(uv*24.); g+=(rib*.8+v*.35)*mix(vec3(.1,.9,.55),vec3(1.,.25,.7),step(.8,h2))*(.16+.40*uBass); float sh=smoothstep(w-.0,w-.12,ax); o=mix(o,vec4(g*(.55+.45*sh),1.),on); } return o; }`;
const wallMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aC; varying vec3 vW,vN; varying vec4 vC; void main(){ vW=position; vN=normal; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vW,vN; varying vec4 vC; uniform float uTime,uBeat,uBass,uSnare,uEnergy,uCalm,uLit[8],uSpec[16]; ${PULSE_GLSL} ${AA} ${VOR} ${METAL} ${CREEP}
  void main(){
    float m=vW.y<0.?.3*exp(vW.y*.16):1., y=abs(vW.y), u=abs(vN.x)>.5?vW.z:vW.x; if(abs(vN.y)>.5){ gl_FragColor=vec4(vC.rgb*.03,1.); return; }
    vec3 nn=vN; if(dot(nn,cameraPosition-vW)<0.) nn=-nn; vec3 al=metal(vec2(u,y),y), li=street(vW,nn)*(.85+1.2*exp(-y*.35))+vC.rgb*(.35+.4*uBass)*exp(-y*.55);
    float lit=uLit[int(vC.a+.5)], p=pulses(vW.xz), dist=length(vW-cameraPosition), fade=exp(-dist*.022);
    // Each region has its own surface language. g = inlaid light, pt/pm = paint colour and coverage.
    float pan=floor(u/4.+.5), g=0., pm=0.; vec3 pt=vec3(0.), ink=vC.rgb; vec2 q=vec2(mod(u+2.,4.)-2.,y-3.5); float band=step(1.35,y)*step(y,5.65), rm=vC.a;
    float st=rm; if(rm<.5) st=mod(pan,5.)<.5?1.:mod(pan,5.)<1.5?3.:mod(pan,5.)<2.5?4.:mod(pan,5.)<3.5?5.:2.;
    float br=.55+.75*vn(vec2(u*3.+y*9.,y*2.-u*.6)*2.2); // brush strokes
    if((rm>.5&&rm<1.5)||rm>5.5||(rm<.5&&st<1.5)){ // force lines: red wedges driving across tilted blue tenements
      float k=(y-3.4), dir=u*.42+abs(k)*.95-uTime*.10-uBass*.10, f=fract(dir), id=floor(dir); vec2 w=mat2(.9,-.43,.43,.9)*vec2(u,y)*1.5; vec2 wf=abs(fract(w)-.5);
      pt=mix(vec3(.16,.05,.10),vec3(.03,.10,.42),step(.5,fract(floor(w.y)*.5+floor(w.x*.25)*.5))); pt=mix(pt,vec3(.02,.02,.05),step(max(wf.x*1.3,wf.y),.27)*.8);
      float wd=step(f,.30); pt=mix(pt,mix(vec3(.80,.09,.03),vec3(.88,.30,.05),step(.5,fract(id*.5))),wd); float yel=step(.30,f)*step(f,.42)*step(.4,fract(id*.334)); pt=mix(pt,vec3(.75,.62,.08)*(.6+.4*step(.4,fract(y*5.+u))),yel);
      pm=1.; band=1.; g=ln(f-.30,.012)*.9; ink=vec3(1.,.25,.05); }
    else if(st>2.5&&st<3.5){ // stepped frets on teal plaster
      vec2 c=vec2(u,y-1.35)*1.86; float row=floor(c.y/4.); c.x+=row*4.; vec2 cell=mod(c,vec2(8.,4.)); if(mod(floor(c.x/8.)+row,2.)>.5) cell.x=8.-cell.x; vec2 t=floor(cell); float on=0.;
      if(t.x<4.) on=step(t.y,3.-t.x); else { float d=max(abs(cell.x-6.),abs(cell.y-2.)); on=step(1.45,d)-step(1.45,d)*step(5.5,cell.x)*step(cell.x,6.2)*step(cell.y,1.); on=max(on,step(d,.55)); }
      pt=mix(vec3(.02,.30,.30),vec3(.62,.20,.09),on); pm=band; vec2 cf=abs(fract(cell)-.5); g=on*smoothstep(.40,.49,max(cf.x,cf.y))*.55; ink=vec3(1.,.18,.42); }
    else if(st>3.5&&st<4.5){ // overlapping wave scales
      vec2 c=vec2(u*.9,y*1.8); float best=9.; for(int i=2;i>=-1;i--){ float r=floor(c.y)+float(i)*1.; vec2 o=vec2(floor(c.x+.5*mod(r,2.))+.5-.5*mod(r,2.),r); vec2 d=(c-o)*vec2(1.,.5)*2.; float l=length(d); if(l<1.02&&c.y>=o.y) best=l; }
      float rings=ln(abs(fract(best*4.-uTime*.15)-.5)-.36,.05); pt=mix(vec3(.01,.16,.24),vec3(.03,.42,.40),step(.5,fract(best*2.))); pm=band*.9; g=rings*.75*step(best,1.1); ink=mix(vec3(0.,.8,.9),vC.rgb,.35); }
    else if(st>4.5&&st<5.5){ // eight-point star lattice
      vec2 c=abs(fract(vec2(u,y-.5)*.5)-.5); float star=min(max(c.x,c.y),(c.x+c.y)*.7071), sq=max(c.x,c.y); g=ln(star-.24,.010)*1.2+ln(star-.15,.007)+ln(abs(c.x-c.y),.006)*step(.24,star)*step(sq,.5)*.8+ln((c.x+c.y)*.7071-.45,.006)*.8;
      pt=mix(vec3(.06,.05,.22),vec3(.20,.06,.34),step(star,.24)); pt=mix(pt,vec3(.55,.34,.08),step(star,.15)); pm=band*.9; ink=mix(vC.rgb,vec3(1.,.6,.15),step(star,.17)); }
    else { // woven block pattern
      vec2 b=vec2(floor((q.x+2.)*1.5),floor((y-1.5)*1.5)); float hv=mod(b.x+b.y,2.); vec2 f=fract(vec2((q.x+2.)*1.5,(y-1.5)*1.5)); float t=hv>.5?f.x:f.y; g=(ln(abs(fract(t*3.)-.5)-.28,.05)*.55+ln(max(abs(f.x-.5),abs(f.y-.5))-.47,.02)); g*=.4+.6*step(.4,h1(b+pan)+uBass*.5); pt=mix(vec3(.30,.20,.05),vec3(.10,.11,.13),hv); pm=band*.7; }
    g*=band;
    float z=abs(mod(u,1.)-.5); g+=(ln(y-1.25,.016)+ln(y-5.75,.016))*step(pm,1.)*step(rm,5.5);
    // equaliser bars that climb the wall during drops
    float col=floor(u*2.), s=uSpec[int(mod(abs(col),16.))]; float eq=step(y,s*5.*uEnergy)*step(.14,fract(u*2.))*step(.3,fract(y*5.));
    float drop=smoothstep(.7,1.,uEnergy);
    float wear=smoothstep(.25,.6,fbm(vec2(u,y)*1.3+9.)); g*=.25+.75*wear;
    float I=g*fade*(.035+.22*lit+drop*(.10+.42*uBass)+p*1.1)+eq*fade*(.02+drop*.09);
    I+=p*.03; vec3 paint=al*li*(1.+0.)+g*li*.16;
    al=mix(al,pt*br*(.55+.9*al.g/.3),pm*.88*smoothstep(.12,.42,fbm(vec2(u,y)*1.1+4.)+.12)); paint=al*li*1.15; { float am=rm<.5?.18:rm<1.5?.10:rm<2.5?.20:rm<3.5?.06:rm<4.5?.30:rm<5.5?.12:.0; vec4 lf=dist<60.?creep(vec2(u,y),am,y):vec4(0.); paint=mix(paint,lf.rgb*(li*.75+vec3(.30)),lf.a); I*=1.-lf.a*.9; g*=1.-lf.a; } vec3 col3=mix(vC.rgb,ink,step(.001,g));
    gl_FragColor=vec4((paint*exp(-dist*.018)+col3*(I+g*.05*fade))*m,1.);
  }`,
});
const floorMat = kind => new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, defines: { KIND: kind },
  vertexShader: `attribute vec4 aC; varying vec3 vW; varying vec4 vC; void main(){ vW=position; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vW; varying vec4 vC; ${NOISE} uniform float uTime,uBeat,uKick,uBass,uEnergy,uLit[8],uSpec[16]; ${PULSE_GLSL} ${AA} ${VOR}
  void main(){
    vec2 p=vW.xz; float dist=length(vW-cameraPosition), fade=exp(-dist*.035), pl=pulses(p), I=0.; vec3 c=vC.rgb;
    #if KIND==1
      if(p.x>-78.&&p.x<-54.&&p.y<-40.) discard;
    #endif
    vec2 g=abs(fract(p*.5+.5)-.5)*2.; float grid=ln(g.x,.012)+ln(g.y,.012);
    float scuff=.25+.75*smoothstep(.3,.65,fbm(p*.9)); I=grid*scuff*(.075+.10*uLit[int(vC.a+.5)]+uKick*.12*uEnergy);
    #if KIND==2
      float r=distance(p,vec2(66.,-62.)); if(r<14.){ float w=sin(r*2.6-uTime*2.2+sin(atan(p.y+62.,p.x-66.)*5.+uTime)*.6); I=ln(w-.6,.05)*(.25+uBass*.9)+.03; c=mix(c,vec3(0.,.8,1.),.75); }
    #endif
    #if KIND==4
      { vec2 w=p*vec2(.9,2.2); float pd=vn(w*.35)*.6+vn(w*1.1)*.4; float wet=smoothstep(.42,.62,pd), sh=.5+.5*sin(p.x*.55+vn(p*.8)*3.); vec3 sg=mix(vec3(0.,.8,1.),vec3(1.,.05,.6),smoothstep(.2,.8,vn(vec2(p.x*.22,3.)))); float under=exp(-pow(length((p-vec2(57.,0.))/vec2(1.,1.))/11.,2.)); I=grid*.05; I+=wet*sh*(.10+uBass*.10)+under*(.05+.16*uBass)*(.5+wet); c=mix(sg,vec3(0.,.9,1.),under); float slab=ln(abs(fract(p.x*.25)-.5)-.49,.006)*step(.3,vn(p*.7)); I+=slab*.25; }
    #endif
    #if KIND==3
      float h=sin(p.x*.22+sin(p.y*.13)*2.)+p.y*.55; I=ln(fract(h)-.5,.02)*.16+grid*.02; if(abs(p.x)>3.5){ vec2 v1=vor(p*.33+.25*sin(p.yx*.5)); float cr=1.-smoothstep(.015,.05+fwidth(v1.y),v1.y); I+=cr*(.22+uBass*.55); c=mix(c,mix(vec3(1.,.12,.08),vec3(.05,.35,1.),smoothstep(-.4,.4,sin(p.x*.15+p.y*.11))),cr); }
    #endif
    I+=.03*scuff*step(.06,min(g.x,g.y))*(.4+h1(floor(p*.5+.5)));
    vec2 cell=floor(p*.5+.5); float s=uSpec[int(mod(abs(cell.x)+abs(cell.y),16.))], drop=smoothstep(.7,1.,uEnergy);
    I+=drop*s*s*.16*step(max(g.x,g.y),1.)*step(.1,min(g.x,g.y));
    gl_FragColor=vec4(c*(I*fade+pl*(.05+grid*.8)*fade),1.);
  }`,
});
export const skyMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
  fragmentShader: `varying vec3 vD; uniform float uTime,uBeat,uBass,uMid,uSnare,uEnergy,uSpec[16];
  ${NOISE}
  float h2(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
  void main(){
    vec3 d=normalize(vD); float m=d.y<0.?.22:1.; d.y=abs(d.y); float az=atan(d.x,-d.z), el=asin(clamp(d.y,0.,1.)); vec3 c=vec3(.006,.004,.02)+vec3(.05,.0,.09)*exp(-el*4.);
    { float nn=.5+.5*cos(az); c+=mix(vec3(.30,.02,.16),vec3(.42,.13,.02),exp(-el*5.))*exp(-el*3.2)*nn*nn*(.38+.25*uBass); vec2 np=vec2(az*1.6,el*3.); float nb=fbm(np+fbm(np*1.7+uTime*.01)*1.3); c+=mix(vec3(0.,.28,.32),vec3(.36,.03,.34),smoothstep(-.7,.7,sin(az*1.5+1.)))*smoothstep(.46,.85,nb)*(.45+.4*uMid)*smoothstep(.1,.5,el); }
    vec2 sg=vec2(az*46.,el*46.), id=floor(sg), f=fract(sg)-.5; float r=h2(id); if(r>.955) c+=vec3(.7,.8,1.)*smoothstep(.13,.0,length(f+(r-.977)*14.*vec2(.5,-.3)))*(.4+.6*sin(uTime*(1.+r*3.)+r*90.)*.5+.3);
    // the big retro sun, due north
    vec2 q=vec2(az,el-.30); float R=.27+uBass*.012, l=length(q);
    float cut=q.y<.07?step(.32+(.07-q.y)*1.1,fract((q.y-uTime*.012)*26.)):1.; float sun=smoothstep(R,R-.004,l)*cut;
    c=mix(c,mix(vec3(1.,.0,.5),vec3(1.,.7,.05),smoothstep(-.2,.25,q.y))*(.62+uBass*.35),sun); c+=vec3(1.,.1,.4)*exp(-max(l-R,0.)*9.)*.16*(1.+uBass)*step(R,l);
    { vec2 e=vec2(mod(az+.55+3.14159,6.28318)-3.14159-2.6,el-.62); float r=length(e), R2=.15; vec2 t=vec2(e.x*.92+e.y*.38,(e.y*.92-e.x*.38)*3.6); float rr=length(t); if(r<R2) c=mix(vec3(.02,.0,.08),vec3(0.,.75,.85),smoothstep(-.1,.16,e.x+e.y)*(.4+.35*sin(e.y*70.+sin(e.x*20.))+uMid*.3)); if(r>R2||t.y<0.) c+=vec3(1.,.55,.1)*(exp(-pow((rr-.25)*70.,2.))+.7*exp(-pow((rr-.285)*110.,2.))+.4*exp(-pow((rr-.215)*110.,2.)))*(.5+uBass*.4); }
    // aurora that rides the wobble
    float w=el-.75-.12*sin(az*3.+uTime*.3)-.05*sin(az*9.-uTime*.7)-uBass*.05; c+=mix(vec3(0.,.9,.6),vec3(.5,.1,1.),sin(az*2.+uTime*.2)*.5+.5)*exp(-abs(w)*(w>0.?7.:26.))*(.08+.3*uMid*uEnergy)*(.6+.4*sin(az*60.+uTime));
    // horizon equaliser skyline
    float k=az*28., s=uSpec[int(mod(abs(floor(k)),16.))], hh=.05+.05*h2(vec2(floor(k),3.))+s*.32*uEnergy; if(el<hh&&fract(k)>.1&&l>R) c+=mix(vec3(0.,.7,1.),vec3(1.,0.,.6),el/hh)*(.05+.17*s)*step(.25,fract(el*90.));
    gl_FragColor=vec4(c*m,1.);
  }`,
});

const screenMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'attribute vec4 aC; attribute vec2 aD; varying vec2 v,vD; varying vec4 vC; void main(){ v=uv*aD; vD=aD; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v,vD; varying vec4 vC; uniform float uTime,uKick,uBass,uSpec[16]; ${NOISE}
  void main(){ float s=vC.a, tk=floor(uTime*3.+s), gl=step(.93,h1(vec2(floor(uTime*8.),s))); vec2 p=v; p.x+=gl*(h1(vec2(floor(p.y*6.),tk))-.5)*.5;
    float I=.05; vec2 e=min(v,vD-v); float in_=step(.12,min(e.x,e.y));
    if(p.y>vD.y*.3){ float col=floor(p.x/.17), sp=.6+h1(vec2(col,s))*1.6; vec2 q=vec2(p.x/.17,(p.y+uTime*sp)/.22), id=floor(q), f=fract(q); float on=step(.35,h1(id+s)); vec2 b=floor(f*vec2(3.,4.)); float px=step(.48,h1(b+id*7.3+s))*step(f.x,.86)*step(f.y,.86); I+=on*px*(.18+.5*step(.94,h1(id+tk))); }
    else { float c=floor(p.x/.2), h=uSpec[int(mod(c+s,16.))]*vD.y*.26; I+=step(p.y-.12,h)*step(.2,fract(p.x/.2))*step(.25,fract(p.y/.07))*.5; }
    I*=2.1*in_*(.75+.25*sin(v.y*90.))*(.8+uBass*.3); I+=(1.-in_)*.02; gl_FragColor=vec4(vC.rgb*I,1.); }` });
const galaxy = dim => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v; uniform float uTime,uBass,uMid,uSnare; ${NOISE}
  void main(){ float r=length(v); if(r>.92) discard; vec2 p=v*2.6+vec2(uTime*.012,0.); float n=fbm(p+fbm(p*1.3+uTime*.02)*1.6), q=fbm(p*1.8-4.);
    vec3 c=vec3(.0,.035,.05)+vec3(0.,.5,.52)*smoothstep(.38,.85,n)*(.55+uBass*.7)+vec3(.55,.08,.5)*smoothstep(.5,.85,q)*(.3+uMid*.5);
    vec2 g=v*26., i=floor(g); float s=h1(i); c+=vec3(.8,1.,1.)*step(.86,s)*smoothstep(.2,.0,length(fract(g)-.5-(s-.93)*4.))*(.5+.5*sin(uTime*2.+s*80.)+uSnare*.6);
    c+=vec3(0.,.8,.85)*exp(-abs(r-.9)*40.)*(.5+uBass); gl_FragColor=vec4(c*${dim},1.); }` });
const niche = dim => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v; uniform float uTime,uBass; ${NOISE} void main(){ float b=.5+.9*vn(v*vec2(3.,9.)+vn(v*2.)*3.); vec3 c=mix(vec3(.02,.05,.34),vec3(.01,.01,.12),v.y/10.)*b; c+=vec3(.8,.35,.05)*exp(-v.y*3.2)*(.5+uBass*.5); vec2 g=v*3.2,i=floor(g); float s=h1(i); c+=vec3(.7,.9,1.)*step(.8,s)*smoothstep(.11,.0,length(fract(g)-.5-(s-.9)*3.))*(.5+.4*sin(uTime*2.+s*70.)); gl_FragColor=vec4(c*${dim},1.); }` });
const nicheMat = niche('.95'), nicheDim = niche('.22');
const moonMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 p,n; void main(){ p=position; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p,n; uniform float uBass,uKick; ${NOISE} void main(){ vec2 u=vec2(atan(p.x,p.z)*1.4,p.y*1.1); float f=fbm(u*1.6+fbm(u*3.)); vec3 c=mix(vec3(.42,.09,.05),vec3(1.,.42,.16),smoothstep(.3,.75,f)); c*=.35+.75*max(0.,dot(n,normalize(vec3(-.5,.3,-.8)))); c+=vec3(.9,.35,.1)*pow(1.-abs(n.z),4.)*.12; gl_FragColor=vec4(c*(.62+.3*uBass+.1*uKick),1.); }` });
const dinerMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
  fragmentShader: `varying vec3 w; uniform float uBass; ${NOISE} void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); float y=abs(w.y), m=w.y<0.?.2:1.; vec3 c=mix(vec3(.95,.36,.06),vec3(.42,.03,.40),smoothstep(3.9,5.1,y)); c=mix(vec3(.10,.03,.12),c,step(3.75,y)); c*=.32+.25*abs(n.x)+.3*uBass*step(3.75,y); c*=.75+.4*vn(w.xy*vec2(3.,14.)); gl_FragColor=vec4(c*m*.8,1.); }` });
const insideMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 w; uniform float uTime,uBass,uMid; ${NOISE} void main(){ float y=abs(w.y), m=w.y<0.?.22:1.; vec3 c=mix(vec3(.55,.20,.06),vec3(.95,.42,.10),smoothstep(.6,3.3,y))*(.55+.45*fbm(w.xy*vec2(1.5,3.)));
    vec2 q=vec2(mod(w.x,2.1)-1.05,y-2.15); if(abs(q.x)<.72&&abs(q.y)<.42){ float t=uTime*.5+floor(w.x/2.1)*3.; float s=fbm(q*2.6+vec2(cos(length(q)*6.-t),sin(length(q)*6.-t))*.7); c=mix(vec3(.03,.05,.35),vec3(.1,.8,1.),smoothstep(.3,.8,s))+vec3(.9,.2,.6)*smoothstep(.55,.8,s)*uMid; }
    float ctr=step(y,1.1)*step(.95,y); c=mix(c,vec3(.03,.01,.02),step(y,.95)*.75); c+=ctr*vec3(1.,.5,.2)*.5; float st=mod(w.x,.7)-.35; c*=1.-.8*step(abs(st),.17)*step(y,.8)*step(.68,y); c*=1.-.7*step(abs(st),.03)*step(y,.7); c*=.85+.35*uBass; gl_FragColor=vec4(c*m*.75,1.); }` });
const truckMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 w,n; void main(){ w=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 w,n; uniform float uBass; ${NOISE} void main(){ vec3 N=normalize(n), V=normalize(cameraPosition-w); float y=abs(w.y), m=w.y<0.?.25:1., f=pow(1.-abs(dot(N,V)),3.); vec3 a=vec3(.05,.06,.075)*(.7+.6*fbm(w.xy*vec2(1.3,2.)))*(1.-.6*step(.985,fract(w.x*.62))); vec3 c=a*(1.6+N.y)+vec3(0.,.55,.7)*exp(-abs(y-1.6)*3.2)*(.12+.18*uBass)+vec3(1.,.55,.08)*exp(-abs(y-3.5)*3.)*.13+vec3(1.,.2,.5)*f*.35+vec3(.9,.3,.08)*exp(-y*2.)*.16; c+=.25*pow(max(0.,dot(reflect(-V,N),normalize(vec3(.3,.8,.6)))),24.); gl_FragColor=vec4(c*m,1.); }` });
const foodMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 w; uniform float uBass; ${NOISE} void main(){ float y=abs(w.y)-1.88, m=w.y<0.?.22:1.; vec3 c=mix(vec3(.75,.28,.07),vec3(1.,.55,.2),smoothstep(0.,1.3,y))*(.42+.2*uBass); float r=floor(y/.45), fy=fract(y/.45), x=w.x*5.5+r*1.7, id=floor(x), h=h1(vec2(id,r)); float fx=abs(fract(x)-.5), tall=.35+.45*h; float jar=step(fx,.36+.08*sin(fy*9.))*step(fy,tall)*step(.1,fy); vec3 col=h<.25?vec3(.75,.1,.05):h<.5?vec3(.2,.55,.1):h<.75?vec3(.85,.6,.1):vec3(.85,.75,.6); c=mix(c,col*(.35+.5*smoothstep(.4,.0,fx)),jar); c=mix(c,vec3(.95,.5,.15)*.8,step(fy,.09)); gl_FragColor=vec4(c*m,1.); }` });
const ledMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aL; varying vec3 l,w; void main(){ l=aL; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 l,w; uniform float uBass,uBeat; void main(){ float m=w.y<0.?.3:1.; vec2 g=vec2(l.x,l.y-abs(l.x)*.7)*11.; g.x+=.5*mod(floor(g.y),2.); float d=length(fract(g)-.5); float run=smoothstep(.75,1.,fract(l.y*.33-uBeat*.25)); float rib=smoothstep(.04,.0,abs(l.x)); vec3 c=vec3(.01,.20,.05)*(.7+.6*uBass)+vec3(.12,.95,.28)*smoothstep(.26,.08,d)*(.42+.35*uBass+.7*run)+vec3(.05,.5,.15)*rib*.4; gl_FragColor=vec4(c*m,1.); }` });
const galaxyMat = galaxy('.8'), galaxyDim = galaxy('.2');

export function buildWorld() {
  const scene = new THREE.Scene(), colliders = [], K = new Kit(colliders), dyn = {};
  scene.background = new THREE.Color(0);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- shell: walls, corridors, floors ----
  const walls = [], floors = { 0: [], 1: [], 2: [], 3: [], 4: [] };
  const tint = (g, c, i) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let k = 0; k < n; k++) a.set([...c, i], k * 4); g.setAttribute('aC', new THREE.BufferAttribute(a, 4)); g.deleteAttribute('uv'); return g; };
  const wall = (x0, x1, z0, z1, c, i, h = H) => {
    if (x1 - x0 < .01 || z1 - z0 < .01) return; const g = new THREE.BoxGeometry(x1 - x0, h * 2, z1 - z0); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); walls.push(tint(g, c, i));
    colliders.push({ x0, x1, z0, z1 });
  };
  const floor = (x0, x1, z0, z1, c, i, kind = 0) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); floors[kind].push(tint(g, c, i)); };
  const T = .6, W = 2.6;
  for (const r of ROOMS) {
    floor(r.x0, r.x1, r.z0, r.z1, r.c, r.i, { temple: 1, oasis: 2, dune: 3, motel: 4 }[r.id] || 0);
    for (const [axis, at, a, b, s] of [['x', r.x0, r.z0, r.z1, -1], ['x', r.x1, r.z0, r.z1, 1], ['z', r.z0, r.x0, r.x1, -1], ['z', r.z1, r.x0, r.x1, 1]]) {
      const gaps = LINKS.filter(l => l.axis === axis && (Math.abs(l.from - at) < .1 || Math.abs(l.to - at) < .1) && l.at > a && l.at < b).map(l => l.at).sort((p, q) => p - q);
      let p = a - T; for (const g of [...gaps, null]) {
        const q = g === null ? b + T : g - W, lo = s < 0 ? at - T : at, hi = s < 0 ? at : at + T;
        axis === 'x' ? wall(lo, hi, p, q, r.c, r.i) : wall(p, q, lo, hi, r.c, r.i);
        // glowing trim top and bottom, plus uprights beside the opening
        const e = at - s * .03, L = (y, w, bnd) => K.line(axis === 'x' ? [[e, y, p], [e, y, q]] : [[p, y, e], [q, y, e]], r.c, { w, b: bnd });
        L(.05, .05, B.BASS); L(H, .06, B.STEADY); p = g + W;
      }
    }
  }
  for (const l of LINKS) {
    const c = ROOM[l.b].c, i = ROOM[l.b].i, X = l.axis === 'x', { from, to, at } = l;
    X ? floor(from, to, at - W, at + W, c, i) : floor(at - W, at + W, from, to, c, i);
    for (const s of [-1, 1]) { const a = at + s * W, lo = Math.min(a, a + s * T), hi = Math.max(a, a + s * T); X ? wall(from + T, to - T, lo, hi, c, i, 4.6) : wall(lo, hi, from + T, to - T, c, i, 4.6); }
    // ribs make a light tunnel; phases run the pulse along it
    for (let p = from + 1; p < to; p += 1.5) K.at(X ? p : at, 0, X ? at : p, X ? Math.PI / 2 : 0, k => k.line([[-W, 0], [-W, 3.4], [-1.5, 4.5], [1.5, 4.5], [W, 3.4], [W, 0]], c, { b: B.CHASE, p: (p - from) * .09, w: .03 }));
  }
  scene.add(new THREE.Mesh(mergeGeometries(walls), wallMat));
  for (const k in floors) if (floors[k].length) { const m = new THREE.Mesh(mergeGeometries(floors[k]), floorMat(+k)); m.renderOrder = 2; scene.add(m); }

  // ---- doors: heavy plated slabs with a spinning lock ----
  dyn.doors = {};
  for (const l of LINKS) {
    const c = ROOM[l.b].c, lc = l.req.length ? STEMS[l.req[0]].c : c, g = new THREE.Group(), X = l.axis === 'x'; g.position.set(X ? l.door : l.at, 0, X ? l.at : l.door); g.rotation.y = X ? Math.PI / 2 : 0;
    const fr = new Kit(colliders); for (const z of [-.42, .42]) fr.line([[-2.5, 0, z], [-2.5, 3.6, z], [-1.7, 4.5, z], [1.7, 4.5, z], [2.5, 3.6, z], [2.5, 0, z]], c, { w: .05, b: B.KICK });
    const out = new THREE.Shape([[-W, 0], [-W, 7], [W, 7], [W, 0], [2.5, 0], [2.5, 3.6], [1.7, 4.5], [-1.7, 4.5], [-2.5, 3.6], [-2.5, 0]].map(p => new THREE.Vector2(...p))), eg = new THREE.ExtrudeGeometry(out, { depth: .8, bevelEnabled: false }); eg.translate(0, 0, -.4); fr.solid(eg);
    for (const s of [-1, 1]) for (const z of [-.55, .55]) fr.at(s * 2.35, 0, z, 0, k => { k.box(.36, 3.2, .3, c, { w: .012, k: .5 }); k.line([[0, .5, Math.sign(z) * .17], [0, 2.7, Math.sign(z) * .17]], lc, { w: .035, b: B.CHASE }); }); g.add(fr.build());
    const panels = [-1, 1].map(s => {
      const k = new Kit(colliders); const b = new THREE.BoxGeometry(2.5, 4.5, .34); b.translate(s * 1.25, 2.25, 0); k.solid(b);
      for (const z of [-1, 1]) { const at = (x, y, w, h, d) => { const q = new THREE.BoxGeometry(w, h, d); q.translate(s * x, y, z * (.17 + d / 2)); k.solid(q); }; at(1.3, 3.75, 1.9, .35, .1); at(1.3, .5, 1.9, .5, .1); at(2.05, 2.2, .3, 2.4, .14); at(1.5, 1.3, .7, .16, .1); at(1.5, 3.05, .7, .16, .1);
        const f = z * .19; k.line([[s * .05, .05, f], [s * .05, 4.4, f]], c, { w: .03, b: B.BASS }); k.line([[s * .05, 3.35, f], [s * 1.25, 2.2, f], [s * .05, 1.05, f]], c, { w: .028, b: B.STEADY }); k.line([[s * 1.85, 2.2, z * .2], [s * 1.25, 2.2, z * .2]], lc, { w: .03 }); }
      const m = k.build(); g.add(m); return m;
    });
    const lk = new Kit(colliders); for (const z of [-1, 1]) lk.at(0, 0, z * .3, 0, k => { const disc = new THREE.CylinderGeometry(.62, .7, .16, 8); disc.rotateX(Math.PI / 2); k.solid(disc); k.arc(0, 0, .6, lc, { n: 8, w: .035, z: z * .1 }); k.line([[0, .4], [.35, -.2], [-.35, -.2]].map(p => [...p, z * .1]), lc, { close: true, w: .04, b: B.KICK }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; k.line([[Math.cos(a) * .62, Math.sin(a) * .62, z * .06], [Math.cos(a) * 1.0, Math.sin(a) * 1.0, z * .06]], C.white, { w: .05, k: .6 }); } });
    const lock = lk.build(false); lock.position.y = 2.2; g.add(lock);
    const segs = Array.from({ length: 12 }, (_, i) => { const k = new Kit(colliders); for (const z of [-.45, .45]) { const a = Math.PI / 2 - i / 12 * 6.283; k.arc(0, 2.2, 1.18, C.white, { a0: a - .4, a1: a, n: 4, z, w: .07 }); k.arc(0, 2.2, 1.34, lc, { a0: a - .4, a1: a, n: 4, z, w: .04 }); } const m = k.build(false); m.visible = false; g.add(m); return m; });
    const col = X ? { x0: l.door - .3, x1: l.door + .3, z0: l.at - W, z1: l.at + W } : { x0: l.at - W, x1: l.at + W, z0: l.door - .3, z1: l.door + .3 }; colliders.push(col);
    scene.add(g); dyn.doors[l.id] = { ...l, group: g, panels, lock, segs, col, c, open: 0, target: 0, x: g.position.x, z: g.position.z };
  }
  const roomSign = (id, txt, x, z, ry, size = .95) => K.at(x, 5.25, z, ry, k => k.text(txt, size, ROOM[id].c, { w: .045, b: B.KICK }));
  roomSign('motel', 'SOLVANE', 15.7, 0, -Math.PI / 2); roomSign('archive', 'IDEXA', -15.7, 0, Math.PI / 2); roomSign('dune', 'OCHRAL', 0, -15.7, 0);
  roomSign('oasis', 'VIRELL', 33.7, -62, -Math.PI / 2); roomSign('temple', 'SUBRANE', -33.7, -62, Math.PI / 2); roomSign('drop', 'ZERUNE', 0, -97.7, 0, 1.1);
  K.at(0, 2.4, 15.6, Math.PI, k => { k.text('ONDRAL', 2.4, C.cyan, { w: .08, b: B.KICK }); k.line([[-6, -.6], [6, -.6]], C.magenta, { w: .06, b: B.BASS }); });

  // glowing trail on the floor; the pulse runs toward the goal
  const trail = (pts, c) => { let ph = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.2); const v = []; for (let j = 0; j <= n; j++) v.push([a[0] + (b[0] - a[0]) * j / n, .02, a[1] + (b[1] - a[1]) * j / n]); K.line(v, c, { b: B.CHASE, dp: .07, p: ph, w: .045 }); ph += n * .07; } };
  for (const s of [-.9, .9]) {
    trail([[6, s], [26, s], [69, s]], C.magenta); trail([[-6, s], [-26, s], [-36, s], [-39, 8 + s], [-45, 8 + s], [-51, -8 + s], [-57, -8 + s], [-63, 8 + s], [-69, 8 + s], [-77, 5 + s]], C.yellow);
    trail([[s, -6], [s, -58]], C.orange); trail([[10, -62 + s], [51, -62 + s]], C.green); trail([[-10, -62 + s], [-53, -62 + s]], C.violet); trail([[s, -74], [s, -124]], C.red);
  }

  // ---- Aulix (hub) ----
  for (const r of [3.4, 5.2]) K.ring(0, .03, 0, r, C.cyan, { n: 48, b: B.KICK, w: .04 });
  for (const [x, z] of [[-12.5, -12.5], [12.5, -12.5], [-12.5, 12.5], [12.5, 12.5]]) K.at(x, 0, z, 0, k => { k.collide(1.1, 1.1); k.box(2.2, 5.6, 2.2, C.cyan, { b: B.MID }); k.at(0, 0, 0, Math.atan2(-x, -z) - (Math.PI / 4) * Math.sign(x * z) , q => { for (const y of [1.4, 3.9]) for (const rr of [.3, .6, .9]) q.arc(0, y, rr, rr < .5 ? C.white : C.magenta, { z: 1.14, b: B.BASS, w: .035, n: 24, k: rr < .5 ? .7 : 1 }); }); });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2; K.at(Math.cos(a) * 9.5, .02, Math.sin(a) * 9.5, -a, k => k.line([[-.4, 0, 0], [0, 0, .4], [.4, 0, 0], [0, 0, -.4]], C.cyan, { close: true, b: B.CHASE, p: i / 8, w: .03 })); }

  // ---- Solvane (motel): a street of signs ----
  const F = (x, w, h, side, c, fn) => K.at(x, 0, side * 10.6, side > 0 ? Math.PI : 0, k => {
    k.collide(w / 2, 1.4); k.box(w, h, 2.8, c, { w: .04 }); k.at(0, 0, 1.45, 0, q => {
      const n = Math.max(1, Math.floor(w / 2.4)); for (let i = 0; i < n; i++) { const wx = (i - (n - 1) / 2) * 2.2; q.line([[wx - .7, 1.1], [wx + .7, 1.1], [wx + .7, 2.3], [wx - .7, 2.3]], c, { close: true, b: B.MID, p: i, w: .025, k: .8 }); } fn && fn(q);
    });
  });
  const planet = (k, x, y, r, c) => { k.arc(x, y, r, c, { b: B.BASS, w: .05 }); k.arc(x, y, r * 1.7, C.yellow, { sy: .3, w: .035, b: B.STEADY }); };
  F(33, 8, 5.2, -1, C.blue, k => { k.at(0, 3.2, .1, 0, q => q.text('ALWAYS ON', .9, C.cyan, { b: B.FLICKER, p: 1 })); });
  F(43, 9, 7.4, -1, C.violet, k => { k.at(0, 5.2, .1, 0, q => q.text('HALO', 1.5, C.yellow, { w: .055, b: B.KICK })); k.at(0, 3.2, .1, 0, q => q.text('LEVEL 7', 1.1, C.magenta, { w: .05 })); for (let i = 0; i < 3; i++) k.arc(0, 9, 1.5, C.cyan, { sy: .35, w: .04 }); k.arc(0, 9, .35, C.yellow, { b: B.BASS }); K.at(0, 0, 0, 0, () => {}); });
  F(52, 6, 4.8, -1, C.magenta, k => { k.at(0, 3, .1, 0, q => q.text('FUEL', 1.4, C.orange, { w: .06, b: B.SNARE })); });
  F(68.5, 9, 6.6, -1, C.cyan, k => { k.at(0, 4.2, .1, 0, q => q.text('LOW END', 1.5, C.magenta, { w: .06, b: B.BASS })); });
  F(32, 6, 4.6, 1, C.orange, k => { k.at(0, 3, .1, 0, q => q.text('SIGNAL', 1, C.yellow, { b: B.STEADY })); });
  F(43, 13, 7.8, 1, C.magenta, k => { k.at(0, 5.1, .1, 0, q => q.text('SOLVANE', 1.9, C.magenta, { w: .07, b: B.KICK })); k.at(0, 3.3, .1, 0, q => q.text('ENTER', 1, C.green, { b: B.FLICKER, p: 3 })); planet(k, 0, 10.4, 1.4, C.cyan); });
  F(55, 7, 5.6, 1, C.green, k => { k.at(0, 3.3, .1, 0, q => q.text('PRISM', 1.2, C.green, { b: B.MID })); });
  // the Taco Unit: a space-age diner with a moon on the roof
  { const cx = 67.4, cz = 10.9, add = (g, m, x, y, z) => { g.translate(x, y, z); const o = new THREE.Mesh(g, m); scene.add(o); const r = new THREE.Mesh(g.clone().scale(1, -1, 1), m); scene.add(r); }, slab = (rx, rz, y, h) => { const g = new THREE.CylinderGeometry(1, 1, h, 56); g.scale(rx, 1, rz); add(g, dinerMat, cx, y + h / 2, cz); };
    colliders.push({ x0: cx - 5.4, x1: cx + 5.4, z0: 9.3, z1: 12 }); const wn = new THREE.PlaneGeometry(10.4, 3.3); wn.rotateY(Math.PI); wn.translate(cx, 1.65, 9.42); { const o = new THREE.Mesh(wn, insideMat); scene.add(o); scene.add(new THREE.Mesh(wn.clone().scale(1, -1, 1), insideMat)); }
    slab(6.3, 4, 3.45, .3); slab(5.6, 3.3, 3.75, .5); slab(5.2, 2.9, 4.25, 1.0); const mo = new THREE.SphereGeometry(3.3, 40, 26); { const o = new THREE.Mesh(mo, moonMat); o.position.set(cx + .8, 6.5, cz + .8); scene.add(o); dyn.dinerMoon = o; }
    const el = (rx, rz, y, c, o) => K.at(cx, y, cz, 0, k => { const v = []; for (let i = 0; i <= 56; i++) { const a = i / 56 * 6.2832; v.push([Math.cos(a) * rx, 0, Math.sin(a) * rz]); } k.line(v, c, o); });
    el(6.34, 4.04, 3.6, C.cyan, { w: .06, b: B.KICK }); el(5.64, 3.34, 4.22, C.orange, { w: .05, b: B.BASS }); el(5.24, 2.94, 5.24, C.magenta, { w: .06, b: B.CHASE, dp: 1 / 14 });
    for (const x of [-5.2, -3.15, -1.05, 1.05, 3.15, 5.2]) K.at(cx + x, 0, 9.36, 0, k => { k.box(.28, 3.45, .2, C.orange, { w: .012, k: .5 }); });
    K.at(cx - .3, 4.42, cz - 3.45, Math.PI, k => { for (const [z, c, w] of [[0, C.white, .05], [.12, C.magenta, .035]]) k.at(-2.0, 0, z, 0, q => q.text('TACO', 1.05, c, { w, b: B.STEADY })); k.at(2.1, .12, 0, 0, q => { q.text('UNIT', .95, C.white, { w: .05, b: B.FLICKER, p: 2 }); q.at(0, 0, .12, 0, r => r.text('UNIT', .95, C.cyan, { w: .035 })); }); });
    for (const x of [-4.2, 0, 4.2]) K.at(cx + x, 0, 8.55, 0, k => { k.collide(.35, .3); k.box(.6, .65, .5, C.violet, { w: .018 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.line([[0, .65, 0], [Math.cos(a) * .35, 1.15, Math.sin(a) * .3], [Math.cos(a) * .75, 1.3 + (i % 3) * .15, Math.sin(a) * .6]], C.green, { w: .03, b: B.WIGGLE }); } });
    for (const x of [-2.1, 2.1]) K.at(cx + x, 0, 8.4, 0, k => { k.ring(0, .3, 0, .42, C.cyan, { w: .05, n: 18, b: B.BASS }); for (const r of [0, 1.57]) k.at(0, .3, 0, r, q => q.arc(0, 0, .42, C.cyan, { a1: Math.PI, n: 12, w: .035, b: B.BASS })); }); }
  for (const [x, z] of [[37, 0], [49, 0], [61, 0]]) K.at(x, 0, z, 0, k => { k.collide(.35, .35); k.line([[0, 0], [0, 6]], C.cyan, { w: .06 }); k.line([[0, 6], [1.6, 7], [1.2, 5.6], [2.6, 6]], C.yellow, { b: B.CHASE, dp: .2, w: .05 }); k.line([[0, 6], [-1.6, 7], [-1.2, 5.6], [-2.6, 6]], C.yellow, { b: B.CHASE, dp: .2, w: .05 }); });
  K.at(56.5, 0, -3.8, .1, k => { // hover car
    k.collide(2.5, 1.1); const s = [[-2.4, .9], [-2.7, 1.5], [-2.2, 1.1], [-.9, 1.2], [-.4, 1.75], [.7, 1.75], [1.2, 1.2], [2.5, 1.05], [2.5, .7], [-2.2, .7]]; for (const z of [-.9, .9]) { k.line(s.map(p => [...p, z]), C.cyan, { close: true }); for (const x of [-1.5, 1.5]) k.arc(x, .45, .4, C.orange, { z, sy: .4, b: B.BASS }); } for (const p of s) k.line([[...p, -.9], [...p, .9]], C.cyan, { w: .025 });
    k.at(0, .7, 0, 0, q => { const b = new THREE.BoxGeometry(4.8, .4, 1.75); b.translate(0, .2, 0); q.solid(b); });
  });
  // a second kitchen on wheels, parked across the street
  K.at(43.8, 0, -6.3, 0, k => {
    k.collide(3.4, 1.7); const put = (g, mat) => { g.applyMatrix4(k.m); scene.add(new THREE.Mesh(g, mat)); scene.add(new THREE.Mesh(g.clone().scale(1, -1, 1), mat)); };
    const sh = new THREE.Shape(); sh.moveTo(-2.7, .75); sh.bezierCurveTo(-3.9, 1.3, -3.7, 3.1, -2.3, 3.75); sh.bezierCurveTo(-1, 4.25, 1.4, 4.2, 3.1, 3.7); sh.lineTo(2.9, 3.3); sh.lineTo(3.35, 1.7); sh.lineTo(2.5, .75); sh.closePath(); const body = new THREE.ExtrudeGeometry(sh, { depth: 2.3, bevelEnabled: true, bevelSize: .16, bevelThickness: .22, bevelSegments: 4, curveSegments: 14 }); body.translate(0, 0, -1.15); put(body, truckMat);
    const wn = new THREE.PlaneGeometry(3.1, 1.35); wn.translate(1.05, 2.55, 1.39); put(wn, foodMat); const roof = new THREE.CylinderGeometry(.55, .7, .45, 24); roof.translate(-.7, 4.25, 0); put(roof, truckMat); const flap = new THREE.BoxGeometry(3.4, .07, 1.25); flap.rotateX(-.32); flap.translate(1.05, 3.55, 1.95); put(flap, truckMat); const shelf = new THREE.BoxGeometry(3.3, .1, .5); shelf.translate(1.05, 1.82, 1.6); put(shelf, truckMat);
    const z = 1.42; for (const o of [0, .13]) k.line([[-3.0, 2.75 + o, z], [-1.9, 3.15 + o, z], [-.75, 3.42 + o, z], [.6, 3.55 + o, z + .02]], C.yellow, { w: .035, b: B.KICK }); k.line([[-.65, 3.4, 2.52], [2.75, 3.4, 2.52]], C.yellow, { w: .05, b: B.KICK }); k.line([[-.6, 3.33, 2.4], [2.7, 3.33, 2.4]], C.cyan, { w: .035, b: B.BASS }); k.line([[-3.2, 1.62, z], [-.6, 1.66, z], [3.2, 1.62, z]], C.cyan, { w: .05, b: B.BASS }); k.line([[-2.9, 1.32, z], [-.3, 1.32, z]], C.yellow, { w: .035 });
    for (let i = 0; i < 3; i++) k.line([[.6, 1.32 - i * .12, z], [3.0, 1.32 - i * .12, z]], C.yellow, { w: .025, b: B.CHASE, p: i * .2 }); k.line([[-.55, 1.88, z], [2.65, 1.88, z], [2.65, 3.24, z], [-.55, 3.24, z]], C.orange, { close: true, w: .02 });
    for (const x of [-1.9, -.75]) { const w = new THREE.CylinderGeometry(.52, .52, .4, 20); w.rotateX(Math.PI / 2); w.translate(x, .52, 1.2); put(w, truckMat); k.arc(x, .52, .34, C.green, { z: 1.43, w: .035, n: 18, b: B.BASS }); k.arc(x, .52, .1, C.green, { z: 1.43, w: .025, n: 8 }); } k.line([[2.1, 0, .9], [2.1, .8, .9]], C.cyan, { w: .03 });
    k.ring(-.7, 4.5, 0, .58, C.cyan, { n: 20, w: .035, b: B.CHASE, dp: .1 }); for (const x of [-1.05, -.35]) k.line([[x, 4.5, 0], [x, 8.4 + x, 0]], C.magenta, { w: .04, b: B.SNARE }); k.at(-2.0, 2.1, z + .03, 0, q => q.text('TACOS', .52, C.orange, { w: .03, b: B.FLICKER, p: 7 })); for (let i = 0; i < 3; i++) k.at(.25 + i * .8, 2.05, 1.62, 0, q => taco(q, .2));
  });
  // a leaf made of tiny lights, hanging over FUEL
  { const lobes = [[0, 2.9], [.62, 2.5], [-.62, 2.5], [1.22, 1.9], [-1.22, 1.9], [1.95, 1.05], [-1.95, 1.05]], cx = 52, cy = 6.1, cz = -9.05;
    for (const [a, L] of lobes) { const w = L * .15, side = s => { const v = []; for (let i = 0; i <= 11; i++) { const t = i / 11, b = Math.sin(Math.PI * Math.min(1, t * .86 + .1)) ** .8 * w * (1 - t * .25); v.push([s * b * (1 + (i % 2 ? .28 : -.05)), t * L + (i % 2 ? .1 : 0)]); } return v; }; const o = [[0, 0], ...side(1), [0, L * 1.06], ...side(-1).reverse()]; const g = new THREE.ShapeGeometry(new THREE.Shape(o.map(p => new THREE.Vector2(...p)))); g.setAttribute('aL', new THREE.BufferAttribute(g.attributes.position.array.slice(), 3)); g.rotateZ(-a); const bk = g.clone().scale(1.1, 1.08, 1); g.translate(cx, cy, cz); bk.translate(cx, cy, cz - .12); for (const [q, m] of [[bk, MATS.flat], [g, ledMat]]) { scene.add(new THREE.Mesh(q, m)); scene.add(new THREE.Mesh(q.clone().scale(1, -1, 1), m)); }
      const c = Math.cos(-a), n = Math.sin(-a); K.at(cx, cy, cz + .03, 0, k => k.line(o.map(([x, y]) => [x * c - y * n, x * n + y * c]), C.green, { close: true, w: .022, b: B.BASS, k: .8 })); }
    K.line([[cx, cy, cz + .03], [cx, cy - .75, cz + .03]], C.green, { w: .05 }); for (const s of [-1, 1]) K.line([[cx + s * .3, cy + 2.6, cz - .1], [cx + s * 1.3, cy + 5, cz - 1.2]], C.blue, { w: .02 }); }
  // the taco machine: ring the bell, get a taco
  K.at(TACO.x, 0, TACO.z, Math.PI, k => {
    k.collide(1.25, .8); k.box(2.3, 3.5, 1.5, C.orange, { w: .05, b: B.KICK });
    k.at(0, 0, .8, 0, q => { q.at(0, 2.75, 0, 0, t => t.text('TACO', .55, C.yellow, { w: .04, b: B.FLICKER, p: 5 })); q.at(0, 2.1, 0, 0, t => t.text('UNIT', .5, C.magenta, { w: .035, b: B.BASS })); q.line([[-.8, .35], [.8, .35], [.8, .95], [-.8, .95]], C.green, { close: true, w: .04, b: B.CHASE, dp: .25 }); for (let i = 0; i < 3; i++) q.at(-.55 + i * .55, 1.35, 0, 0, t => taco(t, .3)); });
  });
  // a skyline of light behind the shop fronts
  { const R = (() => { let q = 5; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), cs = [C.violet, C.cyan, C.magenta, C.blue, C.orange, C.green];
    for (const side of [-1, 1]) for (let i = 0, x = 27; x < 84; i++) { const w = 4 + R() * 4, h = 12 + R() * 20, c = cs[(i * 5 + (side > 0 ? 2 : 0)) % 6]; if (!(side < 0 && x + w > 55 && x < 65)) K.at(x + w / 2, 0, side * (18 + R() * 5), side > 0 ? Math.PI : 0, k => { k.box(w, h, w * .8, c, { w: .05, k: .8 }); const f = w * .4 + .06; for (let y = 8.5; y < h - 1; y += 1.5) { const a = -w / 2 + .5 + R() * w * .3, b2 = w / 2 - .5 - R() * w * .3; if (R() > .25) k.line([[a, y, f], [b2, y, f]], R() > .7 ? C.yellow : c, { w: .06, b: [B.MID, B.FLICKER, B.STEADY, B.BASS][R() * 4 | 0], p: i + y, k: .75 }); } if (R() > .45) { const sx = w / 2 - .55; k.line([[sx - .5, 9, f + .1], [sx + .4, 9, f + .1], [sx + .4, h - 1.5, f + .1], [sx - .5, h - 1.5, f + .1]], cs[(i + 3) % 6], { close: true, w: .05, b: B.KICK }); for (let y = 10; y < h - 2; y += 1.6) k.arc(sx - .05, y, .27, cs[(i + 3) % 6], { z: f + .1, n: 4 + i % 4, w: .05, b: B.CHASE, p: y * .1 }); } }); x += w + 1.2; } }
  // rocket gate behind the Undertone
  K.at(76.5, 0, 0, -Math.PI / 2, k => { for (const x of [-4, 4]) k.line([[x - .8, 0], [x - .9, 4], [x, 7.2], [x + .9, 4], [x + .8, 0]], C.magenta, { w: .06, b: B.KICK, close: true }).arc(x, 4, .45, C.cyan, { b: B.BASS }).line([[x - .8, 1.8], [x - 1.7, 0]], C.orange).line([[x + .8, 1.8], [x + 1.7, 0]], C.orange); for (let i = 0; i < 5; i++) k.arc(0, 2.6, 1 + i * .45, i % 2 ? C.magenta : C.violet, { b: B.BASS, w: .04 }); });

  // ---- Idexa (archive): a slalom of mainframes ----
  const rack = (x, z, ry, s) => K.at(x, 0, z, ry, k => {
    k.box(2.3, 3.4, 1, C.yellow, { w: .03 }); for (const f of [.52, -.52]) k.at(0, 0, f, f < 0 ? Math.PI : 0, q => { q.arc(-.5, 2.55, .42, C.orange, { n: 18 }); q.arc(.5, 2.55, .42, C.orange, { n: 18 });
      for (const cx of [-.5, .5]) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; q.line([[cx + Math.cos(a) * .1, 2.55 + Math.sin(a) * .1], [cx + Math.cos(a) * .38, 2.55 + Math.sin(a) * .38]], C.yellow, { b: B.CHASE, p: i / 6 + s, w: .03 }); }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) q.line([[-.85 + i * .3, 1.5 - r * .35], [-.7 + i * .3, 1.5 - r * .35]], [C.green, C.red, C.cyan][(i * 7 + r * 5 + Math.abs(s | 0) * 3) % 3], { b: B.FLICKER, p: i * 1.7 + r * 4.3 + s, w: .04 }); });
  });
  for (const { x, z } of LASERS) { for (let p = -14.6; p < 16; p += 2.4) if (Math.abs(p - z) > 3.4) rack(x, p, Math.PI / 2, p); wall(x - .45, x + .45, -16, z - 3, ROOM.archive.c, 2, 3); wall(x - .45, x + .45, z + 3, 16, ROOM.archive.c, 2, 3); K.at(x, 0, z, 0, k => { for (const s of [-3, 3]) k.line([[0, 0, s], [0, 3.6, s]], C.red, { w: .07, b: B.KICK }); }); }
  for (let x = -76; x < -28; x += 4) if (Math.min(...LASERS.map(l => Math.abs(l.x - x))) > 1.8) for (const s of [-1, 1]) K.at(x, 0, s * 15.3, 0, k => k.collide(1.2, .5)), rack(x, s * 15.3, s > 0 ? Math.PI : 0, x);
  K.at(-85.7, 3.4, 0, Math.PI / 2, k => { k.arc(-4, 0, 2.6, C.yellow, { w: .06, b: B.BASS, n: 40 }).arc(4, 0, 2.6, C.yellow, { w: .06, b: B.BASS, n: 40 }).line([[-4, 2.6], [4, 2.6]], C.orange).line([[-4, -2.6], [4, -2.6]], C.orange); for (const cx of [-4, 4]) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.line([[cx + Math.cos(a) * .6, Math.sin(a) * .6], [cx + Math.cos(a) * 2.3, Math.sin(a) * 2.3]], C.yellow, { b: B.CHASE, p: i / 8, w: .05 }); } });

  // ---- Ochral (dune) ----
  const hgt = (x, z, s) => { const e = Math.min(1, Math.max(0, (Math.abs(x) - 19) / 6)); return e * (2.2 + 1.7 * Math.sin(z * .13 + s) + 1.1 * Math.sin(z * .29 + x * .25)); };
  for (const s of [-1, 1]) for (const [z0, z1] of [[-97.5, -66], [-58, -26.5]]) {
    const pt = (x, z) => [s * x, hgt(x, z, s) * Math.min(1, (z - z0) / 4, (z1 - z) / 4), z], xs = 10, zs = 24, pos = [];
    for (let i = 0; i < xs; i++) for (let j = 0; j < zs; j++) { const a = 19 + 15 * i / xs, b = 19 + 15 * (i + 1) / xs, c = z0 + (z1 - z0) * j / zs, d = z0 + (z1 - z0) * (j + 1) / zs; pos.push(...pt(a, c), ...pt(b, c), ...pt(b, d), ...pt(a, c), ...pt(b, d), ...pt(a, d)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.translate(0, -.06, 0); const sk = new Kit([], 'sand'); sk.solid(g); scene.add(sk.build());
    for (let i = 0; i <= xs; i++) { const v = []; for (let j = 0; j <= zs; j++) v.push(pt(19 + 15 * i / xs, z0 + (z1 - z0) * j / zs)); K.line(v, i % 3 ? C.orange : C.magenta, { b: i % 3 ? B.MID : B.BASS, w: .03 }); }
    for (let j = 0; j <= zs; j += 2) { const v = []; for (let i = 0; i <= xs; i++) v.push(pt(19 + 15 * i / xs, z0 + (z1 - z0) * j / zs)); K.line(v, C.orange, { w: .018, k: .5 }); }
    colliders.push({ x0: Math.min(s * 20.5, s * 34), x1: Math.max(s * 20.5, s * 34), z0, z1 });
  }
  const acacia = (x, z, s) => K.at(x, 0, z, s, k => { k.collide(.3, .3); k.line([[0, 0], [.1, 1.6], [-.8, 3.1]], C.orange, { w: .05 }).line([[.1, 1.6], [.9, 3.1]], C.orange, { w: .05 }); for (const [a, y, r] of [[-.8, 3.2, 1.3], [.9, 3.25, 1.4], [0, 3.7, 1.6]]) k.at(a, y, 0, 0, q => { q.ring(0, 0, 0, r, C.green, { n: 9, b: B.WIGGLE }); q.ring(0, .3, 0, r * .55, C.green, { n: 7, b: B.WIGGLE }); }); });
  for (const [x, z] of [[-13, -36], [14, -38]]) acacia(x, z, x);
  for (const [x, z] of [[-5, -32], [5, -32], [-5, -42], [5, -42], [-5, -84], [5, -84], [-5, -94], [5, -94]]) K.at(x, 0, z, 0, k => { k.collide(.5, .5); k.line([[-.45, 0, -.45], [0, 5, 0], [.45, 0, .45]], C.magenta, { b: B.KICK }).line([[.45, 0, -.45], [0, 5, 0], [-.45, 0, .45]], C.magenta, { b: B.KICK }); for (const y of [1.2, 2.4, 3.6]) { const r = .45 * (1 - y / 5); k.line([[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]], C.yellow, { close: true, b: B.CHASE, p: y * .2 }); } });
  for (const s of STONES) K.at(s.x, 0, s.z, Math.atan2(-s.x, -62 - s.z), k => { k.ring(0, .03, 0, 1.7, s.c, { w: .05, b: B.KICK }); k.at(0, 0, -2.6, 0, q => { q.collide(.8, .5); q.box(1.5, 4.2, .7, s.c, { w: .045 }); q.line([[0, 1], [.5, 2.1], [0, 3.2], [-.5, 2.1]].map(p => [...p, .37]), s.c, { close: true, b: B.BASS }); }); });
  // caravan walking the ridge
  for (let i = 0; i < 5; i++) K.at(-24.5, 3.4, -80 + i * 4.2, Math.PI / 2, k => k.line([[-1, 0], [-.8, 1.2], [-.9, 1.6], [-.3, 1.7], [0, 2.3], [.4, 1.7], [.8, 1.6], [1.2, 1.5], [1.5, 2.2], [2, 2.2], [1.9, 2], [1.7, 1.9], [1.4, 1.1], [.8, 1], [.8, 0]], C.yellow, { w: .04, b: B.MID }).line([[-.5, 0], [-.5, 1.1], [.5, 1], [.5, 0]], C.yellow, { w: .03 }), .9);

  // ---- Virell (oasis) ----
  const palm = (x, z, h, s) => K.at(x, 0, z, s, k => { k.collide(.35, .35); const tr = []; for (let i = 0; i <= 7; i++) tr.push([Math.sin(i / 7 * 1.4) * .9, h * i / 7]); k.line(tr, C.magenta, { w: .06, b: B.CHASE, dp: .1 }); for (let i = 1; i < 7; i++) k.line([[tr[i][0] - .2, tr[i][1]], [tr[i][0] + .2, tr[i][1] + .1]], C.magenta, { w: .03 });
    const [tx, ty] = tr[7]; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, f = []; for (let j = 0; j <= 5; j++) { const r = j / 5 * 2.7; f.push([tx + Math.cos(a) * r, ty + .75 * Math.sin(j / 5 * 2.6) - (j / 5) ** 2 * 1.3, Math.sin(a) * r]); } k.line(f, C.green, { b: B.WIGGLE, w: .045 }); for (let j = 1; j < 5; j++) for (const q of [-.35, .35]) k.line([f[j], [f[j][0] - Math.sin(a) * q, f[j][1] - .45, f[j][2] + Math.cos(a) * q]], C.green, { b: B.WIGGLE, w: .022 }); } });
  for (const [x, z, h] of [[48, -53, 5], [54, -44, 6], [78, -44, 5.5], [85, -55, 6.5], [85, -70, 5], [77, -80, 6], [58, -81, 5.4], [48, -72, 6.2]]) palm(x, z, h, x * 3);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; if (Math.abs(Math.sin(a)) < .2 && Math.cos(a) < 0) continue; const x = 66 + Math.cos(a) * 14.2, z = -62 + Math.sin(a) * 14.2, h = .6 + (i * 37 % 10) / 9; K.line([[x, 0, z], [x + .1, h, z]], C.green, { b: B.WIGGLE, w: .016 }); }
  { const R = (() => { let q = 23; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); for (let i = 0; i < 120; i++) { const x = 44.6 + R() * 42.8, z = -83.4 + R() * 42.8, d = Math.hypot(x - 66, z + 62); if (d < 14.6 || (x < 53 && Math.abs(z + 62) < 3.5) || (Math.abs(x - 60) < 3 && z > -48)) continue; const h = .35 + R() * .75, a = R() * 6.28, l = R() * .35; K.line([[x, 0, z], [x + Math.cos(a) * l * .4, h * .6, z + Math.sin(a) * l * .4], [x + Math.cos(a) * l, h, z + Math.sin(a) * l]], R() > .3 ? [.02, .75, .55] : C.green, { b: B.WIGGLE, w: .016, k: .75 }); if (i % 2 === 0) K.arc(x, .2 + R() * .3, .04, [C.magenta, C.yellow, C.white, C.orange][i % 4], { n: 4, w: .035, z, b: B.CHASE, p: R() }); } }
  K.ring(66, .03, -62, 14, C.cyan, { n: 64, w: .06, b: B.BASS });
  for (let x = 52.8; x < 64; x += 1.4) K.at(x, .05, -62, 0, k => k.line([[-.55, 0, -1.2], [.55, 0, -1.2], [.55, 0, 1.2], [-.55, 0, 1.2]], C.cyan, { close: true, b: B.CHASE, p: (x - 52) * .08 }));
  const pool = { ring: true, x: 66, z: -62, r: 14, gate: z => Math.abs(z + 62) < 1.5 }; dyn.pool = pool;

  // ---- Subrane (temple) ----
  dyn.cones = [];
  const cone = (x, y, z, ry, r) => { const k = new Kit(colliders); for (let i = 0; i < 6; i++) { const f = 1 - i / 6; k.arc(0, 0, r * f, i === 5 ? C.white : i % 2 ? C.magenta : C.violet, { z: -Math.sin(f * 1.5) * r * .5 + r * .5, w: .06, b: B.BASS, n: 32 }); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.line([[Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .16]], C.violet, { w: .025 }); } const g = k.build(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); dyn.cones.push(g); };
  for (const [x, r] of [[-72, 2.7], [-62, 2.7]]) for (const [z, ry] of [[-83.3, 0], [-40.7, Math.PI]]) cone(x, 3.5, z, ry, r);
  cone(-91.3, 5, -62, Math.PI / 2, 4.5);  cone(-91.3, 2.4, -50, Math.PI / 2, 2);
  for (const [x, z] of [[-48, -48], [-48, -76], [-81, -52], [-81, -72]]) K.at(x, 0, z, 0, k => { k.collide(1.2, 1.2); for (let i = 0; i < 4; i++) k.at(0, i * 2.4, 0, i * .12, q => q.box(2.3 - i * .25, 2.3, 2.3 - i * .25, i % 2 ? C.magenta : C.violet, { b: i % 2 ? B.BASS : B.KICK })); });
  for (const x of [VOID.x0, VOID.x1]) K.line([[x, .02, -84], [x, .02, -40]], C.red, { w: .07, b: B.KICK });
  for (let i = 1; i < 9; i++) K.at(0, 0, 0, 0, k => k.d.push(...[[-78, -84, -54, -84], [-78, -40, -54, -40]].map(([a, b, c, d]) => [new THREE.Vector3(a, i * 2.2, b), new THREE.Vector3(c, i * 2.2, d), C.violet, .03, B.CHASE, i * .12, i < 4 ? .5 : 0])));
  dyn.tiles = TILES.map(t => { const k = new Kit(colliders), c = t.g ? C.cyan : C.magenta; for (const [s, w] of [[1, .07], [.6, .035]]) k.line([[-1.9 * s, 0, -3 * s], [1.9 * s, 0, -3 * s], [1.9 * s, 0, 3 * s], [-1.9 * s, 0, 3 * s]], c, { close: true, w, b: B.KICK }); k.line([[0, 0, -1.2], [.8, 0, 0], [0, 0, 1.2], [-.8, 0, 0]], c, { close: true, w: .05 }); const g = k.build(false); g.position.set(t.x, .02, t.z); scene.add(g); return g; });

  // ---- Zerune (drop) ----
  for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * Math.PI * 2, sp = Math.abs(((i + 8) % 32) - 16) % 16; K.at(Math.sin(a) * 26, 0, -138 + Math.cos(a) * 26, a, k => { const c = [C.red, C.orange, C.yellow, C.magenta][i % 4]; if (Math.abs(Math.sin(a) * 26) < (Math.cos(a) > 0 ? 4 : 11)) return; k.collide(1, .5); for (let y = 0; y < 14; y += 1) k.line([[-1.3, y * .9], [1.3, y * .9]], c, { b: B.EQ, p: sp, w: .07 }); for (const x of [-1.4, 1.4]) k.line([[x, 0], [x, 12]], c, { b: B.EQ, p: sp, w: .035 }); }); }
  for (const [r, c, bnd] of [[4, C.yellow, B.KICK], [6.5, C.orange, B.BASS], [9.5, C.red, B.KICK], [13, C.magenta, B.BASS], [17, C.violet, B.KICK], [21, C.blue, B.BASS]]) K.ring(0, .03, -138, r, c, { n: 64, b: bnd, w: .06 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.at(0, .03, -138, a, k => k.line([[0, 0, 5], [1.4, 0, 8], [0, 0, 11], [-1.4, 0, 8]], C.yellow, { close: true, b: B.CHASE, p: i / 8, w: .05 })); }
  { const k = new Kit(colliders); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.line([[Math.cos(a) * 23, .5, Math.sin(a) * 23], [Math.cos(a + .9) * 34, 60, Math.sin(a + .9) * 34]], [C.magenta, C.cyan, C.yellow][i % 3], { b: B.SNARE, w: .09 }); } dyn.beams = k.build(); dyn.beams.position.set(0, 0, -138); scene.add(dyn.beams); }
  for (let i = 0; i < 4; i++) { const k = new Kit(colliders); k.ring(0, 0, 0, 9 - i * 1.8, [C.magenta, C.yellow, C.cyan, C.white][i], { n: 6 + i * 6, w: .09, b: B.KICK }); const g = k.build(); g.position.set(0, 10 + i * 2.4, -138); scene.add(g); (dyn.halos ||= []).push(g); }

  // ---- afrofuturist monuments ----
  // The Oracles. 'moon' has tall wrapped locs, moon earrings and a glass visor. 'fan' has a headwrap, a beaded eye visor and a woven fan.
  const moon = (k, x, y, r, c, o = {}) => { k.arc(x, y, r, c, { n: 24, w: .05, b: B.BASS, ...o }); for (const [a, d, q] of [[.7, .45, .2], [2.4, .5, .13], [4.1, .35, .24], [5.3, .62, .1]]) k.arc(x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, q * r, c, { n: 9, w: .022, k: .7, ...o }); };
  const oracle = (k, main, trim, style) => {
    const M = (pts, c, o) => { k.line(pts, c, o); k.line(pts.map(p => [-p[0], p[1], p[2] || 0]), c, o); };
    k.line([[0, 1.0], [.42, 1.12], [.72, 1.5], [.86, 2.1], [.88, 2.8], [.7, 3.35], [0, 3.6], [-.7, 3.35], [-.88, 2.8], [-.86, 2.1], [-.72, 1.5], [-.42, 1.12]], main, { close: true, w: .055, b: B.KICK });
    M([[.07, 2.35], [.09, 2.12], [.24, 1.98], [0, 1.9]], main, { w: .03 });
    k.line([[-.36, 1.58], [-.12, 1.72], [0, 1.67], [.12, 1.72], [.36, 1.58], [.14, 1.4], [-.14, 1.4]], trim, { close: true, w: .045, b: B.BASS }); k.line([[-.36, 1.58], [0, 1.55], [.36, 1.58]], trim, { w: .025 });
    k.line([[0, 1.36], [0, 1.02]], C.white, { w: .03, b: B.SNARE }); // painted chin line
    for (let i = 0; i < 6; i++) k.arc(0, .95 - i * .15, .5 + i * i * .045, i % 2 ? trim : main, { sy: .22, a0: Math.PI, a1: Math.PI * 2, n: 14, w: .045, b: B.CHASE, p: i * .16 });
    if (style === 'moon') {
      // faceted glass visor
      k.line([[-.98, 2.72], [.98, 2.72], [.92, 2.36], [-.92, 2.36]], C.cyan, { close: true, w: .055, b: B.BASS }); k.line([[-.98, 2.72], [-.6, 2.36], [-.34, 2.72], [-.05, 2.36], [.22, 2.72], [.5, 2.36], [.72, 2.72], [.92, 2.36]], C.blue, { w: .035, b: B.MID }); k.line([[-.6, 2.36], [-.7, 2.72]], C.cyan, { w: .02 }).line([[.22, 2.72], [.14, 2.36]], C.cyan, { w: .02 });
      for (let i = 0; i < 15; i++) { const x = -.7 + i * .1; k.arc(x, 2.92 + .13 * Math.sin((i / 14) * Math.PI), .018, C.white, { n: 5, w: .028, b: B.CHASE, p: i / 15 }); } // dotted brow paint
      for (const q of [-1, 1]) { moon(k, q * 1.16, 1.72, .33, C.white, { w: .04 }); k.arc(q * 1.16, 1.72, .41, C.red, { n: 24, w: .05, b: B.CHASE, dp: 1 / 12 }); }
      // locs, swept up into a tall wrap, with loose ones falling at the sides
      for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1, v = []; for (let j = 0; j <= 7; j++) { const t = j / 7; v.push([u * (.92 + .5 * Math.sin(t * Math.PI * .8) - .72 * t * t) + .05 * Math.sin(j * 2.1 + i), 3.0 + .5 * (1 - u * u) * (1 - t) + t * 1.75 - .25 * u * u * t]); } k.line(v, i % 2 ? main : C.violet, { w: .04, b: i % 3 ? B.STEADY : B.CHASE, dp: .1, p: i * .13 }); if (i % 4 === 1) k.line([[v[3][0] - .08, v[3][1]], [v[3][0] + .08, v[3][1] + .05]], C.yellow, { w: .07 }); }
      for (const y of [4.72, 4.84]) k.line([[-.66, y], [0, y - .1], [.66, y]], C.yellow, { w: .055, b: B.KICK });
      for (let i = 0; i < 11; i++) { const u = i / 5 - 1, v = []; for (let j = 0; j <= 7; j++) { const t = j / 7; v.push([u * (.55 + 1.05 * Math.sin(t * 2.2)) , 4.85 + Math.sin(t * Math.PI * .86) * (1.25 - .45 * Math.abs(u))]); } k.line(v, i % 2 ? main : trim, { w: .04, b: B.CHASE, dp: .1, p: i * .17 }); }
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const x = q * (1.0 + i * .17), v = []; for (let j = 0; j <= 6; j++) v.push([x + q * .12 * Math.sin(j * .8 + i), 3.15 - j * (.24 + i * .045)]); k.line(v, i % 2 ? C.violet : main, { w: .035, b: B.WIGGLE }); k.arc(v[6][0], v[6][1] - .05, .05, C.yellow, { n: 6, w: .04 }); }
      for (const q of [-1, 1]) k.line([[q * .5, 4.6], [q * 2.5, 6.5], [q * 2.95, 6.8], [q * 2.72, 6.3], [q * .5, 4.6]], C.white, { w: .03, b: B.MID }).line([[q * .5, 4.6], [q * 2.95, 6.8]], C.white, { w: .02 }); // long feathers
    } else {
      // tall headwrap and hood
      k.line([[-.8, 3.1], [-.86, 4.15], [-.5, 4.42], [.5, 4.42], [.86, 4.15], [.8, 3.1]], C.red, { w: .06, b: B.KICK }); for (let i = 1; i < 5; i++) k.line([[-.84, 3.05 + i * .24], [0, 3.2 + i * .24], [.84, 3.05 + i * .24]], i % 2 ? C.orange : C.red, { w: .03, b: B.BASS });
      M([[.86, 4.15], [1.12, 3.5], [1.1, 2.3], [.95, 1.4], [.6, .9]], main, { w: .05 }); M([[1.12, 3.5], [1.28, 2.6], [1.2, 1.5], [.9, .8]], C.cyan, { w: .025 });
      // beaded visor with one great eye
      k.line([[-1.12, 2.86], [0, 2.98], [1.12, 2.86], [1.06, 2.3], [0, 2.18], [-1.06, 2.3]], C.white, { close: true, w: .055, b: B.KICK }); k.line([[-.5, 2.58], [0, 2.84], [.5, 2.58], [0, 2.32]], C.cyan, { close: true, w: .045, b: B.BASS }); k.arc(0, 2.58, .16, C.white, { n: 14, w: .05, b: B.SNARE }).arc(0, 2.58, .06, C.red, { n: 8, w: .05 });
      M([[.62, 2.58], [.82, 2.78], [1.02, 2.58], [.82, 2.38]], C.red, { close: true, w: .035, b: B.MID }); M([[.5, 2.58], [1.06, 2.58]], C.blue, { w: .025 }); M([[1.1, 2.6], [1.62, 2.68], [1.1, 2.5]], C.white, { w: .03 });
      for (let i = 0; i < 21; i++) for (const [y, g] of [[2.88, .1], [2.27, -.08]]) { const x = -1 + i * .1; k.arc(x, y + g * (1 - x * x), .02, [C.red, C.white, C.cyan][i % 3], { n: 4, w: .028, b: B.CHASE, p: i / 21 }); }
      // woven fan, raised beside the face
      k.at(-2.35, 1.5, .1, 0, f => { const ar = (r, c, o) => { const v = [[-r, 0]]; for (let i = 0; i <= 18; i++) { const a = Math.PI - i / 18 * Math.PI; v.push([Math.cos(a) * r, 1.15 + Math.sin(a) * r]); } v.push([r, 0]); f.line(v, c, o); }; for (let i = 0; i < 7; i++) ar(1.05 - i * .14, [C.orange, C.yellow, C.red][i % 3], { w: i ? .03 : .055, b: i ? B.CHASE : B.KICK, dp: .06, p: i * .2 }); f.line([[-1.05, 0], [1.05, 0]], C.orange, { w: .05 });
        for (let i = 0; i < 15; i++) { const a = i / 14 * Math.PI; f.line([[Math.cos(a) * .22, 1.15 + Math.sin(a) * .22], [Math.cos(a) * 1.03, 1.15 + Math.sin(a) * 1.03]], C.orange, { w: .014, k: .6 }); } for (let y = .15; y < 1.1; y += .16) for (const q of [-1, 1]) f.line([[q * .2, y], [q * 1.03, y]], C.yellow, { w: .014, k: .6 }); f.line([[-.06, .9], [-.06, -1.1], [0, -1.35], [.06, -1.1], [.06, .9]], C.yellow, { w: .035, b: B.BASS }); f.arc(0, -1.5, .14, C.yellow, { n: 10 }); });
      // robe with marbled cracks
      M([[.75, .35], [1.7, .1], [2.5, -.5]], C.orange, { w: .06, b: B.KICK }); const R = (() => { let q = 11; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), G = [];
      for (let j = 0; j < 5; j++) { G.push([]); for (let i = 0; i < 12; i++) { const u = i / 11 * 2 - 1, half = [.72, 1.7, 2.2, 2.45, 2.6][j], e = i && i < 11 ? 1 : 0; G[j].push([u * half + (R() - .5) * .26 * e, .3 - j * .27 - Math.abs(u) * .12 + (R() - .5) * .2 * e]); } }
      for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { if (i < 11 && (j === 0 || R() > .22)) k.line([G[j][i], G[j][i + 1]], R() > .25 ? C.orange : C.cyan, { w: .034, b: R() > .5 ? B.MID : B.BASS }); if (j < 4 && R() > .15) k.line([G[j][i], G[j + 1][Math.min(11, i + (R() > .6 ? 1 : 0))]], R() > .3 ? C.red : C.cyan, { w: .034, b: R() > .5 ? B.MID : B.BASS }); }
      const wr = new THREE.ShapeGeometry(new THREE.Shape([[-.6, .9], [-1.2, 1.5], [-1.28, 2.6], [-1.12, 3.5], [-.86, 4.15], [-.5, 4.42], [.5, 4.42], [.86, 4.15], [1.12, 3.5], [1.28, 2.6], [1.2, 1.5], [.6, .9]].map(p => new THREE.Vector2(...p)))); wr.translate(0, 0, -.08); k.solid(wr); const rb = new THREE.ShapeGeometry(new THREE.Shape([[-.7, .3], [-2.6, -.9], [2.6, -.9], [.7, .3]].map(p => new THREE.Vector2(...p)))); rb.translate(0, 0, -.08); k.solid(rb);
    }
  };
  // Behind the moon oracle: a disc of deep space inside a dashed gold orbit, with moons that travel round it.
  dyn.orbits = [];
  const cosmos = (x, y, z, s) => { const g = new THREE.PlaneGeometry(7, 7), m = new THREE.Mesh(g, galaxyMat); m.scale.setScalar(s); m.position.set(x, y + 3.6 * s, z - .25); scene.add(m); const mm = m.clone(); mm.position.y = -m.position.y; mm.scale.y = -s; mm.material = galaxyDim; scene.add(mm);
    const k = new Kit(colliders); for (let i = 0; i < 30; i++) k.arc(0, 0, 3.62, C.yellow, { a0: i / 30 * 6.283, a1: (i + .62) / 30 * 6.283, n: 3, w: .06, b: B.CHASE, p: i / 15 }); for (const [i, a] of [.25, 1.2, 1.95, 2.95, 4.2, 5.5].entries()) moon(k, Math.cos(a) * 3.62, Math.sin(a) * 3.62, .3 + (i % 2) * .07, C.white, { w: .04 }); for (const l of k.d) l[3] *= Math.max(1, s / 2); const o = k.build(false); o.scale.setScalar(s); o.position.set(x, y + 3.6 * s, z - .12); scene.add(o); dyn.orbits.push(o); };
  const face = [[0, 1], [.42, 1.12], [.72, 1.5], [.86, 2.1], [.88, 2.8], [.7, 3.35], [0, 3.6], [-.7, 3.35], [-.88, 2.8], [-.86, 2.1], [-.72, 1.5], [-.42, 1.12]], faceG = () => { const g = new THREE.ShapeGeometry(new THREE.Shape(face.map(p => new THREE.Vector2(...p)))); g.translate(0, 0, -.06); return g; };

  // The Striders: invented walking figures in starry arches, one either side of the last door
  const strider = (k, f) => {
    const cv = (pts, c, o = {}) => k.line(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * f, p[1], .06)), !!o.loop, 'catmullrom', .4).getPoints(pts.length * 4).map(v => [v.x, v.y, v.z]), c, o), ln = (pts, c, o) => k.line(pts.map(p => [p[0] * f, p[1], .06]), c, o), P = C.magenta, A = C.orange, Y = C.yellow;
    // arch
    const ar = [[-3, 0], [-3, 7]]; for (let i = 1; i < 16; i++) { const a = Math.PI - i / 16 * Math.PI; ar.push([Math.cos(a) * 3, 7 + Math.sin(a) * 3]); } ar.push([3, 7], [3, 0]); ln(ar, C.cyan, { w: .07, b: B.KICK }); const sh = new THREE.ShapeGeometry(new THREE.Shape(ar.map(p => new THREE.Vector2(...p)))); niches.push([sh, k.m.clone()]);
    // head: long curled snout, zigzag teeth, spiral eye
    cv([[1.0, 6.3], [1.05, 7.0], [.5, 7.5], [-.3, 7.45], [-.9, 7.05], [-1.5, 7.1], [-2.0, 7.6], [-2.45, 7.5], [-2.35, 7.0], [-1.95, 6.65], [-1.3, 6.5]], P, { w: .07, b: B.KICK }); ln([[-1.3, 6.5], [-1.15, 6.3], [-1.0, 6.5], [-.85, 6.3], [-.7, 6.5], [-.55, 6.3], [-.4, 6.48], [-.2, 6.4]], C.white, { w: .045, b: B.SNARE });
    cv([[-.2, 6.4], [-.35, 6.12], [-1.0, 6.05], [-1.6, 6.1], [-1.75, 5.8], [-1.2, 5.55], [-.3, 5.5], [.5, 5.6]], P, { w: .06, b: B.BASS }); const sp = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 11, r = .07 + i * .015; sp.push([-.25 + Math.cos(a) * r, 6.95 + Math.sin(a) * r]); } ln(sp, Y, { w: .045, b: B.CHASE, dp: .03 });
    for (const [r, c] of [[.44, P], [.3, A], [.14, Y]]) k.arc(.95 * f, 6.2, r, c, { w: .055, b: B.BASS, n: 22, z: .06 }); cv([[-1.9, 5.7], [-2.3, 5.35], [-2.0, 5.0], [-2.45, 4.6]], C.cyan, { w: .035, b: B.WIGGLE }); cv([[-1.65, 5.55], [-1.95, 5.2], [-1.7, 4.85], [-2.05, 4.4]], C.cyan, { w: .035, b: B.WIGGLE });
    // stepped crown and trailing plumes
    ln([[-.4, 7.5], [-.4, 7.85], [-.05, 7.85], [-.05, 8.2], [.3, 8.2], [.3, 8.55], [.85, 8.55], [.85, 8.2], [1.2, 8.2], [1.2, 7.85], [1.5, 7.85], [1.5, 7.3], [1.05, 7.1]], A, { w: .06, b: B.KICK }); ln([[.15, 7.65], [.15, 7.95], [.95, 7.95], [.95, 7.65], [.45, 7.65], [.45, 7.8]], P, { w: .04 }); for (let i = 0; i < 5; i++) cv([[1.5, 7.75 - i * .12], [2.1 + i * .06, 7.7 - i * .3], [2.45 - i * .02, 6.8 - i * .35], [2.15 - i * .08, 5.7 - i * .3]], i % 2 ? A : P, { w: .045, b: B.CHASE, dp: .05, p: i * .2 });
    // body, beaded collar, arms holding a tuning fork of light
    cv([[.6, 5.6], [1.25, 5.2], [1.35, 4.3], [1.1, 3.55]], P, { w: .06 }); cv([[-.75, 5.45], [-.95, 4.7], [-.7, 3.5]], P, { w: .06 }); for (const q of [0, .24]) cv([[-.8 - q * .4, 5.35 - q], [0, 4.95 - q], [1.1 + q * .4, 5.3 - q]], A, { w: .05, b: B.BASS }); for (let i = 0; i < 6; i++) k.arc((-.75 + i * .36) * f, 4.72 - .16 * Math.sin((i + .5) / 6 * Math.PI), .11, Y, { n: 9, w: .04, z: .06, b: B.CHASE, p: i / 6 });
    cv([[.9, 5.0], [.3, 4.2], [-.6, 4.0], [-1.5, 4.35]], P, { w: .06 }); cv([[.75, 4.55], [.2, 3.85], [-.6, 3.68], [-1.45, 4.0]], P, { w: .05 }); ln([[-1.1, 4.4], [-1.05, 3.75]], A, { w: .07 }); ln([[-1.25, 4.45], [-1.2, 3.8]], A, { w: .07 }); ln([[-1.65, 2.9], [-1.65, 4.6], [-1.95, 4.9], [-1.95, 6.0]], C.white, { w: .045, b: B.SNARE }); ln([[-1.65, 4.6], [-1.35, 4.9], [-1.35, 5.4]], C.white, { w: .045, b: B.SNARE });
    ln([[-.85, 3.6], [1.25, 3.6], [1.3, 3.2], [-.9, 3.2]], Y, { close: true, w: .05, b: B.KICK }); for (let i = 0; i < 5; i++) ln([[-.6 + i * .42, 3.5], [-.45 + i * .42, 3.3], [-.3 + i * .42, 3.5]], P, { w: .035 });
    // mid-stride legs with knee bands, and a tail ribbon
    for (const [x, d] of [[-.45, -.75], [.75, .75]]) { cv([[x - .42, 3.2], [x + d * .55 - .42, 2.3], [x + d * .7 - .33, 1.75]], P, { w: .06 }); cv([[x + .42, 3.2], [x + d * .5 + .4, 2.3], [x + d * .7 + .33, 1.75]], P, { w: .06 }); const kx = x + d * .7; ln([[kx - .42, 1.75], [kx + .42, 1.75], [kx + .42, 1.45], [kx - .42, 1.45]], A, { close: true, w: .05, b: B.BASS }); cv([[kx - .3, 1.45], [kx - .34, .9], [kx - .24, .35]], P, { w: .06 }); cv([[kx + .3, 1.45], [kx + .24, .9], [kx + .24, .35]], P, { w: .06 }); ln([[kx - .75, .12], [kx - .6, .35], [kx + .35, .35], [kx + .35, .12]], A, { close: true, w: .05 }); }
    cv([[1.3, 3.4], [1.9, 2.9], [2.0, 1.9], [2.5, 1.1]], A, { w: .05, b: B.WIGGLE }); cv([[1.3, 3.25], [1.7, 2.6], [1.7, 1.7], [2.2, .8]], P, { w: .05, b: B.WIGGLE });
  };
  const niches = []; K.at(-10.5, 0, -97.3, 0, k => strider(k, -1), 1.15); K.at(10.5, 0, -97.3, 0, k => strider(k, 1), 1.15); K.at(-12.5, 0, -167.3, 0, k => strider(k, -1), 1.3); K.at(12.5, 0, -167.3, 0, k => strider(k, 1), 1.3); K.at(-91.3, 0, -72, Math.PI / 2, k => strider(k, 1), .95);
  for (const [g, m] of niches) { const n = new THREE.Mesh(g, nicheMat); n.applyMatrix4(m); scene.add(n); const w = new THREE.Mesh(g, nicheDim); w.applyMatrix4(m); w.scale.y *= -1; scene.add(w); }
  dyn.oracle = (() => { const k = new Kit(colliders); oracle(k, C.magenta, C.yellow, 'moon'); k.solid(faceG()); for (const l of k.d) l[3] *= 2.4; const g = k.build(); g.scale.setScalar(4.8); g.position.set(0, .5, -167); scene.add(g); cosmos(0, .5, -167, 4.8); return g; })();
  // Sahel towers: tapering mud-brick silhouettes with rows of timber spikes, rebuilt in light
  for (const [x, z, s, c] of [[-16, -28.5, 1, C.orange], [16.5, -71, .9, C.magenta]]) K.at(x, 0, z, 0, k => {
    k.collide(1.5, 1.5); const prof = [[1.5, 0], [1.3, 3], [1.05, 6], [.8, 8.4], [.35, 9.4], [0, 10.6]];
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.line(prof.map(([r, y]) => [r * a, y, r * b]), c, { w: .05, b: B.MID }); for (const [r, y] of prof.slice(0, 5)) k.line([[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]], c, { close: true, w: .035 });
    for (let i = 0; i < 5; i++) { const y = 1.8 + i * 1.5, r = 1.5 - y * .072; for (const q of [-.55, 0, .55]) for (const f of [-1, 1]) { k.line([[q * r, y, f * r], [q * r, y + .1, f * (r + .6)]], C.yellow, { b: B.CHASE, p: i * .15, w: .05 }); k.line([[f * r, y, q * r], [f * (r + .6), y + .1, q * r]], C.yellow, { b: B.CHASE, p: i * .15, w: .05 }); } }
    const g = new THREE.CylinderGeometry(.9, 2.05, 8.8, 4); g.rotateY(Math.PI / 4); g.translate(0, 4.4, 0); k.solid(g);
  }, s);
  // Circles inside circles, after the self-similar plans of ring villages
  const ringVillage = (x, z, r, c, d) => { K.ring(x, .025, z, r, c, { n: 12 + d * 10, w: .02 + d * .008, b: d % 2 ? B.BASS : B.KICK, a0: Math.PI * .56, a1: Math.PI * 2.44 }); if (d) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + (i + 1) / 8 * Math.PI * 2; ringVillage(x + Math.cos(a) * r * .74, z - Math.sin(a) * r * .74, r * .23, d === 2 ? C.magenta : C.yellow, d - 1); } };
  ringVillage(-85, -73, 4.6, C.violet, 2); ringVillage(-85, -51, 4.6, C.violet, 2); ringVillage(-9, 0, 2.6, C.magenta, 1); ringVillage(0, -34, 3.6, C.orange, 2);

  // ---- cyberpunk dressing ----
  const cable = (a, b, sag, c = [.10, .12, .16]) => { const v = []; for (let i = 0; i <= 10; i++) { const t = i / 10; v.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); } K.line(v, c, { w: .03 }); };
  for (let i = 0; i < 15; i++) { const x = 29 + i * 3.1; cable([x, 4.6 + (i * 7 % 5) * .5, -9.1], [x + ((i * 5) % 7) - 3, 4.4 + (i * 3 % 5) * .55, 9.1], 1 + (i % 3) * .5); }
  for (const [x0, z0, x1, z1] of [[-12, -12, 12, -12], [-12, -12, -12, 12], [12, -12, 12, 12]]) for (let i = 0; i < 3; i++) cable([x0, 5.5 - i * .2, z0], [x1, 5.5 - i * .25, z1], 1.1 + i * .35);
  for (let x = -76; x < -30; x += 5) for (let i = 0; i < 2; i++) cable([x, 6.4, -15.5], [x + 3 - i * 5, 6.4, 15.5], 1.7 + i * .5);
  for (let i = 0; i < 260; i++) { const r = (k => () => (k = k * 16807 % 2147483647) / 2147483647)(i * 7919 + 13); r(); r(); const x = 27 + r() * 50, z = -9 + r() * 18; if (Math.hypot(x - 57, z) > 13.5) K.d.push([new THREE.Vector3(x, 0, z), new THREE.Vector3(x + .03, .75, z), [.35, .6, .8], .008, B.RAIN, r(), .55]); }
  // data screens: scrolling glyphs, bars and glitches
  const scr = []; const screen = (x, y, z, ry, w, h, c, s) => { const g = new THREE.PlaneGeometry(w, h); const n = 4, a = new Float32Array(n * 4), d = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a.set([...c, s], i * 4); d.set([w, h], i * 2); } g.setAttribute('aC', new THREE.BufferAttribute(a, 4)); g.setAttribute('aD', new THREE.BufferAttribute(d, 2)); g.rotateY(ry); g.translate(x, y, z); scr.push(g); const m = g.clone().scale(1, -1, 1); const ac = m.attributes.aC; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) ac.array[i * 4 + j] *= .3; scr.push(m); };
  screen(36.6, 6.9, -9.05, 0, 3, 4.6, C.cyan, 1); screen(56.9, 6.6, -9.05, 0, 2.2, 3.4, C.orange, 2); screen(63, 7.6, -9.05, 0, 2, 5, C.magenta, 3); screen(51.2, 5.2, 9.05, Math.PI, 1.8, 5, C.cyan, 4); screen(34.8, 7, 9.05, Math.PI, 3, 3, C.green, 5); screen(75.9, 5.4, 11.9, Math.PI, 2, 6, C.orange, 6); screen(74.5, 5.4, -11.9, 0, 2.4, 6, C.cyan, 7);
  screen(-85.9, 5.6, -11, Math.PI / 2, 5, 2.2, C.orange, 8); screen(-85.9, 5.6, 11, Math.PI / 2, 5, 2.2, C.green, 9); for (const [i, x] of [-32, -48, -60, -72].entries()) { screen(x, 5.3, -15.9, 0, 6, 1.8, i % 2 ? C.yellow : C.cyan, 10 + i); screen(x, 5.3, 15.9, Math.PI, 6, 1.8, i % 2 ? C.cyan : C.orange, 15 + i); }
  screen(HELLO.x, 4.2, HELLO.z, 0, 3, 4.4, C.cyan, 20); buildHello(scene, dyn, scr.splice(-2), screenMat); screen(9, 4.2, -15.9, 0, 3, 4.4, C.orange, 21); screen(-9.5, 3.6, 15.9, Math.PI, 2.4, 4.4, C.magenta, 22); screen(9.5, 3.6, 15.9, Math.PI, 2.4, 4.4, C.cyan, 23); for (const z of [-79, -45]) screen(-91.9, 5.6, z, Math.PI / 2, 5, 1.6, C.red, 24 + z);
  { const m = new THREE.Mesh(mergeGeometries(scr), screenMat); m.frustumCulled = false; scene.add(m); }

  // ---- things that move ----
  const mk = (fn, x, y, z, mirror) => { const k = new Kit(colliders); fn(k); const g = k.build(mirror); g.position.set(x, y, z); scene.add(g); return g; };
  // hub emblem: a desert-jewellery cross with five sockets
  dyn.emblem = mk(k => { for (const [s, w] of [[1, .07], [.72, .035]]) k.line([[0, 2.1], [.55, .55], [2.1, 0], [.55, -.55], [0, -2.1], [-.55, -.55], [-2.1, 0], [-.55, .55]].map(p => [p[0] * s, p[1] * s]), C.cyan, { close: true, w, b: B.BASS }); k.arc(0, 2.75, .6, C.cyan, { w: .06 }); for (const [x, y] of [[2.35, 0], [-2.35, 0], [0, -2.35]]) k.arc(x, y, .2, C.cyan, { n: 12 }); }, 0, 3.6, 0);
  dyn.sockets = STEM_IDS.map((id, i) => { const a = i / 5 * 6.283 - Math.PI / 2; return mk(k => { k.line([[0, .8, 0], [.35, .4, 0], [0, 0, 0], [-.35, .4, 0]], STEMS[id].c, { close: true, w: .07 }); k.line([[0, .8, 0], [0, .4, .35], [0, 0, 0], [0, .4, -.35]], STEMS[id].c, { close: true, w: .07 }); k.line([[0, 0], [0, -1]], STEMS[id].c, { b: B.BASS }); }, Math.cos(a) * 4.3, 1.1, Math.sin(a) * 4.3); });
  // stems on their pedestals
  const art = {
    sub: k => { for (let i = 0; i < 5; i++) k.ring(0, (i - 2) * .16, 0, .5 - Math.abs(i - 2) * .12, C.magenta, { w: .04, b: B.BASS, n: 20 }); k.arc(0, 0, .72, C.cyan, { w: .035 }); },
    perc: k => { for (const [y, r] of [[.42, .5], [.2, .58], [-.1, .5], [-.4, .22]]) k.ring(0, y, 0, r, C.yellow, { w: .04, n: 20, b: B.KICK }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, f = r => [Math.cos(a) * r, Math.sin(a) * r]; const [a1, b1] = f(.5), [a2, b2] = f(.58), [a3, b3] = f(.5), [a4, b4] = f(.22); k.line([[a1, .42, b1], [a2, .2, b2], [a3, -.1, b3], [a4, -.4, b4]], C.orange, { w: .025 }); } },
    guitar: k => { k.line([[-.1, .1], [-.32, .25], [-.42, 0], [-.3, -.2], [-.5, -.5], [-.3, -.85], [.3, -.85], [.5, -.5], [.3, -.2], [.42, 0], [.32, .25], [.1, .1]], C.orange, { close: true, w: .045, b: B.KICK }); k.line([[-.07, .1], [-.07, 1.05], [-.15, 1.4], [.15, 1.4], [.07, 1.05], [.07, .1]], C.yellow, { w: .035 }); for (const x of [-.03, .03]) k.line([[x, -.6], [x, 1.3]], C.white, { w: .012, b: B.MID }); k.arc(0, -.35, .13, C.yellow); },
    voice: k => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.at(0, -.4, 0, a, q => q.line([[0, 0, 0], [.3, .5, .28], [0, .95, .55], [-.3, .5, .28]], i % 2 ? C.green : C.cyan, { close: true, w: .035, b: B.MID })); } k.arc(0, .2, .15, C.white, { w: .05, n: 10 }); },
    growl: k => { k.line([[-.3, -.5], [-.3, .45], [-.12, .75], [.12, .75], [.3, .45], [.3, -.5]], C.violet, { close: true, w: .05 }); k.line([[0, -.5, -.3], [0, .75, 0], [0, -.5, .3]], C.violet, { w: .03 }); k.line([[-.15, -.3], [.15, -.12], [-.15, .06], [.15, .24], [0, .4]], C.orange, { w: .05, b: B.FLICKER }); for (const x of [-.2, 0, .2]) k.line([[x, -.5], [x, -.75]], C.white, { w: .025 }); },
  };
  dyn.stems = {}; for (const id of STEM_IDS) {
    const s = STEMS[id], [x, z] = s.pos; K.at(x, 0, z, 0, k => { k.ring(0, .03, 0, 1.5, s.c, { w: .05, b: B.KICK, n: 6 }); k.ring(0, .3, 0, 1, s.c, { w: .04, n: 6 }); });
    const g = mk(k => { k.at(0, 0, 0, 0, art[id], 1.25); }, x, 1.6, z); const beam = mk(k => { for (const q of [-.25, .25]) k.line([[q, .3], [q, 45]], s.c, { w: .05, b: B.BASS, k: .7 }); }, x, 0, z); dyn.stems[id] = { g, beam };
  }
  dyn.finders = Array.from({ length: FINDERS }, () => mk(k => { k.line([[0, 2.2, 0], [0, 46, 0]], C.yellow, { w: .16, b: B.STEADY }); for (const [y, q] of [[.06, 1.1], [.06, .7]]) k.ring(0, y, 0, q, C.yellow, { n: 20, w: .05, b: B.KICK }); }, 0, 0, 0, false));
  dyn.notes = NOTES.map(([x, z], i) => mk(k => { const c = [C.white, C.yellow, C.cyan][i % 3]; k.line([[-.16, -.28], [-.16, .35], [.2, .22], [.2, -.38]], c, { w: .035, b: B.STEADY }); k.arc(-.27, -.3, .12, c, { n: 8, w: .045 }); k.arc(.09, -.4, .12, c, { n: 8, w: .045 }); }, x, 1.2, z));
  dyn.lamps = LAMPS.map(([x, z]) => mk(k => { k.line([[0, .4], [.25, .1], [.2, -.3], [-.2, -.3], [-.25, .1]], C.yellow, { close: true, w: .05, b: B.FLICKER }); k.line([[0, .4], [0, .7]], C.yellow); k.arc(0, -.05, .1, C.white, { n: 8, w: .06 }); }, x, 1.4, z));
  dyn.lasers = LASERS.map(l => mk(k => { for (let i = 0; i < 7; i++) k.line([[0, .35 + i * .48, -3], [0, .35 + i * .48, 3]], C.red, { w: .05 }); }, l.x, 0, l.z));
  dyn.stoneFx = STONES.map(s => mk(k => { k.ring(0, .06, 0, 1.4, s.c, { w: .1 }); k.ring(0, .06, 0, .8, s.c, { w: .1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.line([[Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], [Math.cos(a) * 1.5, 9, Math.sin(a) * 1.5]], s.c, { w: .06 }); } }, s.x, 0, s.z));
  dyn.bell = mk(k => { k.line([[-.55, 0], [-.42, .16], [-.36, .6], [-.18, .82], [.18, .82], [.36, .6], [.42, .16], [.55, 0]], C.magenta, { close: true, w: .055, b: B.KICK }); k.ring(0, .02, 0, .55, C.magenta, { w: .04, n: 18 }); k.arc(0, -.1, .1, C.yellow, { n: 8, w: .05 }); }, TACO.x, 3.72, TACO.z);
  dyn.tacos = [0, 1, 2, 3].map(() => { const g = mk(k => { for (const z of [-.12, .12]) k.at(0, 0, z, 0, q => taco(q, .42)); }, 0, 0, 0); g.visible = false; return g; });
  // the mothership, hanging low over the motel street
  dyn.mother = mk(k => { for (const [y, r, c, w, b, n] of [[0, 13, C.cyan, .16, B.KICK, 60], [.5, 12.6, C.magenta, .1, B.STEADY, 60], [-.7, 11.4, C.cyan, .12, B.BASS, 56], [-1.1, 8, C.green, .08, B.CHASE, 48], [-1.3, 4.5, C.cyan, .1, B.BASS, 36], [-1.35, 1.6, C.white, .12, B.SNARE, 20], [1.8, 10.2, C.violet, .07, B.STEADY, 48], [3.6, 7.4, C.magenta, .07, B.MID, 40], [4.9, 4, C.violet, .07, B.MID, 30]]) k.ring(0, y, 0, r, c, { w, b, n, dp: b === B.CHASE ? 1 / 12 : 0 });
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, X = Math.cos(a), Z = Math.sin(a), L = (v, c, o) => k.line(v.map(([r, y]) => [X * r, y, Z * r]), c, o); L([[13, 0], [11.4, -.7]], C.cyan, { w: .07, b: B.CHASE, p: i / 14 }); if (i % 2) L([[12.6, .5], [10.2, 1.8], [7.4, 3.6], [4, 4.9], [0, 5.4]], i % 4 === 1 ? C.magenta : C.violet, { w: .05 }); else L([[8, -1.1], [4.5, -1.3]], C.green, { w: .05, b: B.CHASE, p: i / 7 }); }
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 1.8 + Math.sqrt(i / 46) * 9; k.ring(Math.cos(a) * r, -1, Math.sin(a) * r, .13 + (i % 3) * .05, i % 4 ? C.cyan : C.green, { n: 6, w: .08, b: B.FLICKER, p: i }); } }, 57, 17, 0);
  { const g = new THREE.SphereGeometry(1, 40, 10); g.scale(12.5, 5, 12.5); const m = new THREE.Mesh(g, MATS.metal); const lo = new THREE.Mesh(new THREE.CylinderGeometry(12.4, 11, .9, 40), m.material); m.scale.y = 1; g.translate(0, 0, 0); m.position.y = .2; lo.position.y = -.2; const cut = new THREE.Group(); cut.add(lo); dyn.mother.add(cut); }
  // balloons over the dunes
  dyn.balloons = [[-26, -48, 13, 1, [C.magenta, C.orange, C.yellow]], [25, -70, 17, 1.25, [C.cyan, C.violet, C.magenta]], [-12, -84, 22, .8, [C.yellow, C.red, C.orange]], [16, -40, 25, .7, [C.green, C.cyan, C.blue]], [31, -92, 12, .9, [C.orange, C.magenta, C.cyan]]].map(([x, z, y, s, cs]) => { const g = mk(k => { const pr = [[.35, -2.3], [1.1, -1.4], [1.85, 0], [2, .9], [1.65, 1.9], [.9, 2.55], [0, 2.75]]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.line(pr.map(([r, q]) => [Math.cos(a) * r, q, Math.sin(a) * r]), cs[i % 3], { w: .05, b: B.MID }); } for (const [j, [r, q]] of pr.slice(0, 6).entries()) k.ring(0, q, 0, r, cs[j % 3], { n: 24, w: j === 3 ? .07 : .035, b: j === 3 ? B.KICK : B.CHASE, dp: 1 / 12 }); k.at(0, -3.7, 0, 0, q => q.box(.7, .5, .7, C.yellow, { solid: false })); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.line([[a * .35, -3.2, b * .35], [a * .25, -2.3, b * .25]], C.yellow, { w: .02 }); k.line([[0, -3, 0], [0, -2.2, 0]], C.orange, { w: .12, b: B.KICK }); }, x, y, z); g.scale.setScalar(s); g.userData = { x, y, z }; return g; });
  // lightning beyond the walls; one bolt fires on each hard snare
  dyn.bolts = Array.from({ length: 9 }, (_, n) => { const R = (() => { let q = 101 + n * 77; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), a = -2.2 + n * .55, x0 = Math.sin(a) * 120, z0 = -62 - Math.cos(a) * 120; const g = mk(k => { let x = 0, y = 62; const v = [[0, y, 0]]; while (y > 4) { y -= 2 + R() * 5; x += (R() - .5) * 8; v.push([x, y, 0]); if (R() > .7) k.line([[x, y, 0], [x + (R() - .5) * 12, y - 7, 0], [x + (R() - .5) * 20, y - 12, 0]], C.cyan, { w: .35 }); } k.line(v, C.white, { w: .7, k: 1.6 }); }, x0, 0, z0); g.rotation.y = -a; g.visible = false; return g; });
  // flying saucer
  dyn.ufo = mk(k => { for (const [y, r, c] of [[0, 3.2, C.green], [.5, 2.2, C.cyan], [-.4, 1.9, C.green], [1.3, 1.1, C.cyan], [1.7, .5, C.cyan]]) k.ring(0, y, 0, r, c, { w: .06, b: B.BASS, n: 28 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, X = Math.cos(a), Z = Math.sin(a); k.line([[X * 1.9, -.4, Z * 1.9], [X * 3.2, 0, Z * 3.2], [X * 2.2, .5, Z * 2.2]], C.green, { b: B.CHASE, p: i / 12 }); k.line([[X * 1.3, -.5, Z * 1.3], [X * 2.4, -13, Z * 2.4]], C.yellow, { w: .05, b: B.CHASE, p: i / 6, k: .6 }); } }, 0, -99, 0, false); dyn.ufo.visible = false;

  scene.add(K.build());
  buildBar(scene, colliders, dyn);
  buildDispensary(scene, colliders, dyn);
  dyn.plants = buildPlants(scene, ROOMS, LINKS);
  return { scene, colliders, dyn, sky, count: K.d.length * 2 };
}
