import {PICTURES} from './pictures.js';
import * as T from 'three';
import * as S from './shaders.js';
import {makeAudio} from './audio.js';
import {localRead} from './local.js';
import {CAT_FIRST,CAT_NODES,IS_CAT,CAT_TROUBLE,catEmergency} from './cat.js';
import {makeSofa} from './sofa.js';
import {makeMushrooms} from './mushrooms.js';
import {makeTopics} from './topics.mjs';
import {cancelPiece,FIRST,WANTS_OUT,HARDSHIP,BANK} from './cancel.js';
const $=q=>document.querySelector(q),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
// The flower comes first. "Go again" brings the other body, and so does talking about it.
// ?body=mushrooms starts there.
const Q=new URLSearchParams(location.search||parent.location.search),BODIES=['flower','mushrooms'];
let kept;try{kept=sessionStorage.getItem('halcyon-body');}catch{}
let body=[Q.get('body'),kept].find(b=>BODIES.includes(b))||'flower',wantBody=body,morph=1;
const SPOKEN={mushrooms:/\b(mushrooms?|shrooms?|fung(?:i|us|al)|toadstools?|truffles?|mycelium|spores?|psilocybin|chanterelles?|shiitakes?|portobellos?)\b/gi,flower:/\b(flowers?|petals?|bouquets?|tulips?|orchids?|blossoms?|florists?)\b/gi};
// Whichever body they mention last is the one they get.
const topics=makeTopics();
function hearBody(s){topics.hear(s);const last=re=>[...s.matchAll(re)].at(-1)?.index??-1,m=last(SPOKEN.mushrooms),f=last(SPOKEN.flower);if(m!==f)wantBody=m>f?'mushrooms':'flower';}
let seed=11;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const gl=new T.WebGLRenderer({canvas:$('#gl'),antialias:false,powerPreference:'high-performance'});gl.autoClear=false;
gl.debug.onShaderError=(g,p,v,f)=>console.error('SHADER',g.getShaderInfoLog(v),g.getShaderInfoLog(f));
const cam=new T.PerspectiveCamera(35,1,.1,60);cam.position.z=11;
const U={uMush:{value:0},uSing:{value:0},uCat:{value:0},uGoat:{value:0},uBot:{value:0},uPup:{value:0},uHit:{value:0},uK:{value:0},uN:{value:0},uOpen:{value:0},uGust:{value:0},uDrift:{value:0},uFly:{value:0},uT:{value:0},uM:{value:0},uG:{value:0},uSnd:{value:0},uBlink:{value:0},uFl:{value:new T.Matrix4()},uCam:{value:cam.position}};
const mat=(v,f,u)=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:v,fragmentShader:f,uniforms:u,side:T.DoubleSide});
const scene=new T.Scene(),flowerParts=[];
// ---- plants
const up=new T.Vector3(0,0,1),V3=(x,y,z)=>new T.Vector3(x,y,z);
const inst=[];const add=(o,q,k,ph,b,s,sd,kind,tone)=>inst.push([o,q,k,ph,b,s,sd,kind,tone]);
const q0=new T.Quaternion();
for(let i=0;i<54;i++)add(V3(0,0,0),q0,Math.pow(i/53,.85),i*2.39996,0,1,R(),0,0);
for(let i=0;i<46;i++)add(V3(0,0,0),q0,R(),i*2.39996,0,1,R(),3,0);
function tubes(curves){const P=[],N=[],B=[],I=[];const K=7;
 for(const c of curves){const n=c.p.length,base=P.length/3;let nr=V3(.3,.2,1).normalize();
  for(let i=0;i<n;i++){const t=c.p[Math.min(i+1,n-1)].clone().sub(c.p[Math.max(i-1,0)]).normalize();nr.sub(t.clone().multiplyScalar(nr.dot(t))).normalize();const bi=t.clone().cross(nr);const f=i/(n-1);
   for(let j=0;j<K;j++){const a=j/K*6.28318,v=nr.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi,Math.sin(a));P.push(...c.p[i]);N.push(...v);B.push(c.b0+(c.b1-c.b0)*f,c.r*Math.pow(1-f*.93,.8));}
   if(i)for(let j=0;j<K;j++){const a=base+(i-1)*K+j,b=base+(i-1)*K+(j+1)%K;I.push(a,b,a+K,b,b+K,a+K);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aN',new T.Float32BufferAttribute(N,3));g.setAttribute('aB',new T.Float32BufferAttribute(B,2));g.setIndex(I);return g;}
function walk(p,d,len,st,wig,pull){const o=[p.clone()],q=p.clone(),h=d.clone().normalize();const w=[R()*9,R()*9,R()*9];
 for(let i=0;i<len/st;i++){h.x+=Math.sin(i*.17+w[0])*wig+(R()-.5)*wig;h.y+=Math.sin(i*.13+w[1])*wig+(R()-.5)*wig;h.z+=Math.sin(i*.15+w[2])*wig*.6;if(pull)pull(h,q);h.normalize();q.addScaledVector(h,st);o.push(q.clone());}return o;}
const vines=[],roots=[],lenses=[];
const dirQ=d=>new T.Quaternion().setFromUnitVectors(up,d.clone().normalize());
for(let i=0;i<20;i++){const side=i%2?1:-1,x=side*(1.7+R()*6),z=-3.6+R()*3.6;const b0=.18+R()*.26,b1=.72+R()*.14;
 const p=walk(V3(x,-4.2,z),V3(-side*.05,1,0),3.4+R()*4.6,.1,.035,(h,q)=>{h.y+=.012;if(Math.hypot(q.x,q.y)<2.7&&q.z>-2)h.x+=side*.05;});
 vines.push({p,b0,b1,r:.035+R()*.035});
 const bl=(pt,dr,b,s)=>{const t=R();s*=.45+R()*.85;lenses.push([pt,s,R()]);const n=6+(R()*7|0),f=dr.clone().multiplyScalar(1.0).add(V3((R()-.5)*1.6,(R()-.5)*1.1,.35+R()*.6)),q=dirQ(f);for(let k=0;k<n;k++)add(pt,q,k/n,k*2.39996,b,s,R(),1,t);};
 bl(p.at(-1),p.at(-1).clone().sub(p.at(-4)),b1-.05,.8+R()*.8);
 for(let j=8;j<p.length-4;j+=5+(R()*5|0)){const f=j/p.length,b=b0+(b1-b0)*f,t=p[j+1].clone().sub(p[j]).normalize(),s=R()<.5?-1:1;
  if(R()<.8)add(p[j],dirQ(t.clone().add(V3(s*1.1,.2,R()*.9))),0,R()*6.28,b,.55+R()*.6,R(),2,0);
  else{const c=walk(p[j],t.clone().add(V3(s*.9,.1,.3)),.7+R()*1.2,.07,.05);vines.push({p:c,b0:b,b1:Math.min(b+.18,.88),r:.018});bl(c.at(-1),c.at(-1).clone().sub(c.at(-3)),Math.min(b+.15,.8),.45+R()*.55);}}}
function root(p,d,len,r,b0,b1,dep){const w=walk(p,d,len,.075,.085,(h,q)=>{h.y-=.012;if(q.z>.5)h.z-=.12;if(q.z>.2&&Math.hypot(q.x,q.y-.38)<1.1){h.x+=Math.sign(q.x)*.2;h.z-=.15;}});roots.push({p:w,b0,b1,r});if(dep<3){const n=dep?2:4;for(let k=0;k<n;k++){const j=Math.floor(w.length*(.2+.7*R())),f=j/w.length,t=w[Math.min(j+1,w.length-1)].clone().sub(w[Math.max(j-1,0)]).normalize();root(w[j],t.add(V3(R()-.5,R()-.7,(R()-.4)*.8).multiplyScalar(1.6)),len*(.3+.3*R()),r*(1-f*.8)*.6,b0+(b1-b0)*f,Math.min(1,b1+.08),dep+1);}}}
for(let i=0;i<17;i++){const a=i/17*6.283+R()*.3;root(V3(Math.cos(a)*.5,.35+Math.sin(a)*.5,-1.1-R()*.8),V3(Math.cos(a),Math.sin(a),(R()-.35)*.5),3.5+R()*3.5,.10+R()*.08,.03+R()*.12,.75,0);}
for(let i=0;i<9;i++)root(V3(-7+i*1.75+R(),4.3,-1.5+R()*2.6),V3((R()-.5)*.7,-1,0),1.6+R()*2.4,.05+R()*.05,.2+R()*.2,.85,1);
{const pl=new T.PlaneGeometry(2,1,12,34);pl.translate(0,.5,0);const g=new T.InstancedBufferGeometry();g.index=pl.index;g.setAttribute('position',pl.attributes.position);
 const O=[],Qs=[],P=[],Ss=[];for(const[o,q,k,ph,b,s,sd,kd,t]of inst){O.push(...o);Qs.push(q.x,q.y,q.z,q.w);P.push(k,ph,b,s);Ss.push(sd,kd,t);}
 const at=(n,a,c)=>g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(a),c));at('aO',O,3);at('aQ',Qs,4);at('aP',P,4);at('aS',Ss,3);g.instanceCount=inst.length;
 const m=new T.Mesh(g,mat(S.petalV,S.petalF,U));m.frustumCulled=false;scene.add(m);flowerParts.push(m);}
const choir=makeMushrooms(scene,mat,U);
function setBody(b){body=b;choir.visible=b==='mushrooms';for(const m of flowerParts)m.visible=b==='flower';}
const uv={...U,uRoot:{value:0},uG:{value:0}},ur={...U,uRoot:{value:1},uG:{value:0}};
const mv=new T.Mesh(tubes(vines),mat(S.tubeV,S.tubeF,uv)),mr=new T.Mesh(tubes(roots),mat(S.tubeV,S.tubeF,ur));mv.frustumCulled=mr.frustumCulled=false;scene.add(mv,mr);flowerParts.push(mv);
{const z=mr.geometry.attributes.position.array;let a=-99;for(let i=2;i<z.length;i+=3)a=Math.max(a,z[i]);window.__rootZ=a;window.__tris=(mr.geometry.index.count+mv.geometry.index.count)/3+inst.length*816;}
const uPt={value:V3(0,0,0)},uAim={value:V3(0,0,5)},uPx={value:2};
{const pl=new T.PlaneGeometry(2,1,1,9);pl.translate(0,.5,0);const g=new T.InstancedBufferGeometry();g.index=pl.index;g.setAttribute('position',pl.attributes.position);
 const a=[],b=[],c=[];const blade=(x,z,h,lean,w,s,bi,at=-1,ph=0)=>{a.push(x,-3.35-R()*.0,z,h);b.push(lean,w,s,bi);c.push(at,ph);};
 // Low in the middle, tall at the sides, so the flower stays clear.
 const tall=(x,z)=>{const e=Math.min(1,Math.abs(x)/5.2);return (.95+2.0*e*e)*(z<-1?1.12:1);};
 const clump=[];for(let i=0;i<74;i++)clump.push([(R()-.5)*17,-4.4+R()*5.4,.6+R()*.75,.25+R()*.55]);
 for(let i=0;i<3400;i++){const k=clump[R()*clump.length|0],x=k[0]+(R()+R()-1)*k[3]*1.7,z=k[1]+(R()-.5)*.5;
  blade(x,z,tall(x,z)*k[2]*(.55+R()*.75),(x-k[0])*.42+(R()-.5)*.55,.015+R()*.022,R(),.10+R()*.34+Math.abs(x)*.012);}
 for(let i=0;i<30;i++){const sd=i%2?1:-1,x=sd*(3.1+R()*4.6),z=-3.4+R()*3.6,h=2.7+R()*1.9,l=(R()-.4)*.5*sd,s=R(),bi=.28+R()*.25;blade(x,z,h,l,.014,s,bi);
  for(let k=0;k<95;k++)blade(x,z,h,l,.01,s,bi,.62+.38*Math.pow(R(),.85),R()*6.28);}
 // Blades close to the lens, only at the edges, for depth of field to soften.
 for(let i=0;i<120;i++){const sd=i%2?1:-1,z=3.4+R()*2.2,hw=(11-z)*.315*1.5;blade(sd*(hw*(.74+R()*.42)),z,2.5+R()*1.5,-sd*(R()*.35-.05),.016+R()*.022,R(),.3+R()*.3);}
 const at=(n,d,k)=>g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(d),k));at('aA',a,4);at('aB',b,4);at('aC',c,2);g.instanceCount=a.length/4;
 const m=new T.Mesh(g,mat(S.grassV,S.grassF,{...U,uPt}));m.frustumCulled=false;scene.add(m);}
{const sp=new T.SphereGeometry(1,20,14),g=new T.InstancedBufferGeometry();g.index=sp.index;g.setAttribute('position',sp.attributes.position);
 g.setAttribute('aO',new T.InstancedBufferAttribute(new Float32Array(lenses.flatMap(l=>[...l[0]])),3));g.setAttribute('aS',new T.InstancedBufferAttribute(new Float32Array(lenses.flatMap(l=>[l[1]+.35,l[2]])),2));g.instanceCount=lenses.length;
 const m=new T.Mesh(g,mat(S.lensV,S.lensF,{...U,uAim}));m.frustumCulled=false;flowerParts.push(m);scene.add(m);
 const q=[];for(let i=0;i<420;i++)q.push((R()-.5)*15,(R()-.5)*8,-3+R()*6,R());const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(420*3),3));pg.setAttribute('aP',new T.Float32BufferAttribute(q,4));
 const pm=mat(S.moteV,S.moteF,{...U,uPx});pm.transparent=true;pm.blending=T.CustomBlending;pm.blendSrc=T.SrcAlphaFactor;pm.blendDst=T.OneMinusSrcAlphaFactor;pm.blendSrcAlpha=T.ZeroFactor;pm.blendDstAlpha=T.OneFactor;pm.depthWrite=false;const pts=new T.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);}
