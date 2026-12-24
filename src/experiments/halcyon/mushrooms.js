// The other body: a choir of mushrooms, with the eye under the cap of the tallest.
// It shares the flower's uniforms, so every mood, gesture and exit works on both.
import * as T from 'three';
import {noise,light,mood} from './shaders.js';

const common=`
precision highp float;
in vec3 aO,aT;in vec4 aA,aS;
uniform float uT,uM,uG,uSnd,uSing,uHit,uOpen,uGust,uBlink;uniform mat4 uFl;
out vec3 vW,vN;out vec2 vUv;out vec4 vI;
${noise}${mood}
const float TAU=6.28318;
bool hero(){return aS.w>.5;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float grown(){return hero()?ss(.06,.42,uG):ss(aS.y,aS.y+.34,uG);}
float opened(){float s=aS.x,o=hero()?ss(.12,.62,uG):ss(aS.y+.12,aS.y+.50,uG);
 float voice=uSing*pow(.5+.5*sin(uT*(3.2+1.6*fract(s*7.))+s*40.),2.)+uSnd*.35;
 return o*(hero()?.86+.10*voice:.50+.30*fract(s*13.)+.34*voice)+.03*sin(uT*.7+s*30.)*o+uOpen*.16*o-uHit*.55*o;}
float size(){return hero()?length(uFl[0].xyz)*aA.w:aA.w*mix(.12,1.,grown());}
vec3 root(){return aO;}
vec3 head(){if(hero())return (uFl*vec4(0.,.02,-.34,1.)).xyz;
 float s=aS.x,k=(aT.y+4.2)*.028;vec3 t=aT+vec3(sin(uT*.42+s*20.+aT.x*.5)*k+uGust*.30*sin(uT*2.2+aT.x)*k*5.,uSing*.07*sin(uT*4.+s*40.),cos(uT*.36+s*9.)*k*.6);
 return mix(aO,t,grown());}
vec3 axis(){if(hero())return normalize(mat3(uFl)*normalize(vec3(0.,.56,-.83)));
 vec3 a=aA.xyz;a.x+=.05*sin(uT*.5+aS.x*30.)+uGust*.25;return normalize(a);}
mat3 basis(vec3 y){vec3 x=normalize(cross(abs(y.y)>.98?vec3(0.,0.,1.):vec3(0.,1.,0.),y));return mat3(x,y,cross(x,y));}
// The cap in its own space, stalk up +y, unit radius. v runs from the crown to the rim.
vec3 cap(float u,float v){
 float o=clamp(opened(),0.,1.25),a=u*TAU,s=aS.x,th=v*mix(2.35,1.42,min(o,1.));
 float r=sin(th)*mix(.46,1.,min(o,1.)),y=(cos(th)-.18)*mix(.62,.34+.30*fract(s*5.)*(hero()?0.:1.),min(o,1.));
 float v3=v*v*v,wave=sin(a*3.+s*20.+uT*.25)*.5+sin(a*7.-s*9.)*.32+sin(a*13.+s*50.)*.14;
 y+=v3*wave*(hero()?.075:.055)*o+v3*max(o-.72,0.)*.55;r*=1.+.035*v3*wave;
 // An ink cap ages by melting: the rim runs down in strings.
 float n=vn(vec2(cos(a),sin(a))*4.5+s*30.),str=pow(ss(.35,.85,n),1.6);
 y-=ss(.72,1.,v)*str*uM*(hero()?.34:.75)*(.85+.15*sin(uT*.6+n*20.));
 y-=ss(.35,1.,v)*.16*uM;
 return vec3(cos(a)*r,y,sin(a)*r);}
void place(vec3 w,vec3 n,vec2 uv){vW=w;vN=n;vUv=uv;vI=vec4(aS.x,aS.z,aS.w,clamp(opened(),0.,1.));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(grown()<=.002)gl_Position=vec4(2.,2.,2.,1.);}
`;
const capV=common+`
void main(){float u=position.x,v=position.y;vec3 p=cap(u,v),n=cross(cap(u,min(v+.012,1.))-cap(u,max(v-.012,0.)),cap(u+.006,max(v,.02))-cap(u-.006,max(v,.02)));
 n=length(n)>1e-9?normalize(n):vec3(0.,1.,0.);if(dot(n,p+vec3(0.,.25,0.))<0.)n=-n;
 mat3 B=basis(axis());place(head()+B*p*size(),normalize(B*n),vec2(u,v));}`;
