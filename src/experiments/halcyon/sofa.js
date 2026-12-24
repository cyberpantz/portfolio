// The sofa: the picture that asks "where?" better than words can. Drawn as its own layer over the scene.
// body() exists twice, here for the pointer and in GLSL for the picture. Change both or clicks miss.
import * as T from 'three';
import {noise,mood,light} from './shaders.js';
export const PARTS=['back','arms','seat','under'];
const EYE=[0,1.25,6],ASPECT=1.80,HALF=1.68;
const frag=`precision highp float;in vec2 q0;out vec4 o;
uniform float uT,uM,uShow,uYaw,uTilt,uDmg,uCut;uniform vec4 uHov;uniform vec3 uAt,uTx,uTy,uTn;
${noise}${mood}${light}
float rb(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 crease(vec2 p){float a=p.x*2.6+p.y*3.4,b=p.x*2.6-p.y*3.4;float x=abs(fract(a)-.5),y=abs(fract(b)-.5);return vec2(min(x,y),length(vec2(x,y)));}
// Four claws: x is how open the cloth is, y how close to a cut.
vec2 four(vec2 q,float L,float w,float cut){float a=0.,n=0.;for(int i=0;i<4;i++){float f=float(i)-1.5,t=q.y/(L*(1.-.10*abs(f)));if(abs(t)>1.)continue;
  float x=q.x-f*(.050+w*1.5)-.06*L*t*t-.012*sin(q.y*21.+f*4.),e=w*(1.-t*t)*smoothstep(1.02-2.1*cut,1.12-2.1*cut,t);if(e<=0.)continue;a=max(a,smoothstep(e,e*.55,abs(x)));n=max(n,smoothstep(e*2.8+.012,0.,abs(x))*step(.0005,e));}return vec2(a,n);}
vec2 gash(vec3 p){vec3 d=p-uAt;if(uCut<=0.||dot(d,d)>.8||abs(dot(d,uTn))>.24)return vec2(0);vec2 q=vec2(dot(d,uTx),dot(d,uTy));float c=cos(.28),s=sin(.28);q=mat2(c,s,-s,c)*q;
 vec2 g=four(q,.15+.045*uDmg,.011+.0060*uDmg,uCut);if(uDmg>2.5){vec2 h=four(mat2(.80,.6,-.6,.80)*(q-vec2(-.24,.05)),.10+.035*uDmg,.004*uDmg,uCut*smoothstep(2.5,3.2,uDmg));g=max(g,h);}return g;}
vec2 body(vec3 p){float ax=abs(p.x);vec2 r;
 vec3 q=p-vec3(0.,.34,-.36);q.y-=.07*cos(q.x*2.5);float back=smin(rb(q,vec3(1.10,.44,.17),.14),length(vec2(q.y-.42,q.z+.05))-.15+step(1.1,ax)*.5,.06);
 {vec2 k=crease(vec2(q.x,q.y));float fr=smoothstep(-.02,.10,q.z);back+=fr*(.030*exp(-k.x*k.x*150.)+.045*exp(-k.y*k.y*70.));}r=vec2(back,1.);
 float arm=rb(vec3(ax-1.23,p.y+.03,p.z-.03),vec3(.15,.36,.50),.09);vec2 c=vec2(length(vec2(ax-1.25,p.y-.34)),abs(p.z-.03))-vec2(.21,.52)+.06;arm=smin(arm,min(max(c.x,c.y),0.)+length(max(c,0.))-.06,.05);if(arm<r.x)r=vec2(arm,2.);
 float sx=p.x-.70*clamp(floor(p.x/.70+.5),-1.,1.);float seat=rb(vec3(sx,p.y-.02-.035*cos(sx*4.)*cos((p.z-.12)*3.),p.z-.12),vec3(.342,.13,.44),.10);if(seat<r.x)r=vec2(seat,3.);
 float base=rb(p-vec3(0.,-.24,.03),vec3(1.32,.12,.48),.05);base=min(base,length(vec3(ax-1.14,max(abs(p.y+.45)-.10,0.),abs(p.z-.03)-.34))-.045);if(base<r.x)r=vec2(base,4.);
 float dark=rb(p-vec3(0.,-.46,-.02),vec3(1.05,.12,.30),.02);if(dark<r.x)r=vec2(dark,5.);return r;}
vec2 map(vec3 p){vec2 r=body(p);if(r.x<.12&&uCut>0.&&r.y<4.5){vec2 g=gash(p);r.x+=.016*g.x*(1.-smoothstep(1.5,3.,uDmg));r.x-=g.x*smoothstep(1.5,4.,uDmg)*(.030+.045*fbm(vec2(dot(p-uAt,uTx),dot(p-uAt,uTy))*9.));}return r;}
vec3 turn(vec3 p){float c=cos(uYaw),s=sin(uYaw);p.xz=mat2(c,s,-s,c)*p.xz;c=cos(uTilt);s=sin(uTilt);p.xy=mat2(c,-s,s,c)*p.xy;return p;}
void main(){vec3 ro=vec3(${EYE.map(x=>x.toFixed(2)).join(',')}),f=normalize(vec3(0.,.10,0.)-ro),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);
 vec3 rd=normalize(f*length(ro)+r*q0.x*${HALF.toFixed(3)}+u*q0.y*${(HALF/ASPECT).toFixed(4)});vec3 fo=ro-rd*((ro.y+.60)/rd.y);
 vec3 a=turn(ro),d=turn(rd);float t=4.2,near=9.,tn=0.,cov=1.,px=length(vec2(dFdx(q0.x),dFdy(q0.x)))*${HALF.toFixed(3)};vec2 h=vec2(1.,0.);
 for(int i=0;i<76;i++){h=map(a+d*t);if(h.x<.0012)break;if(h.x<near){near=h.x;tn=t;}t+=h.x*.78;if(t>8.)break;}
 float sh=.62*exp(-pow(abs(fo.x)/1.45,4.)-pow(abs(fo.z)/.75,2.))*step(rd.y,0.);
 sh*=smoothstep(-1.,-.72,q0.y);
 // A ray that only grazes the edge is shaded where it came closest, or the outline is a staircase.
 if(t>8.||h.x>.02){cov=smoothstep(px*1.3,0.,near);if(cov<=0.){o=vec4(0.,0.,0.,sh*uShow);return;}t=tn;h=map(a+d*t);}
 vec3 p=a+d*t;vec2 e=vec2(.0022,0.);float m0=map(p).x;vec3 N=normalize(vec3(map(p+e.xyy).x,map(p+e.yxy).x,map(p+e.yyx).x)-m0);
 float occ=clamp(body(p+N*.10).x/.10,0.,1.)*.6+.4*clamp(body(p+N*.26).x/.26,0.,1.);
 float dn=smoothstep(0.,.6,uM),fz=1.-max(dot(N,-d),0.);vec3 L=normalize(vec3(-.55,.85,.65));float df=max(dot(N,L),0.);
 vec3 base=mix(mix(vec3(.70,.40,.39),vec3(.42,.20,.27),uN),vec3(.30,.025,.045),dn),sheen=mix(mix(vec3(1.,.84,.80),vec3(.88,.74,.82),uN),vec3(.85,.30,.28),dn);
 float nap=.90+.20*fbm(p.xy*7.+p.z*5.);vec3 c=base*nap*(.20+.95*df)+sheen*pow(fz,2.6)*.55*(.4+.6*df)+studio(reflect(d,N),1.)*.10*nap;
 if(h.y<1.5){vec3 q=p-vec3(0.,.34,-.36);q.y-=.07*cos(q.x*2.5);vec2 k=crease(q.xy);float fr=smoothstep(.10,.16,q.z);c*=1.-fr*.35*exp(-k.x*k.x*260.);c=mix(c,mix(vec3(.80,.66,.48),vec3(.62,.34,.20),dn)*(.35+1.1*df),fr*smoothstep(.085,.06,k.y));}
 if(h.y>3.5&&h.y<4.5&&p.y<-.36)c=mix(vec3(.30,.20,.12),vec3(.06,.03,.03),dn)*(.3+df)+studio(reflect(d,N),1.)*.5;
 c*=mix(.25,1.,occ);
 vec2 g=h.y<4.5?gash(p):vec2(0);if(g.y>0.){float fl=smoothstep(1.2,2.6,uDmg);vec3 fluff=mix(vec3(.96,.92,.85),vec3(.86,.74,.68),dn)*(.40+.65*df)*(.60+.55*fbm(vec2(dot(p-uAt,uTx),dot(p-uAt,uTy))*20.));c*=1.-.45*g.y*(1.-g.x);c=mix(c,mix(vec3(.025,.008,.012),fluff,fl),g.x);}
 vec3 glow=mix(mix(vec3(.55,1.,.95),vec3(.92,.88,1.),uN),vec3(1.,.34,.16),dn);float hv=h.y<1.5?uHov.x:h.y<2.5?uHov.y:h.y<3.5?uHov.z:uHov.w,any=max(max(uHov.x,uHov.y),max(uHov.z,uHov.w));
 if(h.y>4.5){c=vec3(.006,.002,.004);float ex=p.x+.30+.10*sin(uT*.5);vec2 k=vec2(abs(ex)-.085,p.y+.45);k.y-=k.x*.25*sign(1.);float al=smoothstep(1.,.75,length(k*vec2(17.,27.*(1.+8.*pow(max(sin(uT*1.1),0.),40.)))));vec3 ey=mix(vec3(.95,.85,.10),vec3(.35,.80,.10),smoothstep(0.,.05,length(k)))*1.3;ey*=smoothstep(.006,.012,abs(k.x));c+=ey*al*uHov.w;}
 else{c*=1.-.38*(any-hv);c+=glow*hv*(.09+.38*pow(fz,2.)+.10*df);}
 c=mix(c,haze(uM),smoothstep(-.30,-.66,p.y)*.35);float al=uShow*smoothstep(-.64,-.54,p.y+.05);
 float edge=smoothstep(0.,1.,clamp(-dot(N,d)/.12,0.,1.));al*=mix(.55,1.,edge)*cov;if(h.y>4.5)al*=smoothstep(1.06,.80,abs(p.x))*smoothstep(-.60,-.44,p.y);o=vec4(c*al,al+(1.-al)*sh*uShow);}`;