const uNear={value:0},uLook={value:V3(0,0,1)},uBorn={value:0};
const eye=new T.Mesh(new T.SphereGeometry(.4,64,48),mat(S.eyeV,S.eyeF,{...U,uLook,uBorn,uNear}));scene.add(eye);
// Corporate: the flower takes calls.
const head=new T.Group();{const hm=c=>mat(S.headV,S.headF,{uCam:U.uCam,uCol:{value:V3(...c)}}),wh=hm([.93,.95,.98]),bk=hm([.10,.13,.20]),bl=hm([.0,.42,.90]);const put=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);head.add(o);return o;};
 put(new T.TorusGeometry(.60,.045,16,60,Math.PI),wh,0,0,.30);
 for(const s of [-1,1]){const c=put(new T.CylinderGeometry(.17,.17,.13,40),bk,s*.60,-.03,.30);c.rotation.z=Math.PI/2;const d=put(new T.CylinderGeometry(.12,.12,.15,40),bl,s*.63,-.03,.30);d.rotation.z=Math.PI/2;}
 const cv=new T.CatmullRomCurve3([V3(-.60,-.12,.32),V3(-.56,-.42,.48),V3(-.34,-.60,.60),V3(-.08,-.62,.66)]);put(new T.TubeGeometry(cv,30,.022,10),wh,0,0,0);put(new T.SphereGeometry(.075,24,16),bk,-.04,-.62,.67).scale.set(1.5,1,1);}