const gillV=common+`in vec2 aG;
void main(){float s=position.x,t=position.y,v=mix(.10,.985,s);if(aG.y>.5)v=mix(.62,.985,s);
 vec3 p=cap(aG.x,v);float d=(hero()?.17:.20)*pow(max(sin(3.1416*pow(clamp(s,0.,1.),.62)),0.),.8)*(aG.y>.5?.55:1.);
 float a=aG.x*TAU;vec3 side=vec3(-sin(a),0.,cos(a));p.y-=.004+t*d;p+=side*.016*sin(s*9.+aG.x*200.+uT*.5)*t;
 mat3 B=basis(axis());place(head()+B*p*size(),normalize(B*(side+vec3(0.,-.35*t,0.))),vec2(s,t));vI.w=aG.y;}`;
const stemV=common+`
vec3 line(float t){vec3 b=root(),h=head()-axis()*size()*(hero()?-.02:.02);if(hero())b=mix(h,b,grown());
 vec3 c=mix(b,h,.55);c.x+=(hero()?.34:(fract(aS.x*17.)-.5)*1.3);c.z-=hero()?.5:.1;return mix(mix(b,c,t),mix(c,h,t),t);}
void main(){float a=position.x*TAU,t=position.y;vec3 p=line(t),d=normalize(line(min(t+.02,1.))-line(max(t-.02,0.))+1e-6);
 vec3 x=normalize(cross(d,vec3(0.,0.,1.))),z=cross(x,d);vec3 n=x*cos(a)+z*sin(a);
 float r=(hero()?.30*size()/aA.w:.105*size()+.014)*(1.+.55*pow(1.-t,3.)+.25*ss(.9,1.,t))*(1.+.05*sin(a*5.+aS.x*20.))*min(grown()*3.,1.);
 place(p+n*r,n,vec2(position.x,t));}`;