const vert=`out vec2 q0;uniform vec4 uRect;void main(){q0=position.xy;gl_Position=vec4(uRect.xy+uRect.zw*position.xy,0.,1.);}`;

// ---- the same shape for the pointer, without the upholstery
const rb=(x,y,z,a,b,c,r)=>{x=Math.abs(x)-a+r;y=Math.abs(y)-b+r;z=Math.abs(z)-c+r;return Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(Math.max(x,y,z),0)-r;};
function body([x,y,z]){const ax=Math.abs(x),by=y-.34-.07*Math.cos(x*2.5),bz=z+.36,sx=x-.7*Math.max(-1,Math.min(1,Math.floor(x/.7+.5)));
 const cx=Math.hypot(ax-1.25,y-.34)-.15,cz=Math.abs(z-.03)-.46;
 return[[Math.min(rb(x,by,bz,1.1,.44,.17,.14),Math.hypot(by-.42,bz+.05)-.15+(ax>1.1?.5:0)),0],
  [Math.min(rb(ax-1.23,y+.03,z-.03,.15,.36,.5,.09),Math.min(Math.max(cx,cz),0)+Math.hypot(Math.max(cx,0),Math.max(cz,0))-.06),1],
  [rb(sx,y-.02-.035*Math.cos(sx*4)*Math.cos((z-.12)*3),z-.12,.342,.13,.44,.1),2],
  [Math.min(rb(x,y+.24,z-.03,1.32,.12,.48,.05),rb(x,y+.46,z+.02,1.25,.14,.38,.02)),3]].reduce((a,b)=>b[0]<a[0]?b:a);}