head.visible=false;scene.add(head);
// ---- passes
const qs=new T.Scene(),qc=new T.Camera(),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const pass=(frag,u)=>{const m=mat(S.quadV,frag,Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])));m.depthTest=m.depthWrite=false;return(target,set={})=>{for(const k in set)m.uniforms[k].value=set[k];qm.material=m;gl.setRenderTarget(target);gl.render(qs,qc);}};
const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,...o});
const v2=()=>new T.Vector2();
const pAdv=pass(S.adv,{uV:null,uS:null,uPx:v2(),uDt:0,uDis:1}),pF=pass(S.force,{uV:null,uP:new T.Vector4(),uD:v2(),uA:1,uT:0,uM:0}),pDiv=pass(S.div,{uV:null,uPx:v2()}),pJ=pass(S.jac,{uP:null,uD:null,uPx:v2()}),pG=pass(S.grad,{uP:null,uV:null,uPx:v2()}),pI=pass(S.ink,{uTx:null,uTi:0,uFo:0,uS:null,uP:new T.Vector4(),uA:1,uT:0,uM:0,uG:0}),pBg=pass(S.bg,{uMush:0,uK:0,uZ:1,uFar:16,uN:0,uS:null,uT:0,uM:0,uR:0,uA:1,uC:v2()}),pBl=pass(S.blur,{uS:null,uD:v2(),uTh:0}),pFin=pass(S.fin,{uClaw:Array.from({length:8},()=>new T.Vector4()),uClawB:Array.from({length:8},()=>new T.Vector4()),uTrip:0,uPic:null,uOrb:Array.from({length:7},()=>new T.Vector4()),uOrbB:Array.from({length:7},()=>new T.Vector4()),uRow:v2(),uHit:0,uRage:0,uK:0,uFocus:11,uN:0,uTx:null,uTb:null,uTw:V3(-1,0,1),uBot:0,uS:null,uB:null,uT:0,uM:0,uR:0,uA:1,uSnd:0,uRes:v2()});
const calmMotion=matchMedia('(prefers-reduced-motion: reduce)');let camD=11,camZ=0;let W,H,A,main,b1,b2,vel,dye,pr,dv,px=v2(),scale=Math.min(devicePixelRatio,1.5);
function size(){const again=W3.p>=0&&W3.line;W=innerWidth;H=innerHeight;A=W/H;gl.setPixelRatio(scale);gl.setSize(W,H,false);const w=W*scale|0,h=H*scale|0;
 [main,b1,b2].forEach(x=>x?.dispose());main=rt(w,h,{depthBuffer:true,samples:4});b1=rt(w>>2,h>>2);b2=rt(w>>2,h>>2);
 if(!vel){const sh=144,sw=Math.round(sh*A);px.set(1/sw,1/sh);vel=[rt(sw,sh),rt(sw,sh)];pr=[rt(sw,sh),rt(sw,sh)];dv=rt(sw,sh);dye=[rt(sw*3,sh*3),rt(sw*3,sh*3)];}
 cam.aspect=A;camD=A<1?11/Math.max(A,.55)*.8:11;cam.position.z=camD+camZ;cam.updateProjectionMatrix();if(again){const{p,o}=W3;letter(W3.line);W3.p=p;W3.o=o;}}

// ---- state
const Log={msg:0,cancel:0,leave:0,px:0},born=performance.now();
const ptr={x:.5,y:.5,dx:0,dy:0,sp:0},M={v:0,t:.5,base:.5,nudge:0,lock:false,mode:'auto',corp:false},POSE={open:0,push:0,swell:0,pup:0,stare:0},G={open:0,gust:0,still:0,flood:0,watch:0,hold:0};let started=0,t0=0,time=0,audio=null,from=V3(0,0,0),fromS=.05,blinkAt=9,lastMove=0;
addEventListener('pointermove',e=>{if(lastMove)Log.px+=Math.hypot(e.clientX-ptr.x*W,e.clientY-(1-ptr.y)*H);const x=e.clientX/W,y=1-e.clientY/H;ptr.dx+=x-ptr.x;ptr.dy+=y-ptr.y;ptr.sp+=Math.hypot((x-ptr.x)*A,y-ptr.y);ptr.x=x;ptr.y=y;lastMove=performance.now();});
document.documentElement.addEventListener('pointerleave',()=>{if(started){Log.leave++;if(!M.lock)gesture('watch');}});
const tc=document.createElement('canvas'),tx=tc.getContext('2d');tc.width=tc.height=2;let ttex=new T.CanvasTexture(tc),tb=null;const W3={p:-1,o:0,span:1,line:'',next:null};
const isCorp=()=>!M.lock&&(M.mode==='corp'||M.mode==='auto'&&M.corp);
function letter(line){W3.line=line;const w=W*scale|0,h=H*scale|0;tc.width=w;tc.height=h;tx.fillStyle='#000';tx.fillRect(0,0,w,h);
 tx.textBaseline='alphabetic';const wrap=mx=>{const o=[];let c='';for(const wd of line.split(' ')){const t=c?c+' '+wd:wd;if(tx.measureText(t).width>mx&&c){o.push(c);c=wd;}else c=t;}o.push(c);return o;};
 // The headline must end above the result labels, which start at 31vh, so it shrinks until it does.
 const pill=$('#query'),top0=Math.max(h*.115,pill.textContent?(pill.getBoundingClientRect().bottom+10)*scale:0),floor=h*(A<1?.34:.295),cp=isCorp();let fs=Math.max(38,Math.min(W*.066,H*.125,112))*scale,rows;
 for(;;fs*=.95){tx.font=cp?`bold ${fs*.9}px "Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif`:`${fs}px Didot,"Bodoni 72","Bodoni MT",Georgia,serif`;rows=wrap(w*.8);const wide=Math.max(...rows.map(r=>tx.measureText(r).width));if((top0+fs*(.55+(rows.length-1)*1.08+.28)<=floor&&wide<=w*.9)||fs<20*scale)break;}
 for(let q=w*.8;q>w*.3;q-=w*.02){const o=wrap(q);if(o.length>rows.length)break;rows=o;}
 const n=line.length;let k=0;const y0=top0+fs*.55;
 rows.forEach((row,ri)=>{const x0=(w-tx.measureText(row).width)/2,y=y0+ri*fs*1.08;
  for(let i=0;i<row.length;i++,k++){const a=x0+tx.measureText(row.slice(0,i)).width,b=x0+tx.measureText(row.slice(0,i+1)).width,B=Math.round((k+1)/(n+1)*255);
   const g=tx.createLinearGradient(a,0,b,0);g.addColorStop(0,`rgb(0,0,${B})`);g.addColorStop(1,`rgb(0,255,${B})`);tx.fillStyle=g;tx.fillRect(a,y-fs*1.05,b-a+1,fs*1.08+fs*.4);}
 });
 // Letters go on after every row's background, or each row cuts the tails off the one above.
 tx.globalCompositeOperation='lighter';tx.fillStyle='#f00';rows.forEach((row,ri)=>{const x=(w-tx.measureText(row).width)/2,y=y0+ri*fs*1.08;tx.fillText(row,x,y);
  // Didot's hairlines vanish at phone sizes.
  if(A<1&&!cp){tx.strokeStyle='#f00';tx.lineWidth=fs*.018;tx.strokeText(row,x,y);}});tx.globalCompositeOperation='source-over';
 ttex.dispose();ttex=new T.CanvasTexture(tc);ttex.generateMipmaps=false;ttex.minFilter=T.LinearFilter;
 tb?.forEach(x=>x.dispose());tb=[rt(w>>2,h>>2),rt(w>>2,h>>2)];for(const z of [1,1.8]){pBl(tb[0],{uS:z===1?ttex:tb[1].texture,uD:new T.Vector2(z/tb[0].width,0)});pBl(tb[1],{uS:tb[0].texture,uD:new T.Vector2(0,z/tb[0].height)});}
 W3.row=[1-y0/h,fs*1.08/h];W3.end=(y0+(rows.length-1)*fs*1.08+fs*.28)/h;W3.rows=rows;W3.p=0;W3.o=0;W3.span=Math.min(2.8,.075*n+.4);}
// The scene draws the words; the hidden element carries them for screen readers.
function say(s){$('#say').textContent=s;if(W3.p<0)letter(s);else{W3.next=s;W3.p=Math.max(W3.p,W3.span+6);}}
function wordsTick(dt){if(W3.p<0)return;W3.p+=dt;if(W3.p>W3.span+(Game.gift&&!W3.next?14:6)){ // the last line stays longer
 W3.o+=dt/(exit?1:W3.next?1.3:2.6);if(W3.o>=1){W3.p=-1;W3.o=0;if(W3.next){const s=W3.next;W3.next=null;letter(s);}}}}