const veilV=common+`
vec3 lace(float u,float v){v=clamp(v,0.,1.);float o=ss(hero()?.40:.55,hero()?.85:.95,uG)*(1.+.12*uOpen+.05*uSing*sin(uT*4.)),a=u*TAU,q=hero()?size()/aA.w:size()*.62;
 float r=mix(.30,.36,v)+.86*pow(v,.85)*o*(1.-.35*uM),f=v*v*o;r+=f*(.085*sin(a*9.+uT*.5)+.05*sin(a*5.-uT*.33+aS.x*9.));
 float y=-.28-v*o*(1.62+.45*uM)+.07*f*sin(a*9.+1.2+uT*.5);
 return head()+vec3(cos(a)*r+.05*sin(uT*.6+v*2.)*v,y,sin(a)*r*.8+.10)*q;}
void main(){float u=position.x,v=position.y;vec3 p=lace(u,v),n=normalize(cross(lace(u+.01,v)-lace(u-.01,v),lace(u,v+.02)-lace(u,v-.02))+1e-7);place(p,n,vec2(u,v));}`;
const skin=part=>`
precision highp float;in vec3 vW,vN;in vec2 vUv;in vec4 vI;out vec4 o;
uniform float uT,uM,uSnd,uSing;uniform vec3 uCam;
${noise}${light}${mood}
#define PART ${part}
void main(){
 float u=vUv.x,v=vUv.y,sd=vI.x,tone=vI.y,he=vI.z;vec3 V=normalize(uCam-vW),N=normalize(vN+vec3(0.,1e-5,0.));bool inside=dot(N,V)<0.;if(inside)N=-N;
#if PART==3
 {vec2 q=vec2(u*34.,pow(v,.8)*13.);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 g=fract(q)-.5;float hole=length(g*vec2(1.,1.15))-(.40+.05*sin(row+u*40.))*smoothstep(.0,.12,v)*(1.-smoothstep(.93,.97,v));if(hole<0.)discard;}
#endif
 vec3 key=normalize(vec3(-.55,.75,.75));float d=dot(N,key)*.5+.5,fr=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float m=smoothstep(0.,1.,clamp(uM*1.8-.5*vn(vUv*vec2(9.,3.)+sd*20.)-.2*(1.-v),0.,1.));
 vec3 blush=mix(mix(vec3(.90,.60,.56),vec3(.74,.62,.78),step(.34,tone)),vec3(.56,.72,.66),step(.67,tone)),ivory=vec3(.985,.955,.91),a;float ao=1.,glow=0.;
#if PART==0
 float ray=pow(vn(vec2(u*150.,v*2.+sd*9.)),2.);a=mix(blush,ivory,smoothstep(.0,.82,v));a*=1.-.20*ray*smoothstep(.35,1.,v);
 float sp=smoothstep(.62,.80,vn(vec2(u*26.*v,v*11.)+sd*50.))*(1.-smoothstep(.5,.9,v));a=mix(a,vec3(1.,.985,.96),sp*.6);
 if(inside){a=mix(blush,vec3(.98,.80,.72),v)*.62;ao=mix(.55,1.,v);}
#elif PART==1
 a=mix(mix(vec3(.80,.36,.38),blush,.45),vec3(1.,.90,.83),smoothstep(.0,.9,u*.65+v*.45));ao=mix(.42,1.,v)*mix(.60,1.,smoothstep(0.,.35,u));
 glow=pow(.5+.5*sin(u*7.-uT*1.8+sd*20.),3.)*(.35+uSing+uSnd);
#elif PART==2
 a=mix(vec3(.74,.70,.66),ivory,smoothstep(.0,.7,v))*(.90+.14*vn(vec2(u*46.,v*7.+sd*9.)));ao=mix(1.,.62,smoothstep(.86,1.,v));
#else
 a=mix(vec3(1.,.96,.92),mix(vec3(.98,.82,.78),ivory,.4),v);
#endif
 vec3 calm=a*mix(vec3(.55,.49,.60),vec3(1.05),smoothstep(.12,.95,d))*ao;
 calm+=vec3(1.,.66,.52)*pow(clamp(dot(-N,key)*.5+.5,0.,1.),2.)*.13+fr*vec3(.9,.95,.92)*.16+studio(reflect(-V,N),0.)*(PART==0?.20:.07)+vec3(1.,.62,.45)*glow*.10;
 vec3 neu=smoke(calm*mix(.52,1.06,d));neu+=vec3(.60,.62,.72)*pow(max(dot(N,normalize(key+V)),0.),16.)*(PART==0?.42:.14)+fr*vec3(.80,.80,.92)*.26;
#if PART==1
 neu+=vec3(.55,.30,.28)*(1.-u)*.20+vec3(.60,.62,.80)*glow*.16;
#endif
 calm=mix(calm,neu,smoothstep(0.,1.,clamp(uN*1.7-.5*sd,0.,1.)));
 // Black lacquer above, embers underneath.
 vec3 dark=mix(vec3(.010,.005,.010),vec3(.070,.030,.045),d*d)*ao;vec3 Nw=normalize(N+.14*vec3(vn(vUv*vec2(40.,9.)+sd*7.)-.5,vn(vUv*vec2(33.,8.))-.5,0.));
 dark+=studio(reflect(-V,Nw),1.)*(PART==0?mix(.30,1.,fr):.10)+fr*vec3(.42,.09,.08)*.45;
#if PART==0
 if(inside)dark=vec3(.05,.004,.006)*ao;dark+=vec3(.9,.06,.03)*pow(vn(vec2(u*60.,v*3.-uT*.10)),6.)*smoothstep(.6,1.,v)*1.6;
#elif PART==1
 dark+=mix(vec3(1.5,.24,.06),vec3(.34,.006,.03),smoothstep(0.,.55,u))*(.05+.50*glow+.55*pow(1.-u,3.))*ao*ao*mix(.35,1.15,d);
#elif PART==3
 dark+=vec3(.55,.05,.04)*.35*pow(.5+.5*sin(v*14.-uT*1.6),6.);
#endif
 vec3 c=mix(calm,dark,m);
 {float B=smoothstep(0.,1.,clamp(uBot*2.-.5*v-.5*h21(floor(vec2(u*24.,v*7.))+floor(sd*40.)),0.,1.));if(B>0.){vec3 s=steel(normalize(N+.10*(vn(vec2(u*240.,v*4.))-.5)),V,m)*mix(.5,1.05,d)*mix(.55,1.,ao),L=lamp(m);
#if PART==0
  float row=fract(v*5.),pan=min(min(row,1.-row)/5.,min(fract(u*16.),1.-fract(u*16.))/16.*max(v,.1)*3.);s*=1.-.7*(1.-smoothstep(.004,.010,pan));if(inside)s*=.45;
#elif PART==1
  s=s*.55+L*pow(.5+.5*sin(u*16.-uT*3.4+sd*20.),10.)*(.7+uSing+uSnd);
#elif PART==2
  float rib=fract(v*26.);s*=mix(.4,1.,smoothstep(.0,.2,rib)*smoothstep(1.,.8,rib));s+=L*pow(.5+.5*sin(v*20.-uT*2.6+sd*9.),24.)*.6;
#else
  s+=L*pow(.5+.5*sin(v*14.-uT*2.4),12.)*.6;
#endif
  c=mix(c,s,B);}}
 {float K=corp(vW.x/13.+.5);if(K>0.){vec3 pc;
#if PART==0
  vec2 g=vec2(u*(he>.5?16.:9.),v*4.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;pc=mix(brand(fract(sd*3.7)),vec3(1.),smoothstep(.30,.26,length(f*vec2(max(v,.2),1.)))*step(.2,v));
#elif PART==1
  pc=vec3(1.,.96,.88)*mix(.72,1.,v);
#elif PART==2
  pc=vec3(1.,.985,.95);
#else
  pc=vec3(1.);
#endif
  pc=pc*mix(.60,1.10,d)+.7*smoothstep(.82,.88,dot(reflect(-V,N),normalize(vec3(-.35,.75,.6))))*(PART==0?1.:.2)+fr*vec3(.7,.85,1.)*.35;c=mix(c,pc,K);}}
 c=mix(c,haze(uM),smoothstep(-.8,-5.5,vW.z)*.80);
 o=vec4(clamp(c,0.,6.),uCam.z-vW.z);
}`;