const add=(a,b,k)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const DEFAULT={back:[-.42,.42,-.19],arms:[1.25,.08,.53],seat:[.62,.08,.50],under:[-.55,-.24,.51]};

export function makeSofa(){
 const U={uRect:{value:new T.Vector4()},uT:{value:0},uM:{value:0},uN:{value:0},uK:{value:0},uShow:{value:0},uYaw:{value:0},uTilt:{value:0},uDmg:{value:0},uCut:{value:0},uHov:{value:new T.Vector4()},uAt:{value:new T.Vector3()},uTx:{value:new T.Vector3(1,0,0)},uTy:{value:new T.Vector3(0,1,0)},uTn:{value:new T.Vector3(0,0,1)}};
 const m=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:vert,fragmentShader:frag,uniforms:U,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),m);mesh.frustumCulled=false;const sc=new T.Scene(),c=new T.Camera();sc.add(mesh);
 let show=0,dmg=0,cut=0,box=null,cutting=false;
 const turn=([x,y,z])=>{let s=Math.sin(U.uYaw.value),k=Math.cos(U.uYaw.value);[x,z]=[k*x-s*z,s*x+k*z];s=Math.sin(U.uTilt.value);k=Math.cos(U.uTilt.value);return[k*x+s*y,-s*x+k*y,z];};
 function cast(ro,rd){let t=4;for(let i=0;i<90&&t<8.5;i++){const p=add(ro,rd,t),[d,id]=body(p);if(d<.004)return{p,id};t+=d*.85;}return null;}
 // qx, qy run -1..1 across the sofa's box, y up.
 function ray(qx,qy){const f=unit(add([0,.1,0],EYE,-1)),r=unit(cross(f,[0,1,0])),u=cross(r,f),L=Math.hypot(...EYE);return cast(turn(EYE),turn(unit(add(add(f.map(v=>v*L),r,qx*HALF),u,qy*HALF/ASPECT))));}
 return{U,hover:null,want:false,get box(){return box;},get show(){return show;},ASPECT,
  at(x,y){if(!box||show<.6)return null;const h=ray((x-box.x)/box.w*2-1,1-(y-box.y)/box.h*2);return h&&{...h,part:PARTS[h.id]};},
  // The first cut goes where the pointer was, or to the usual place when a word button was used.
  scratch(part,hit){const ro=turn(EYE);let h=hit;if(!h){h=cast(ro,unit(add(DEFAULT[part],ro,-1)))||{p:DEFAULT[part]};}
   const p=h.p,b=body(p)[0],e=.004,n=unit([0,1,2].map(i=>{const q=[...p];q[i]+=e;return body(q)[0]-b;})),up=n[1]>.8?[0,0,-1]:[0,1,0],y=unit(add(up,n,-dot(up,n))),x=cross(y,n);
   U.uAt.value.set(...p);U.uTn.value.set(...n);U.uTy.value.set(...y);U.uTx.value.set(...x);dmg=U.uDmg.value=0;cut=0;cutting=true;},
  worsen(n){dmg=n;},reset(){dmg=cut=U.uDmg.value=0;cutting=false;},
  tick(dt,{t,m,n,k,lx,still,place}){show+=Math.max(-dt*1.3,Math.min(dt*.9,(this.want?1:0)-show));if(show<=0&&!this.want){box=null;return;}
   if(place){if(!box)box={...place};else for(const i in box)box[i]+=(place[i]-box[i])*(1-Math.exp(-dt*5));}
   if(cutting)cut=still?1:Math.min(1,cut+dt*3.6);U.uCut.value=cut;U.uDmg.value+=(dmg-U.uDmg.value)*(1-Math.exp(-dt*(still?60:5)));
   U.uT.value=still?0:t;U.uM.value=m;U.uN.value=n;U.uK.value=k;U.uYaw.value+=((still?0:-lx*.16)-U.uYaw.value)*(1-Math.exp(-dt*3));U.uTilt.value+=((dmg>=4?-.075:0)-U.uTilt.value)*(1-Math.exp(-dt*6));
   PARTS.forEach((p,i)=>{const v=['x','y','z','w'][i],h=U.uHov.value;h[v]+=((this.hover===p?1:0)-h[v])*(1-Math.exp(-dt*9));});},
  draw(gl,W,H,still){if(!box||show<=0)return;const e=show*show*(3-2*show),drop=still?0:(1-e)*box.h*.35;U.uShow.value=e;U.uRect.value.set((box.x+box.w/2)/W*2-1,1-(box.y+drop+box.h/2)/H*2,box.w/W,box.h/H);gl.setRenderTarget(null);gl.render(sc,c);}};
}