size();addEventListener('resize',size);
const look=V3(0,0,1),tmp=V3(),e1=new T.Euler();let prev=performance.now(),slow=0,frames=0,ut=0,swell=0,piece=null,hitAmt=0,rage=0,shake=0,Kv=0;
// Leaving runs the takeover backwards, so the eye lands as the dot on the clean page.
let exit=null;const age=()=>exit?exit.from*(1-exit.p):time-t0;
function step(dt){
 time+=dt;if(exit){exit.t+=dt;exit.p=ease(exit.t/exit.len);}const el=age(),sp=ptr.sp/dt;
 if(el>20&&!noticed&&!piece&&!M.lock&&W3.p<0&&!G.hold&&(!Game.round||Game.gift)&&!$('#after input').value){quiet=sp>.04?0:quiet+dt;if(quiet>6){noticed=true;gesture('watch');say('There you are.');}}ptr.sp=0;
 // The reading sets the mood. The cursor may only lean on it, by .15 either way.
 // Fast movement unsettles it, slow movement soothes it, and stillness lets go.
 M.nudge=clamp(sp>1.1?M.nudge+Math.min(.5,(sp-1.1)*.2)*dt:sp>.04&&sp<.6?M.nudge-.04*dt:M.nudge*Math.exp(-dt*.25),-.15,.15);
 M.t=M.lock||exit?0:M.mode==='auto'||M.mode==='corp'?clamp(M.base+M.nudge):+M.mode;
 if(exit)M.v=Math.max(0,M.v-dt*.42);else if(el>2.5)M.v+=clamp(M.t-M.v,-dt*.16,dt*.16);
 const wantK=!exit&&!M.lock&&el>2.5&&(M.mode==='corp'||M.mode==='auto'&&M.corp)?1:0;Kv+=clamp(wantK-Kv,-dt*.7,dt*.7);const K=ease(Kv),un=1-ease(Kv*1.6-.6);U.uK.value=K;
 if(body!==wantBody){morph-=dt/1.7;if(morph<=0){morph=0;setBody(wantBody);}}else morph=Math.min(1,morph+dt/4.5);U.uMush.value+=clamp((wantBody==='mushrooms'?1:0)-U.uMush.value,-dt/2.6,dt/2.6);
 const nn=ease(M.v*2)*un,m=ease(M.v*2-1)*un,g=clamp(el/12)*morph,reveal=ease((el-1)/6);
 for(const k of ['open','gust','flood','watch','still'])G[k]*=Math.exp(-dt*(k==='flood'?1.1:.55));
 const inhale=G.hold?-.55:0;U.uOpen.value+=(G.open+inhale+POSE.open-U.uOpen.value)*Math.min(1,dt*2.6);U.uGust.value+=(G.gust-U.uGust.value)*Math.min(1,dt*2);
 ut+=dt*(1-.93*clamp(G.still*1.6));U.uFly.value+=dt*(.42-.3*nn*(1-m)+.35*m);U.uDrift.value+=dt*(K>.02?-2.4*K:m>.02?-1.6*m:1-nn)*3;
 gameTick(dt);clawTick(dt);topicTick(dt,un);sofaTick(dt);
 {const talking=W3.p>=0&&W3.o<=0&&W3.p<W3.span+1.2?1:0;U.uSing.value+=(talking-U.uSing.value)*(1-Math.exp(-dt*(talking?3:1.2)));}
 swell+=(POSE.swell-swell)*Math.min(1,dt*7);hitAmt*=Math.exp(-dt*7);U.uHit.value=hitAmt;shake*=Math.exp(-dt*5);rage+=(POSE.swell-rage)*Math.min(1,dt*3);audio?.play?.(wantBody);audio?.tension?.(POSE.swell);piece?.tick();
 U.uT.value=ut;U.uN.value=nn;U.uM.value=m;U.uG.value=g;uv.uG.value=g*(1-.35*m);ur.uG.value=m*1.1*ease((el-3)/5);U.uSnd.value=audio?.tick?audio.tick(m,nn,K):0;
 if(time>blinkAt){const b=(time-blinkAt)/1.1;U.uBlink.value=Math.sin(clamp(b)*3.1416);if(b>1){blinkAt=time+4+Math.random()*8;}}
 const mv_=ease((el-.6)/6.5),sc=T.MathUtils.lerp(fromS,A<1?.8:1,ease((el-.4)/7))*(1+.12*m-.20*nn*(1-m)+.22*swell);
 tmp.copy(from).lerp(V3(0,.38+(A<1?.12:.50)*ease(sofa.show),calmMotion.matches?0:.32*Math.sin(ut*.37)*ease((el-5)/5)),mv_);const lx=(ptr.x-.5)*2,ly=(ptr.y-.5)*2;
 {const hh=Math.tan(17.5*Math.PI/180)*cam.position.z,near=performance.now()-lastMove<2500?1:0;uPx.value=scale*1.3;uAim.value.set(lx*hh*A,ly*hh,3.2);uPt.value.x+=(lx*hh*A-uPt.value.x)*Math.min(1,dt*4);uPt.value.y+=(ly*hh-uPt.value.y)*Math.min(1,dt*4);uPt.value.z+=(near-uPt.value.z)*Math.min(1,dt*1.5);}
 look.lerp((POSE.stare?V3(0,0,1):G.hold?V3(0,-.62,1):V3(lx*A*.62,ly*.62-.1,1.15)).normalize(),1-Math.exp(-dt*(1.6-.7*nn*(1-m)+5*m+6*G.watch)));uLook.value.copy(look);
 e1.set(-look.y*.28-.12*(1-m)*mv_,look.x*.32,time*.018);U.uFl.value.compose(tmp,new T.Quaternion().setFromEuler(e1),V3(sc,sc,sc));
 eye.position.copy(tmp);eye.scale.setScalar(sc*(1+.05*Math.sin(time*2.4)*(1-mv_)));uBorn.value=ease((el-1)/3.5);
 head.visible=K>.35;head.position.copy(tmp);const pop=ease((K-.35)/.5);head.scale.setScalar(sc*1.12*(pop+.18*Math.sin(pop*3.1416)));head.rotation.set(-look.y*.35,look.x*.45,.05*Math.sin(ut*1.7));
 cam.position.x+=(lx*.35-cam.position.x)*dt;cam.position.y+=(ly*.2-cam.position.y)*dt; {// The dot must line up with the chat at the start, so the camera only begins to travel once the bloom is under way.
  const mid=nn*(1-m),on=ease((el-1.5)/7),want=calmMotion.matches||exit?0:on*(.75*Math.sin(ut*.21)+.35*Math.sin(ut*.083+1)+.55*mid-.95*m-2.3*G.watch+.9*Math.max(G.open,0)-.7*G.flood-(G.hold?.7:0)-POSE.push);
  camZ+=(want-camZ)*(1-Math.exp(-dt*(exit?3:G.watch>.3||POSE.push?2.2:.9)));if(exit){const f=Math.exp(-dt*3);cam.position.x*=f;cam.position.y*=f;}cam.position.z=camD+camZ;}
 cam.lookAt(0,0,0);if(shake>.002&&!calmMotion.matches){cam.rotateZ(shake*.030*Math.sin(time*61));cam.rotateX(shake*.016*Math.sin(time*47+1));cam.rotateY(shake*.016*Math.sin(time*53+2));}cam.updateMatrixWorld();
 const c=tmp.clone().project(cam),P=new T.Vector4(ptr.x,ptr.y,clamp(Math.hypot(ptr.dx,ptr.dy)*40),0),sw=()=>vel.reverse(),dn=Math.min(dt,.033)*60;
 pAdv(vel[1],{uV:vel[0].texture,uS:vel[0].texture,uPx:px,uDt:dn*.35,uDis:.985});sw();
 pF(vel[1],{uV:vel[0].texture,uP:P,uD:new T.Vector2(ptr.dx*260,ptr.dy*260),uA:A,uT:ut,uM:m});sw();ptr.dx=ptr.dy=0;
 pDiv(dv,{uV:vel[0].texture,uPx:px});for(let i=0;i<14;i++){pJ(pr[1],{uP:pr[0].texture,uD:dv.texture,uPx:px});pr.reverse();}
 pG(vel[1],{uP:pr[0].texture,uV:vel[0].texture,uPx:px});sw();
 pAdv(dye[1],{uV:vel[0].texture,uS:dye[0].texture,uPx:px,uDt:dn*.35,uDis:exit?.94:.9955});dye.reverse();
 wordsTick(dt);pI(dye[1],{uTx:ttex,uTi:W3.p<0?0:W3.o>0?.05*(1-W3.o):.0,uFo:G.flood,uS:dye[0].texture,uP:P,uA:A,uT:ut,uM:m,uG:reveal});dye.reverse();
}
let wasCorp=false;
function placeSeeds(){const v=tmp.clone().project(cam),e=$('#seeds'),r=.4*eye.scale.x*H/(2*Math.tan(17.5*Math.PI/180)*(cam.position.z-tmp.z));e.style.transform=`translate(${(v.x*.5+.5)*W}px,${(-v.y*.5+.5)*H}px)`;e.style.setProperty('--r',Math.max(70,Math.min(r*2.1,170))+'px');uNear.value+=((e.classList.contains('open')?1:0)-uNear.value)*.08;}
function draw(){placeSeeds();if(isCorp()!==wasCorp){wasCorp=!wasCorp;if(W3.p>=0&&W3.line){const{p,o,next}=W3;letter(W3.line);W3.p=p;W3.o=o;W3.next=next;}}const m=U.uM.value,rv=ease((age()-1)/6),c=tmp.clone().project(cam);
 gl.setRenderTarget(main);gl.clear();pBg(main,{uMush:U.uMush.value,uK:U.uK.value,uZ:1+(cam.position.z-camD)*.028,uN:U.uN.value,uS:dye[0].texture,uT:ut,uM:m,uR:rv,uA:A,uC:new T.Vector2(c.x*.5+.5,c.y*.5+.5)});gl.setRenderTarget(main);gl.render(scene,cam);
 const d=(x,y)=>new T.Vector2(x/b1.width,y/b1.height);pBl(b1,{uS:main.texture,uD:d(1,0)});pBl(b2,{uS:b1.texture,uD:d(0,1)});pBl(b1,{uS:b2.texture,uD:d(2.4,0)});pBl(b2,{uS:b1.texture,uD:d(0,2.4)});
 pFin(null,{uClaw,uClawB,uTrip:Game.trip,uPic:pics,uOrb,uOrbB,uRow:new T.Vector2(...(W3.row||[0,1])),uHit:U.uHit.value,uRage:rage,uK:U.uK.value,uFocus:cam.position.z-tmp.z,uN:U.uN.value,uTx:ttex,uTb:tb?tb[1].texture:ttex,uTw:V3(W3.p,W3.o,W3.span),uBot:U.uBot.value,uS:main.texture,uB:b2.texture,uT:ut,uM:m,uR:rv,uA:A,uSnd:U.uSnd.value,uRes:new T.Vector2(W*scale,H*scale)});sofa.draw(gl,W,H,calmMotion.matches);
 const k=U.uN.value>.45;const fo=$('#file');fo.style.opacity=M.lock||A<1&&W3.p>=0?0:ease((m-.6)/.3);if(m>.6&&(draw.n=(draw.n||0)+1)%12===0){const s=(performance.now()-born)/1000|0;fo.textContent=[['Observed',`${s/60|0}:${String(s%60).padStart(2,'0')}`],['Messages',Log.msg],['Requests to cancel',Log.cancel],['Granted',0],['Attempts to leave',Log.leave],['Cursor travel',`${Math.round(Log.px).toLocaleString('en-US')} px`]].map(a=>a.join('  ')).join('\n');}{const cl=$('#after').classList,cp=U.uK.value>.5;cl.toggle('corp',cp);cl.toggle('w-dark',!cp&&m>.4);cl.toggle('w-neutral',!cp&&m<=.4&&U.uN.value>.45);}$('#after').style.setProperty('--veil',U.uK.value>.5?'255,255,255':m>.4?'12,3,6':U.uN.value>.45?'38,39,52':'232,241,238');$('#after').style.setProperty('--ink',U.uK.value>.5?'#0b2f66':k?(m>.4?'#eadfd6':'#f6f3f7'):'#26343a');}