export function makeMushrooms(scene,mat,U){
 let seed=29;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;},all=[],group=new T.Group();
 const add=(o,t,axis,r,born,tone,hero=0,gills=40,veil=0)=>all.push({o,t,a:[...axis,r],s:[R(),born,tone,hero],gills,veil});
 add([.45,-4.4,-.7],[0,0,0],[0,1,0],2.45,0,.1,1,150,1);
 // The choir stands in two loose tiers, taller towards the wings, leaving the middle to the lead.
 for(let i=0;i<26;i++){const sd=i%2?1:-1,f=(i>>1)/12,x=sd*(2.35+f*4.6+(R()-.5)*.7),z=-.2-R()*3.6+(i%5===0?1.2:0),y=-1.35+R()*2.1+f*1.35;
  add([x+(R()-.5)*.9,-4.4,z],[x,y,z],[(R()-.5)*.5-sd*.10,1,-.10-R()*.42],.44+R()*.62,.14+R()*.34,R(),0,46,i===4||i===7?1:0);}
 // Small ones along the waterline.
 for(let i=0;i<44;i++){const x=(R()-.5)*13,z=-2.6+R()*4,y=-2.05+R()*R()*.75;if(Math.abs(x)<.9&&z>-.4)continue;add([x+(R()-.5)*.25,-3.1,z],[x,y,z],[(R()-.5)*.5,1,-.05-R()*.25],.12+R()*.21,.24+R()*.42,R(),0,16);}
 const make=(list,base,vs,part,extra)=>{const g=new T.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);
  const at=(n,f,k)=>g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(list.flatMap(f)),k));at('aO',e=>e.o,3);at('aT',e=>e.t,3);at('aA',e=>e.a,4);at('aS',e=>e.s,4);if(extra)at('aG',e=>e.g,2);
  g.instanceCount=list.length;const m=new T.Mesh(g,mat(vs,skin(part),U));m.frustumCulled=false;group.add(m);};
 const grid=(a,b)=>{const p=new T.PlaneGeometry(1,1,a,b);p.translate(.5,.5,0);return p;};
 const leads=all.filter(e=>e.s[3]),rest=all.filter(e=>!e.s[3]);
 make(leads,grid(220,60),capV,0);make(rest,grid(56,20),capV,0);
 // Every second gill is a short one that starts near the rim, as in real mushrooms.
 make(all.flatMap(e=>Array.from({length:e.gills},(_,i)=>({...e,g:[i/e.gills,i%2]}))),grid(16,2),gillV,1,true);
 make(all,grid(18,22),stemV,2);make(all.filter(e=>e.veil),grid(160,44),veilV,3);
 scene.add(group);return group;}