function loop(n){const raw=(n-prev)/1000;prev=n;if(!window.__hold){step(clamp(raw,.001,.05));draw();if(++frames>90&&raw>.026&&raw<.2)slow++;else slow=Math.max(0,slow-.5);if(slow>50&&scale>.7){scale*=.8;slow=0;size();}}requestAnimationFrame(loop);}
async function wake(dot,then=()=>say('There you are.'),ms=9500){if(started)return;started=1;
 const r=dot?.getBoundingClientRect(),cx=r?r.x+r.width/2:W/2,cy=r?r.y+r.height/2:H/2,hh=Math.tan(17.5*Math.PI/180)*cam.position.z;
 from.set((cx/W*2-1)*hh*A,-(cy/H*2-1)*hh,0);fromS=(7/(H/2)*hh)/.4;t0=time;prev=performance.now();setBody(wantBody);U.uMush.value=body==='mushrooms'?1:0;gl.compile(scene,cam);$('#gl').style.visibility='visible';if(dot)dot.style.visibility='hidden';$('#chat').classList.add('gone');
 requestAnimationFrame(loop);setTimeout(()=>{$('#after').classList.add('on');if(!M.lock)then();},ms);}
window.__w={get sofa(){return sofa},get Game(){return Game},piece:()=>piece?.here(),POSE,camZ:()=>camZ,say,W3,wake,step,draw,M,U,get scale(){return scale},setM(v){M.mode=String(v);if(v!=='corp')M.t=M.v=v;},G,apply:r=>apply(r)};
// ---- the game: take three bubbles, and they become one thing
const VISIONS=['door','moon','stairs','fish','key','chair','ticket','cup','house','flame','clock','boat'],NS='http://www.w3.org/2000/svg';
const Game={id:0,round:0,orbs:[],kept:[],gift:null,trip:0,dose:0,t:0,held:null};
const tell=s=>{const e=$('#tell');if(e.textContent!==s)e.textContent=s;};
const RULE=['','1 of 3. Which one is yours?','2 of 3. What comes with it?','3 of 3. What do you give for it?'];
// The sentence the three bubbles build. It is the thread through the game, so it stays up from the first take to the end.
function thread(){const e=$('#query');e.replaceChildren();Game.kept.forEach((k,i)=>{const w=document.createElement('span'),t=k.f.adds||k.f.title;w.textContent=(i?', ':'')+(i?t:t.charAt(0).toUpperCase()+t.slice(1))+(i===2?'.':'');e.append(w);});}
function clearFindings(){small();Game.id++;for(const o of Game.orbs)o.b?.remove();Object.assign(Game,{round:0,orbs:[],kept:[],gift:null,held:null,dose:0});audio?.hold?.(0);$('#found').replaceChildren();$('#query').textContent='';$('#made').hidden=true;$('#after').classList.remove('playing','given');tell('');document.querySelectorAll('#tray i').forEach(x=>x.className='');}
const orbR=()=>Math.min(.108*H,.165*W);
function slot(o){const n=o.of,i=o.i,t=Game.t,wide=A>1,move=calmMotion.matches?0:Game.round;let x,y;
 if(n>=4)[x,y]=wide?[[.135,.50],[.315,.705],[.685,.705],[.865,.50]][i]:[[.21,.45],[.79,.45],[.24,.66],[.76,.66]][i];
 else if(n===3)[x,y]=wide?[[.17,.55],[.70,.70],[.86,.46]][i]:[[.22,.44],[.78,.47],[.5,.68]][i];
 else [x,y]=wide?[[.20,.56],[.80,.56]][i]:[[.23,.60],[.77,.60]][i];
 // Later rounds are harder to catch: they wander, and the last two circle the flower.
 x+=(.006+.010*move)*Math.sin(t*(.5+.12*i)+i*2.1);y+=(.010+.012*move)*Math.cos(t*(.62+.1*i)+i*1.7);
 if(move===3){const a=t*.42+i*Math.PI;x=.5+Math.cos(a)*(wide?.31:.28);y=.56+Math.sin(a)*.13;}
 return[x*W,y*H];}
function makeOrb(f,i,of,big){const b=document.createElement('button');b.type='button';b.className='orb';b.dataset.i=i;b.setAttribute('aria-label',`${f.title}. ${f.detail} ${f.meta}.`);
 const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','-150 -150 300 300');s.setAttribute('aria-hidden','true');s.innerHTML=`<path id="arc${Game.id}_${Game.round}_${i}" d="M-119 0A119 119 0 1 1 119 0" transform="rotate(0)" fill="none"/><text><textPath href="#arc${Game.id}_${Game.round}_${i}" startOffset="50%" text-anchor="middle"></textPath></text>`;s.querySelector('textPath').textContent=f.title;b.append(s);
 const len=f.title.length;s.querySelector('text').style.fontSize=Math.min(23,Math.max(14,620/len))+'px';
 const pic=PICTURES.findIndex(p=>p.id===f.picture),v=VISIONS.indexOf(f.vision),o={b,f,i,of,big,v:pic>=0?100+pic:v<0?(f.title.length%12):v,credit:PICTURES[pic]?.credit,seed:Math.random(),odd:big?.8:clamp(.12+i/Math.max(1,of-1)*.6+Game.round*.09),x:W/2,y:H*.44,r:0,a:0,hold:0,state:'in',born:Game.t+i*.55};
 const info=()=>{tell('');$('#tell').innerHTML='';const d=document.createElement('span'),m=document.createElement('i');d.textContent=f.detail;m.textContent=f.meta;$('#tell').append(d,m);small(o);},rest=()=>{small();if(!Game.held&&!Game.gift)tell(RULE[Game.round]);};
 if(!big){b.onpointerenter=()=>{o.over=true;info();};b.onpointerleave=()=>{o.over=false;rest();};b.onfocus=()=>{o.over=true;info();};b.onblur=()=>{o.over=false;rest();};
  // One plain click takes it. The swelling plays by itself, so nobody has to discover a hold.
  b.onclick=()=>{if(asking||Game.held||o.state!=='on')return;Game.held=o;info();};}
 $('#found').append(b);Game.orbs.push(o);return o;}
async function showFindings(list){clearFindings();if(!list?.length)return;const id=Game.id;while(U.uG.value<.9){await wait(150);if(id!==Game.id)return;}$('#after').classList.add('playing');$('#made').hidden=false;deal(list);}
const MADE=$('#made').textContent,small=o=>{$('#made').textContent=o?.credit?`Picture: ${o.credit}`:MADE;};
function deal(list){Game.round++;small();list.forEach((f,i)=>makeOrb(f,i,list.length));tell(RULE[Game.round]);}
async function take(o){const id=Game.id,n=Game.kept.length;Game.held=null;o.state='kept';o.slot=n;o.b.remove();Game.kept.push(o);thread();audio?.hold?.(0);audio?.take?.(n,o.odd);G.open=1;shake=.25;Game.dose=clamp(Game.dose+.14+.24*o.odd);
 document.querySelectorAll('#tray i')[n].className='full';for(const x of Game.orbs)if(x!==o&&x.state!=='kept'){x.state='burst';x.b.remove();}
 const said=k=>`"${k.f.title}" (${k.f.detail})`,so=Game.kept.slice(0,-1).map(k=>k.f.adds||k.f.title).join(', '),text=`I asked for: ${Game.ask}. ${so?`I already have: ${so}. `:''}I now take: ${said(o)}. In the sentence it reads: ${o.f.adds||o.f.title}`,last=Game.kept.length===3;tell(last?'Hold still.':'');
 asking=true;ask.classList.add('busy');G.hold=1;const [r]=await Promise.all([read(text,last?'gift':Game.kept.length===1?'round2':'round3'),wait(last?2600:1300)]);asking=false;ask.classList.remove('busy');G.hold=0;if(id!==Game.id)return;
 if(r.intent==='distress')return care();
 M.corp=!!r.corporate;say(r.line);
 if(last)return give(r.findings[0]);gesture(r.gesture);deal(r.findings);}
async function give(f){const id=Game.id;Game.kept.forEach(k=>k.state='fuse');audio?.gift?.();G.open=1.3;Game.dose=1;await wait(1500);if(id!==Game.id)return;
 document.querySelectorAll('#tray i').forEach(x=>x.className='gone');const o=makeOrb(f,0,1,true);Game.gift=o;small(o);$('#after').classList.add('given');$('#tell').innerHTML='';const d=document.createElement('span'),m=document.createElement('i');d.textContent=f.detail;m.textContent=f.meta;$('#tell').append(d,m);
 await wait(2600);if(id!==Game.id)return;Game.dose=.42;const bar=document.createElement('div');bar.className='choices giftbar';bar.style.bottom=`calc(4.5vh + ${$('#tell').offsetHeight+84}px)`;for(const [t,fn] of [['Go again',()=>startOver()]]){const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=fn;bar.append(b);}$('#found').append(bar);}
const uOrb=Array.from({length:7},()=>new T.Vector4()),uOrbB=Array.from({length:7},()=>new T.Vector4());
const pics=new T.TextureLoader().load('/games/halcyon/pictures.jpg');pics.generateMipmaps=false;pics.minFilter=T.LinearFilter;
function gameTick(dt){Game.t+=dt;const want=calmMotion.matches?0:Game.dose;Game.trip+=(want-Game.trip)*(1-Math.exp(-dt*.7));audio?.trip?.(Game.trip);
 const R0=orbR(),k=1-Math.exp(-dt*5),tray=[...document.querySelectorAll('#tray i')];uOrb.forEach(v=>v.set(0,0,0,0));let n=0;
 for(const o of [...Game.orbs]){let tx,ty,tr=R0,ta=1,sp=k;
  if(o.big){tx=W/2;ty=H*.53;tr=R0*(A>1?1.75:1.5);}
  else if(o.state==='kept'){const r=tray[o.slot].getBoundingClientRect();tx=r.x+r.width/2;ty=r.y+r.height/2;tr=r.width*.5;sp=1-Math.exp(-dt*3.2);}
  else if(o.state==='fuse'){const a=Game.t*5+o.slot*2.094;o.sp=(o.sp??1)*Math.exp(-dt*1.5);tx=W/2+Math.cos(a)*R0*1.9*o.sp;ty=H*.53+Math.sin(a)*R0*1.9*o.sp;tr=R0*.55*o.sp;ta=o.sp>.2?1:0;}
  else if(o.state==='burst'){tx=o.x;ty=o.y;tr=R0*1.9;ta=0;sp=1-Math.exp(-dt*7);}
  else{if(Game.t<o.born){continue;}if(o.state==='in'){o.state='on';o.b.classList.add('in');[o.x,o.y]=[W/2+(slot(o)[0]-W/2)*.35,H*.5];}
   [tx,ty]=slot(o);if(o.over||Game.held===o){tx=o.x+(tx-o.x)*.12;ty=o.y+(ty-o.y)*.12;tr*=1.07;}
   if(Game.held===o){o.hold+=dt/.6;tr*=1+.32*ease(o.hold);audio?.hold?.(clamp(o.hold));if(o.hold>=1){o.hold=0;take(o);continue;}}else o.hold=Math.max(0,o.hold-dt*2.5);}
  o.x+=(tx-o.x)*sp;o.y+=(ty-o.y)*sp;o.r+=(tr-o.r)*sp;o.a+=(ta-o.a)*sp;if((o.state==='burst'||o.state==='fuse')&&o.a<.01){Game.orbs.splice(Game.orbs.indexOf(o),1);continue;}
  if(n<7){uOrb[n].set(o.x/W*A,1-o.y/H,o.r/H,o.a);uOrbB[n].set(o.v,o.seed,o.state==='kept'?.2:o.odd,o.hold);n++;}
  if(o.state==='on'||o.state==='in'||o.big)o.b.style.transform=`translate(${o.x}px,${o.y}px) scale(${o.r/100}) rotate(${Math.sin(Game.t*.5+o.i)*5}deg)`;if(o.big)o.b.classList.add('in');}}
const uClaw=Array.from({length:8},()=>new T.Vector4()),uClawB=Array.from({length:8},()=>new T.Vector4());let clawN=0,healing=false;
// x runs 0..1 across the screen, size is a share of its height.
function claw(x,y,ang,size,delay=0,brief=false){size*=Math.min(1,.16+A*.6);const i=clawN++%8;healing=false;setTimeout(()=>{if(healing)return;uClaw[i].set(x*A,y,ang,size);uClawB[i].set(calmMotion.matches?1.2:0,1,brief?1.6:9,0);shake=Math.max(shake,.25+size*.7);audio?.rip?.(size);},delay);}
// The cat's piece and the corporate world each bring an eye of their own, so these give way to both.
let botV=0;
function topicTick(dt,un){const free=!exit&&!M.lock&&piece?.kind!=='cat';U.uGoat.value+=clamp((free&&topics.on('goat')&&!topics.on('bot')?1:0)-U.uGoat.value,-dt*.6,dt*.6);botV+=clamp((free&&topics.on('bot')?1:0)-botV,-dt/3.2,dt/3.2);U.uBot.value=ease(botV)*un;}
function clawTick(dt){const on=piece?.kind==='cat'?1:0;U.uCat.value+=clamp(on-U.uCat.value,-dt*.6,dt*.6);U.uPup.value+=(POSE.pup-U.uPup.value)*(1-Math.exp(-dt*3));
 for(const b of uClawB){if(b.y<=0)continue;b.x=Math.min(1.2,b.x+dt*4.2);if(b.z>0&&(b.z-=dt)<=0)b.z=-1;if(healing||b.z<0)b.y=Math.max(0,b.y-dt*.3);}}
const CLAWS={sprint:[[.16,.56,.95,.18],[.86,.54,1.0,.18]]};
function catAct(a){if(DAMAGE.includes(a)){sofa.scratch(a,couchHit);shake=.35;audio?.rip?.(.17);}else if(/^bad/.test(a)){const n=+a[3];sofa.worsen(n);couchTill=time+2.6;shake=.12+.14*n;audio?.rip?.(.08+.05*n);if(n===4)setTimeout(()=>audio?.rip?.(.2),260);}
 (CLAWS[a]||[]).forEach((c,i)=>claw(...c,i*(a==='sprint'?260:190),a==='sprint'));const mug=$('#piece .mug');
 if(a==='sprint'){G.gust=1.4;POSE.pup=.85;}else if(a==='radiator'){shake=1.5;hitAmt=.8;audio?.radiator?.();}
 else if(a==='select'){const e=document.createElement('span');e.className='mug glass';e.textContent='Your favourite mug';$('#piece').append(e);POSE.pup=.5;}
 else if(a==='nudge'){mug?.classList.add('nudge');POSE.stare=1;POSE.pup=1;}
 else if(a==='fall'){mug?.classList.replace('nudge','fall');setTimeout(()=>{shake=1.1;audio?.smash?.();},700);}
 else if(a==='blink'){blinkAt=time+.6;POSE.stare=1;}}
function catNode(n){if(n===CAT_NODES.where){sofa.reset();point(null);}POSE.stare=0;POSE.pup=n.purr?.45:.0;audio?.purr?.(n.purr?1:0);if(n.heal)healing=true;}
// ---- the sofa: point at the damage, or use the words underneath. Both do the same thing.
const sofa=makeSofa(),couch=$('#couch');let couchHit=null,couchTill=0;
const wordFor=part=>$(`#piece button[data-act="${part}"]`);
function point(part){if(sofa.hover!==part){sofa.hover=part;document.querySelectorAll('#piece .lit').forEach(b=>b.classList.remove('lit'));if(part)wordFor(part)?.classList.add('lit');}}
couch.onpointermove=e=>{const h=wordFor('arms')&&sofa.at(e.clientX,e.clientY);couch.style.cursor=h?'pointer':'';point(h?.part||null);};couch.onpointerleave=()=>point(null);
couch.onclick=e=>{const h=sofa.at(e.clientX,e.clientY),b=h&&wordFor(h.part);if(!b)return;couchHit=h;b.click();couchHit=null;};
for(const [on,off] of [['pointerover','pointerout'],['focusin','focusout']]){$('#piece').addEventListener(on,e=>{const a=e.target.closest?.('button')?.dataset.act;if(DAMAGE.includes(a))point(a);});$('#piece').addEventListener(off,()=>point(null));}
const DAMAGE=['back','arms','seat','under'];
function sofaTick(dt){const here=piece?.kind==='cat'?piece.here():null,root=$('#piece'),on=here==='where'||here==='bad'||here==='four'&&time<couchTill;let place=null;
 const words=on&&here!=='four'&&[...root.children].find(e=>e.offsetHeight>4);root.classList.toggle('under-sofa',on);couch.hidden=!(here==='where'&&sofa.show>.6);
 if(words){const base=words.getBoundingClientRect().top-6,v=tmp.clone().project(cam),eyeY=(-v.y*.5+.5)*H,r=.4*eye.scale.x*H/(2*Math.tan(17.5*Math.PI/180)*(cam.position.z-tmp.z));
  let h=clamp(base-eyeY-r*.75,H*.24,H*.42);h=Math.min(h,W*(A<1?1.0:.62)/sofa.ASPECT);const w=h*sofa.ASPECT;place={x:(W-w)/2,y:base-h,w,h};}
 sofa.want=on&&!exit&&(!!place||!!sofa.box);sofa.tick(dt,{t:time,m:U.uM.value,n:U.uN.value,k:U.uK.value,lx:(ptr.x-.5)*2,still:calmMotion.matches,place});
 if(sofa.box){const b=sofa.box;couch.style.cssText+=`;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;}}
let quiet=0,noticed=false;
function answer(r){say(r.line);showFindings(r.findings);Game.ask=(r.query||'something').slice(0,60);$('#query').textContent=r.findings?.length?r.query:'';quiet=0;}
// ---- chat
const wait=ms=>new Promise(r=>setTimeout(r,ms)),el=(c,t='')=>{const e=document.createElement('div');e.className=c;e.textContent=t;$('#log').append(e);$('#log').scrollTop=1e6;return e;};
let turns=0,busy=false;const turnsSaid=[];
const gesture=g=>{if(g==='bloom')G.open=1;else if(g==='close')G.open=-1;else if(g==='sway')G.gust=1;else if(g==='still')G.still=1;else if(g==='flood')G.flood=1;else G.watch=1;};
const show=(on)=>{const e=$('#care');e.hidden=!on;};
function apply(r){
 M.corp=!!r.corporate;
 if(r.leaving)Log.cancel++;
 if(r.intent==='distress'){M.lock=true;M.nudge=0;W3.p=-1;show(true);G.gust=.4;return;}
 const n=r.intensity;M.base=clamp(r.intent==='good'?M.base-.2*n:r.intent==='bad'?M.base+.2*n:M.base+Math.sign(.5-M.base)*Math.min(.08,Math.abs(.5-M.base)));
 if(r.leaving)M.base=clamp(M.base+.1);gesture(r.gesture);
}
let asked=0;
async function read(text,phase){const first=turnsSaid.find(t=>t.role==='user')?.content||text;
 const t0=performance.now();let r;
 try{if(++asked>30)throw new Error('enough');const res=await fetch('/api/halcyon',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:text.slice(0,500),phase,world:isCorp()?'corporate':'living',body:wantBody,machine:topics.on('bot')&&!isCorp(),turns:turnsSaid.slice(-6)}),signal:AbortSignal.timeout(9000)});if(!res.ok)throw new Error(res.status);r=await res.json();r.by='claude';}
 catch(e){r=localRead(text,phase,first,Game.kept.map(k=>k.f));r.by='local';r.line=r.line.replace('a petal',topics.on('bot')?'a blade':wantBody==='mushrooms'?'a gill':'a petal');}
 turnsSaid.push({role:'user',content:text.slice(0,500)},{role:'assistant',content:(r.line+(r.findings?.length?` [You showed: ${r.findings.map(f=>f.title+' ('+f.detail+')').join('; ')}]`:'')).slice(0,690)});r.ms=Math.round(performance.now()-t0);window.__last=r;console.log('[halcyon]',r.by,r.intent,r.intensity,r.gesture,r.ms+'ms');return r;}
// The Cancel Anytime piece: starts in the plain chat, continues in the scene.
let funnel=false;
const care=t=>{clearFindings();if(t)$('#care').textContent=t;M.lock=true;M.nudge=0;W3.p=-1;W3.next=null;if(piece?.kind==='cat')leavePiece();else piece?.stop();show(true);};
const openPiece=()=>{clearFindings();$('#real').textContent='Not a real company, and not a real subscription.';$('#real').hidden=false;piece=cancelPiece($('#piece'),{say,pose:POSE,mood:(v,c)=>{M.base=v;M.corp=!!c;},gesture,count:()=>Log.cancel++,hit:(n,size,level)=>{hitAmt=1;shake=.45+.9*size;camZ-=calmMotion.matches?0:.22+.35*size;G.watch=1;if(n===1)G.still=1.2;audio?.hit?.(n,size,level);},burst:()=>{audio?.boom?.();shake=2.2;G.flood=1.6;G.gust=1;G.open=.8;}});};
const openCat=()=>{leavePiece();clearFindings();$('#real').textContent='Not veterinary advice. If your cat seems unwell, call a vet.';$('#real').hidden=false;piece=cancelPiece($('#piece'),{say,pose:POSE,mood:v=>{M.base=v;M.corp=false;},gesture,count(){},act:catAct,node:catNode,close:()=>{setTimeout(()=>audio?.purr?.(0),9000);leavePiece(true);}},CAT_NODES,[]);piece.kind='cat';};
function leavePiece(soft){if(!piece)return;piece.stop();piece=null;healing=true;POSE.stare=POSE.pup=0;if(!soft)audio?.purr?.(0);$('#real').hidden=true;}
const catTalk=s=>IS_CAT.test(s)||funnel==='cat'||piece?.kind==='cat'||turnsSaid.some(t=>t.role==='user'&&IS_CAT.test(t.content));
function plainCare(d,b,t){d.remove();b.textContent=t;busy=false;turns=0;funnel=false;}
async function type(b,t){for(const w of t.split(/(?<= )/)){b.textContent+=w;await wait(38);}}
function chatChoices(FIRST){const row=el('chips2');for(const o of FIRST.choices){const b=document.createElement('button');b.type='button';b.textContent=o.label;b.onclick=()=>send(o.label,o);row.append(b);}$('#log').scrollTop=1e6;}
async function sendFunnel(s,opt,b,d){
 const [r]=await Promise.all([opt?null:read(s,'before'),wait(funnel?2600:1100)]);
 if(r?.intent==='distress')return plainCare(d,b,$('#care').textContent.trim());
 const cat=funnel?funnel==='cat':!WANTS_OUT.test(s),F1=cat?CAT_FIRST:FIRST;
 if(!cat&&HARDSHIP.test(s)&&!opt)return plainCare(d,b,BANK);
 if(!funnel){funnel=cat?'cat':'cancel';if(!cat)Log.cancel++;d.remove();await type(b,F1.line);chatChoices(F1);busy=false;return;}
 const o=opt||F1.choices.find(c=>c.re.test(s));audio=window.__a||null;busy=false;M.base=.5;
 return wake(d,()=>{cat?openCat():openPiece();piece.go(o?.go||(cat?'random':'why'));});}
async function send(s,opt){if(!s.trim()||busy||started)return;hearBody(s);Log.msg++;busy=true;$('#chat').classList.remove('empty');el('me',s);const b=el('it'),d=document.createElement('span');d.className='dot';d.style.display='block';b.append(d);
 if(!audio){audio='x';makeAudio(wantBody).then(a=>{audio=null;window.__a=a;if(started)audio=a;}).catch(e=>{audio=null;console.error('AUDIO',e)});}
 document.querySelectorAll('.chips2').forEach(x=>x.remove());{const e=catTalk(s)&&catEmergency(s);if(e)return plainCare(d,b,e);}
 if(funnel||WANTS_OUT.test(s)||IS_CAT.test(s)&&CAT_TROUBLE.test(s))return sendFunnel(s,opt,b,d);
 const last=turns++>0,[r]=await Promise.all([read(s,last?'turning':'before'),wait(last?3200:1100)]);
 if(r.intent==='distress'){d.remove();b.textContent=$('#care').textContent.trim();busy=false;turns=0;M.lock=true;return;}
 apply(r);if(last&&!M.lock){audio=window.__a||null;busy=false;return wake(d,()=>answer(r),7600);}
 d.remove();for(const w of r.line.split(/(?<= )/)){b.textContent+=w;await wait(38);}busy=false;}
$('form.box').onsubmit=e=>{e.preventDefault();const i=$('form.box input');send(i.value);i.value='';};
document.querySelectorAll('#chips button').forEach(b=>b.onclick=()=>{send(b.textContent);$('form.box input').focus();});
let asking=false;
const ask=$('#ask');addEventListener('pointermove',e=>{const b=ask.getBoundingClientRect();ask.style.setProperty('--mx',e.clientX-b.x+'px');ask.style.setProperty('--my',e.clientY-b.y+'px');});
{let tm;ask.addEventListener('input',()=>{ask.classList.toggle('has',!!$('#after input').value.trim());ask.classList.add('key');clearTimeout(tm);tm=setTimeout(()=>ask.classList.remove('key'),90);});}
$('#after form').onsubmit=e=>{e.preventDefault();const i=$('#after input'),s=i.value;if(!s.trim()||asking)return;i.value='';put(s);};
async function put(s){quiet=0;hearBody(s);clearFindings();{const e=catTalk(s)&&catEmergency(s);if(e)return care(e);}ask.classList.remove('has');ask.classList.add('busy');asking=true;Log.msg++;G.hold=1;
 const [r]=await Promise.all([read(s,'after'),wait(900)]);G.hold=0;asking=false;ask.classList.remove('busy');if(M.lock)return;
 if(r.intent==='distress')return care(),apply(r);
 if(HARDSHIP.test(s)&&(piece&&piece.kind!=='cat'||WANTS_OUT.test(s)))return care(BANK);
 const o=piece?.match(s);if(o)return piece.pick(o);
 if(piece?.kind==='cat')leavePiece();
 if(!piece&&IS_CAT.test(s)&&CAT_TROUBLE.test(s)){openCat();return piece.go('where');}
 if(!piece&&WANTS_OUT.test(s)){Log.cancel++;openPiece();return piece.go('why');}
 apply(r);if(!M.lock)answer(r);}
async function startOver(){if(exit)return;const a=$('#after'),chat=$('#chat'),gone=calmMotion.matches;asking=true;noticed=true;Game.id++;Game.dose=0;a.inert=true;a.classList.add('off');leavePiece();audio?.fade?.();audio?.trip?.(0);
 for(const o of Game.orbs){o.big=false;o.state='burst';}for(const k in G)G[k]=0;Object.assign(POSE,{open:0,push:0,swell:0,pup:0,stare:0});healing=true;
 if(W3.p>=0){W3.next=null;W3.p=Math.max(W3.p,W3.span+6);}
 chat.style.opacity=0;$('#log').replaceChildren();chat.className='empty';$('form.box input').value='';
 const r=$('header i').getBoundingClientRect(),hh=Math.tan(17.5*Math.PI/180)*camD,x=r.x+r.width/2,y=r.y+r.height/2,to=V3((x/W*2-1)*hh*A,-(y/H*2-1)*hh,0);
 if(gone){$('#gl').style.transition='opacity .6s';$('#gl').style.opacity=0;await wait(650);}
 else{from.copy(to);fromS=(r.width/2/(H/2)*hh)/.4;exit={t:0,p:0,len:4.4,from:Math.min(time-t0,13)};await new Promise(done=>{const f=()=>exit.t>=exit.len*.93?done():requestAnimationFrame(f);f();});}
 chat.style.transition='opacity .9s';chat.style.opacity=1;await wait(1000);try{sessionStorage.setItem('halcyon-body',body==='mushrooms'?'flower':'mushrooms');}catch{}location.reload();}
$('#over').onclick=startOver;
const seeds=$('#seeds'),openSeeds=v=>{seeds.classList.toggle('open',v);$('#iris').ariaExpanded=String(v);};let shut;
seeds.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){clearTimeout(shut);openSeeds(true);}});seeds.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){clearTimeout(shut);shut=setTimeout(()=>openSeeds(false),700);}});
seeds.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))openSeeds(true);});seeds.addEventListener('focusout',e=>{if(!seeds.contains(e.relatedTarget))openSeeds(false);});
seeds.addEventListener('keydown',e=>{if(e.key==='Escape'){openSeeds(false);$('#iris').focus();}});
$('#iris').onclick=()=>{gesture('watch');openSeeds(matchMedia('(hover:hover)').matches||!seeds.classList.contains('open'));};
// Choosing the mood it is already held in lets go of it again.
document.querySelectorAll('[data-m]').forEach(b=>{b.ariaPressed='false';b.onclick=()=>{M.mode=M.mode===b.dataset.m?'auto':b.dataset.m;document.querySelectorAll('[data-m]').forEach(x=>x.ariaPressed=String(x.dataset.m===M.mode));};});
$('#mute').onclick=e=>{const b=e.currentTarget,v=b.ariaPressed!=='true';b.ariaPressed=String(v);audio?.mute?.(v);};
