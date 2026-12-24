export const noise=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
`;
// uN runs 0 to 1 from soothing to neutral and stays at 1; uM then runs 0 to 1 from neutral to sinister.
// uK is the corporate world. It overrides the other three, arriving as a left-to-right slide wipe.
export const mood=`
uniform float uN,uK,uBot;
float tick(float t){return floor(t)+smoothstep(0.,.22,fract(t));} // servo time: still, then a quick step
float corp(float x){return smoothstep(0.,.08,uK*1.16-.08-clamp(x,0.,1.));}
vec3 brand(float h){return h<.36?vec3(.02,.30,.78):h<.62?vec3(.0,.62,.86):h<.84?vec3(.48,.76,.10):vec3(1.,.50,.05);}
vec3 smoke(vec3 c){float l=dot(c,vec3(.34,.44,.22));vec3 g=mix(vec3(.085,.09,.125),vec3(.93,.915,.93),pow(clamp(l*1.02,0.,1.),1.75));return mix(g,g*vec3(1.05,.97,.98),smoothstep(.3,.7,l));}
vec3 haze(float m){return mix(mix(mix(vec3(.86,.905,.885),vec3(.47,.475,.53),uN),vec3(.04,.01,.02),m),vec3(.80,.91,1.),uK);}
`;
export const sway=`
vec3 sway(vec3 p,float t,float m){float a=.05*(p.y+4.)*(1.-.5*m);return vec3(sin(t*.45+p.y*.6+p.z)*a,0.,cos(t*.38+p.x*.7)*a*.6);}
`;
export const light=`
float box(vec3 r,vec3 d,float w,float s){return smoothstep(w,w+s,dot(r,normalize(d)));}
vec3 studio(vec3 r,float m){
 vec3 calm=vec3(1.,.97,.93)*box(r,vec3(-.5,.8,.5),.72,.2)*.5+vec3(.75,.9,.88)*box(r,vec3(.9,.1,.3),.8,.15)*.3;
 vec3 dark=vec3(1.,.88,.84)*box(r,vec3(-.6,.8,.45),.90,.045)*.85+vec3(.50,.62,.16)*box(r,vec3(1.,.25,-.05),.86,.12)*.55+vec3(.30,.22,.36)*box(r,vec3(-1.,-.45,.1),.86,.13)*.22+vec3(.62,.03,.05)*box(r,vec3(.1,-1.,.3),.72,.28)*.38;
 return mix(calm,dark,m);}

// Machine: brushed metal under a bright ceiling and a dark horizon. It darkens with the mood, and its lights go from cyan to red.
vec3 steel(vec3 N,vec3 V,float m){vec3 r=reflect(-V,N);float h=r.y*.5+.5;vec3 e=mix(vec3(.24,.28,.33),vec3(.80,.84,.89),smoothstep(.22,1.,h));e*=1.-.40*exp(-(h-.50)*(h-.50)*160.);e+=.24*box(r,vec3(-.5,.6,.62),.90,.09);return mix(e*vec3(.80,.87,.94),e*vec3(.17,.13,.15)+studio(r,1.)*.13,m);}
vec3 lamp(float m){return mix(vec3(.10,.86,1.),vec3(1.7,.16,.05),m);}
`;
export const petalV=`
precision highp float;
in vec3 aO;in vec4 aQ;in vec4 aP;in vec3 aS;
uniform float uT,uM,uG,uSnd,uBlink;uniform mat4 uFl;
out vec3 vW,vN;out vec2 vUv;out vec4 vI;uniform float uOpen,uHit;
${mood}${sway}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
// As a machine the 54 petals take fixed places: six rings of nine. Two in one place would flicker.
float nth(){return floor(aP.y/2.39996+.5);}
float ring(){return floor(nth()/9.);}
vec3 shape(float u,float v){
 float k=aP.x,kind=aS.y,sd=mix(aS.x,.5,uK),L,W,base,c,cup,ruf,w,m=mix(.34*uN,1.,uM),o;
 if(kind<.5){
  o=ss(.1+.42*(1.-k),.42+.5*(1.-k)+.06*sd,uG);
  float br=sin(uT*mix(.55,.95,m)-k*1.6)*.045+uSnd*.10*sin(uT*7.+sd*20.+v*4.)*v;
  L=mix(.72,2.75,pow(k,.95))*mix(1.,mix(.74,1.24,sd),k)*mix(1.,mix(1.,1.5,fract(sd*7.)),m)*mix(.35,1.,o);
  W=mix(.34,.98,k)*mix(.8,1.12,fract(sd*5.))*mix(1.,.62,m);
  base=mix(.55,mix(.42,1.30,pow(k,.7))+.22*(fract(sd*3.)-.5)*k,o)+br;
  c=mix(-1.35,mix(-.65,.75,k)+1.1*(sd-.5)*k,o);
  base=mix(base,mix(.62,1.62,k)+br,m*o);c=mix(c,mix(-.9,-1.15-.75*sd,k),m*o);
  base-=uHit*(.10+.42*k);c-=uHit*.75*k;base+=uOpen*mix(.12,.34,k);c+=uOpen*.45*k;base-=uN*(1.-uM)*.16*k;base-=uBlink*(1.-ss(.1,.4,k))*.75;
  cup=mix(.42,.6,m);ruf=mix(.24,.02,m)*k;
  float prof=mix(pow(max(sin(3.14159*pow(v,1.45)),0.),.62),pow(max(1.-v,0.),.8)*ss(0.,.16,v)*1.3,m);
  c=mix(c,.35+.25*k,uK*o);base=mix(base,mix(.62,1.38,k),uK*o);ruf*=1.-uK;cup=mix(cup,.22,uK);W*=mix(1.,.86,uK);prof=mix(prof,pow(max(sin(3.14159*pow(v,1.25)),0.),.5),uK);
  {float q=ring()/5.;L=mix(L,mix(.78,2.55,q)*mix(.35,1.,o),uBot);W=mix(W,mix(.34,.60,q),uBot);
   base=mix(base,mix(.80,1.46,q)+.05*sin(tick(uT*.9+q*3.)*2.1)+uOpen*.22*k-uHit*.4*k-uBlink*(1.-ss(.1,.4,k))*.75,uBot*o);c=mix(c,.10+.14*q,uBot*o);cup=mix(cup,.12,uBot);ruf*=1.-uBot;prof=mix(prof,clamp(min(.42+v*1.3,(1.-v)*3.4),0.,1.),uBot);}
  float bud=ss(.07+.05*k,.24+.05*k,uG);w=(W*prof+.012)*bud;L*=bud;
 }else if(kind<1.5){
  o=ss(aP.z,aP.z+.22,uG)*(1.-.85*m)*(1.-.25*uN)+uOpen*.15;
  L=.62*ss(aP.z-.06,aP.z+.14,uG)*mix(1.,.55,m);W=.21;base=mix(.25,mix(.6,1.25,k),o);c=mix(-.7,.75,o);cup=.4;ruf=.1;
  w=W*ss(aP.z-.06,aP.z+.14,uG)*pow(max(sin(3.14159*pow(v,1.4)),0.),.65)*mix(1.,.3,m);
 }else if(kind<2.5){
  o=ss(aP.z,aP.z+.16,uG);L=1.25*o;W=.17*o;base=.25;c=.85+.5*sd+m*1.8;cup=-.5;ruf=.05;
  w=W*pow(max(sin(3.14159*pow(v,.8)),0.),1.15)*mix(1.,.45,m);
 }else{
  o=ss(.5,.85,uG);L=mix(.5,.95,sd)*o;W=.011;base=mix(.5,.95,k)+.05*sin(uT*.8+sd*30.);c=mix(-.4,-1.1,m);cup=0.;ruf=0.;
  w=W+.034*ss(.9,.96,v)*sqrt(max(1.-(v-.96)*(v-.96)/.002025,0.));
 }
 if(abs(c)<.02)c=.02;
 float th=base+c*v;
 float r=L*(cos(base)-cos(th))/c,z=L*(sin(th)-sin(base))/c;
 vec2 inn=vec2(-cos(th),sin(th));
 float e=u*u;
 float off=cup*e*w+ruf*e*v*sin(v*15.+u*2.5+sd*40.+uT*.5)+ (kind<.5?.018*k*sin(u*9.+sd*9.)*v*(1.-uBot)+uBot*.20*(1.-abs(u))*w:0.);
 r+=inn.x*off;z+=inn.y*off;
 float R=(kind<.5)?mix(.26,.36,k):(kind>2.5?.3:.02);
 float ph=aP.y+(kind<.5?m*1.05*v*v*o*(1.-uBot):0.);
 // They travel to the nearest turn of their place, and neighbouring rings then turn against each other.
 if(kind<.5&&uBot>0.){float q=ring(),odd=mod(q,2.),to=(mod(nth(),9.)+.5*odd)*6.28318/9.+(odd*2.-1.)*.26*sin(tick(uT*.55)*.7);to+=6.28318*floor((ph-to)/6.28318+.5);ph=mix(ph,to,uBot);}
 vec2 rd=vec2(cos(ph),sin(ph));
 return vec3(rd*(r+R)+vec2(-rd.y,rd.x)*u*w,z-(kind<.5?k*.35:0.)+(kind<.5?.17*v*(.35+k)*sin(uT*.62-k*3.6)*uG*(1.-uBot):0.))*aP.w;
}
void main(){
 float u=position.x,v=position.y;
 vec3 p=shape(u,v),pu=shape(u+.03,v)-shape(u-.03,v),pv=shape(u,min(v+.02,1.))-shape(u,max(v-.02,0.));
 vec3 n=cross(pu,pv);n=length(n)>1e-9?normalize(n):vec3(0,0,1);
 bool main_=aS.y<.5||aS.y>2.5;
 vec3 w;
 if(main_){w=(uFl*vec4(p,1.)).xyz;n=mat3(uFl)*n;}
 else{w=rot(aQ,p)+aO+sway(aO,uT,uM);n=rot(aQ,n);}
 vW=w;vN=normalize(n);vUv=vec2(u,v);vI=vec4(aP.x,aS);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 if((aS.y>.5&&aS.y<2.5&&uG<=aP.z-.05)||(aS.y>2.5&&uG<.51)||(aS.y<.5&&uG<.072+.05*aP.x))gl_Position=vec4(2.,2.,2.,1.);
}`;
export const petalF=`
precision highp float;
in vec3 vW,vN;in vec2 vUv;in vec4 vI;out vec4 o;
uniform float uT,uM,uSnd;uniform vec3 uCam;uniform vec3 uC;
${noise}${light}${mood}
void main(){
 vec3 V=normalize(uCam-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 float k=vI.x,sd=vI.y,kind=vI.z,tone=vI.w,v=vUv.y,u=vUv.x;
 // the change travels along each petal rather than fading everywhere at once
 float m=smoothstep(0.,1.,clamp(uM*1.9-(1.-v)*.35-.5*vn(vUv*3.+sd*20.),0.,1.));
 float vein=pow(1.-abs(2.*fract(u*(7.-3.*v)+.35*sin(v*4.)+.5)-1.),7.)*.5+.5*pow(vn(vec2(u*34.,v*2.5+sd*9.)),3.);
 vec3 key=normalize(vec3(-.55,.75,.75)),back=normalize(vec3(.5,.35,-.8));
 float d=dot(N,key)*.5+.5,tr=pow(clamp(dot(-N,key)*.5+.5,0.,1.),2.)+.5*pow(max(dot(-V,back)*.5+.5,0.),4.);
 float fr=pow(1.-max(dot(N,V),0.),3.);
 float ao=mix(.42,1.,smoothstep(0.,.62,v+.12*k))*mix(.86,1.,k);
 vec3 a,b,t;
 if(kind<.5){a=vec3(.70,.20,.29);b=mix(vec3(.96,.71,.68),vec3(.98,.80,.72),sd);t=mix(vec3(1.,.93,.87),vec3(.93,.95,.88),smoothstep(.6,1.,sd));}
 else if(kind<1.5){a=mix(vec3(.62,.24,.36),vec3(.78,.52,.26),tone);b=mix(vec3(.95,.74,.76),vec3(.99,.90,.76),tone);t=vec3(1.,.97,.93);}
 else if(kind<2.5){a=vec3(.16,.33,.31);b=vec3(.36,.55,.48);t=vec3(.68,.80,.68);}
 else{a=vec3(.86,.55,.40);b=vec3(.97,.78,.55);t=vec3(.80,.42,.20);}
 vec3 calm=mix(mix(a,b,smoothstep(.02,.52,v)),t,smoothstep(.48,1.,v));
 calm*=1.-.13*vein*(1.-v*.5);
 calm*=mix(vec3(.50,.42,.54),vec3(1.0),smoothstep(.15,.95,d))*ao*mix(1.,.80,smoothstep(-.35,-1.1,vW.y)*step(kind,.5));
 calm+=vec3(1.,.60,.48)*tr*.10+fr*vec3(.9,.95,.92)*.14+studio(reflect(-V,N),0.)*.10;
 vec3 H0=normalize(key+V);vec3 neu=smoke(calm*mix(.55,1.08,d));neu*=mix(.80,1.,ao);
 neu+=vec3(.60,.62,.72)*pow(max(dot(N,H0),0.),14.)*.34*ao+fr*vec3(.80,.80,.92)*.30+vec3(.30,.12,.13)*(1.-smoothstep(.0,.38,v))*step(kind,.5)*.45;
 calm=mix(calm,neu,smoothstep(0.,1.,clamp(uN*1.8-(1.-v)*.4-.4*sd,0.,1.)));
 vec3 da=vec3(.045,.008,.022),dt=mix(vec3(.070,.003,.011),vec3(.026,.012,.036),step(.72,sd));
 if(kind>.5&&kind<2.5){da=vec3(.02,.018,.02);dt=vec3(.07,.05,.05);}
 vec3 dark=mix(da,dt,smoothstep(.2,1.,v))*mix(.25,1.4,d*d)*ao;
 vec3 H=normalize(key+V);float sat=pow(max(dot(N,H),0.),9.);if(kind<.5)dark+=mix(vec3(.21,.12,.125),vec3(.16,.135,.19),step(.72,sd))*sat*ao+vec3(.022,.004,.007)*pow(d,3.)*ao;
 vec3 Nw=normalize(N+.12*vec3(vn(vUv*vec2(9.,26.)+sd*7.)-.5,vn(vUv*vec2(13.,22.)+sd*3.)-.5,0.));
 dark+=studio(reflect(-V,Nw),1.)*mix(.12,1.,fr)*ao;if(kind>.5&&kind<2.5)dark*=.45;
 float pulse=.5+.5*sin(v*9.-uT*2.2+sd*2.);
 if(kind<.5)dark+=vec3(.75,.04,.03)*pow(vein,2.)*.7*(1.-smoothstep(.05,.72,v))*(.35+.9*pulse*pulse+uSnd*1.5);
 if(kind>2.5)dark=mix(vec3(.12,.0,.01),vec3(1.5,.16,.05),smoothstep(.86,.95,v));
 dark+=fr*vec3(.42,.09,.08)*.55;
 vec3 c=mix(calm,dark,m);
 // It converts panel by panel, from the heart outwards.
 {float B=smoothstep(0.,1.,clamp(uBot*2.1-.55*v-.5*h21(floor(vec2(u*2.+4.,v*8.))+floor(sd*40.)),0.,1.));if(B>0.){
  float gr=vn(vec2(u*70.+sd*50.,v*2.5)),row=fract(v*3.+.5)-.5,au=abs(u);vec3 s=steel(normalize(N+vec3(gr-.5,.4*(gr-.5),0.)*.16),V,m)*mix(.50,1.05,d)*mix(.6,1.,ao);
  float seam=max(1.-smoothstep(.010,.026,abs(row)),1.-smoothstep(.02,.05,au));s*=1.-.72*seam;s+=mix(vec3(.30,.34,.38),vec3(.20,.04,.03),m)*smoothstep(.84,.95,au);
  s*=1.-.6*(1.-smoothstep(.010,.018,length(vec2((au-.74)*.22,(abs(row)-.10)/3.))));
  float path=abs(au-mix(.30,.50,smoothstep(.46,.54,fract(v*1.5+sd)))),run=pow(.5+.5*sin(v*11.-uT*3.4+sd*6.28),10.);
  vec3 lit=lamp(m)*(1.-smoothstep(.018,.045,path))*(.30+1.5*run+uSnd*1.6)*smoothstep(.02,.12,v)*(1.-smoothstep(.80,.92,v))*mix(.45,1.,k);
  if(kind<.5)s+=lit;else if(kind<1.5)s+=lamp(m)*smoothstep(.80,.98,v)*.8;else if(kind<2.5)s*=.62;else s=mix(s*.7,lamp(m)*1.5,smoothstep(.86,.95,v));
  c=mix(c,s,B);}}
 {float K=corp(vW.x/13.+.5);if(K>0.){
  vec3 bc=kind<.5?mix(mix(vec3(1.,.50,.05),vec3(.0,.66,.90),smoothstep(.10,.22,k)),vec3(.02,.28,.78),smoothstep(.45,.70,k)):kind<1.5?brand(tone):kind<2.5?vec3(.25,.66,.12):vec3(1.,.78,.10);
  vec3 pc=bc*mix(.52,1.12,d)*mix(.72,1.,smoothstep(0.,.35,v));pc=mix(pc,vec3(1.),.42*smoothstep(.45,1.,v)*step(kind,1.5));
  vec3 RR=reflect(-V,N);pc+=vec3(.75)*smoothstep(.80,.86,dot(RR,normalize(vec3(-.35,.75,.6))))+fr*vec3(.7,.85,1.)*.45;c=mix(c,pc,K);}}
 float dep=smoothstep(-.6,-4.5,vW.z);
 c=mix(c,haze(uM),dep*.72);
 o=vec4(c,uCam.z-vW.z);
}`;
export const tubeV=`
precision highp float;
in vec3 aN;in vec2 aB;uniform float uT,uM,uG,uRoot;out vec3 vW,vN;out float vB;
${sway}
void main(){
 vec3 p=position;float s=smoothstep(aB.x,aB.x+.09,uG);
 float knot=1.+uRoot*.35*sin(aB.x*140.+p.x*3.)*sin(aB.x*61.);
 vec3 off=uRoot>.5?vec3(sin(uT*.7+p.y*1.7+aB.x*9.),cos(uT*.6+p.x*1.5+aB.x*7.),sin(uT*.5+p.x))*.12*aB.x:sway(p,uT,uM);
 p+=off+aN*aB.y*s*knot;
 vW=p;vN=aN;vB=aB.x;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const tubeF=`
precision highp float;in vec3 vW,vN;in float vB;out vec4 o;uniform float uT,uM,uRoot,uG;uniform vec3 uCam;
${noise}${light}${mood}
void main(){
 vec3 V=normalize(uCam-vW),N=normalize(vN);float d=dot(N,normalize(vec3(-.5,.7,.6)))*.5+.5,fr=pow(1.-max(dot(N,V),0.),3.);
 vec3 calm=mix(vec3(.13,.29,.29),vec3(.50,.66,.54),d*d)+fr*.2;calm=mix(calm,smoke(calm*.9),uN);
 N=normalize(N+.35*vec3(vn(vW.xy*9.)-.5,vn(vW.yx*8.+4.)-.5,0.));
 vec3 dark=mix(vec3(.008,.004,.007),vec3(.09,.018,.03),d*d)+studio(reflect(-V,N),1.)*(.22+.7*fr);
 dark+=uRoot*vec3(.9,.04,.03)*.5*pow(.5+.5*sin(vB*42.-uT*2.4),12.)*(1.-vB);
 vec3 c=mix(calm,dark,max(uRoot,uM));
 {float B=smoothstep(0.,1.,clamp(uBot*1.8-.8*vB,0.,1.))*(1.-uRoot);if(B>0.){float rib=fract(vB*46.);vec3 s=steel(N,V,uM)*mix(.35,.9,d)*mix(.35,1.,smoothstep(.0,.22,rib)*smoothstep(1.,.78,rib));s+=lamp(uM)*pow(.5+.5*sin(vB*30.-uT*2.6),24.)*.9;c=mix(c,s,B);}}
c=mix(c,vec3(.22,.60,.12)*mix(.55,1.15,d)+.35*smoothstep(.82,.88,d),corp(vW.x/13.+.5)*(1.-uRoot));
 c=mix(c,haze(uM),smoothstep(-.6,-4.5,vW.z)*.72);o=vec4(c,uCam.z-vW.z);
}`;
export const eyeV=`out vec3 vW,vN;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const eyeF=`
precision highp float;in vec3 vW,vN;out vec4 o;uniform float uT,uM,uSnd,uBorn,uNear,uHit,uCat,uPup,uGoat;uniform vec3 uCam,uLook;
${noise}${light}${mood}
void main(){
 vec3 N=normalize(vN),V=normalize(uCam-vW),L=normalize(uLook);
 vec3 X=normalize(cross(vec3(0,1,0),L)),Y=cross(L,X);
 float r=acos(clamp(dot(N,L),-1.,1.)),a=atan(dot(N,Y),dot(N,X));
 float pu=mix(.30,.15,uM)*(1.+.12*sin(uT*.6)+uSnd*.5+.45*uNear)*(1.-.72*uHit),ir=.86;
 float q=clamp((r-pu)/(ir-pu),0.,1.);
 float f=vn(vec2(a*14.+sin(r*9.)*.6,r*5.))*.6+vn(vec2(a*38.,r*3.+2.))*.4;f=mix(f,vn(vec2(-a*14.,r*5.)),0.);
 vec3 ci=mix(mix(vec3(.93,.70,.46),vec3(.36,.60,.56),smoothstep(.05,.45,q)),vec3(.10,.24,.30),smoothstep(.5,1.,q))*(.62+.8*f);
 ci=mix(ci,vec3(.72,.82,.79),.38);vec3 cs=mix(ci,vec3(.97,.94,.92)*(.75+.25*dot(N,V)),smoothstep(ir-.04,ir+.1,r));
 cs=mix(vec3(.07,.13,.15),cs,smoothstep(pu-.09,pu+.09,r));
 {vec3 sil=mix(vec3(.30,.31,.38),vec3(.93,.92,.95),f)*mix(1.1,.35,smoothstep(.35,1.,q));sil=mix(sil,vec3(.94,.70,.42),.55*(1.-smoothstep(0.,.28,q)));sil=mix(sil,vec3(.87,.86,.90)*(.7+.3*dot(N,V)),smoothstep(ir-.04,ir+.1,r));sil=mix(vec3(.025,.025,.04),sil,smoothstep(pu-.05,pu+.05,r));cs=mix(cs,sil,uN);}
 vec3 di=mix(vec3(1.7,.42,.10),vec3(.62,.015,.03),smoothstep(0.,.4,q))*(.25+1.5*f*f)*(1.-.75*smoothstep(.45,1.,q));
 di=mix(di,vec3(.015,.004,.008),smoothstep(ir-.1,ir+.05,r));
 di=mix(vec3(.02,0.,0.),di,smoothstep(pu-.05,pu+.05,r));
 di+=vec3(2.4,.75,.35)*exp(-r*r*260.)*(1.+uSnd*3.)+vec3(1.4,.08,.03)*exp(-r*r*34.)*.8;
 vec3 c=mix(cs,di,uM);c+=studio(reflect(-V,N),uM)*mix(.8,.55,uM);
 {vec3 fk=mix(vec3(.25,.78,1.),vec3(.0,.28,.80),smoothstep(.1,.95,q))*(.75+.5*f);fk=mix(fk,vec3(1.),smoothstep(ir-.05,ir+.03,r));fk=mix(vec3(.01,.03,.10),fk,smoothstep(pu+.06,pu+.10,r));
  vec2 s1=vec2(dot(N,X),dot(N,Y))-vec2(-.20,.24),s2=vec2(dot(N,X),dot(N,Y))-vec2(.20,-.16);fk=mix(fk,vec3(1.35),smoothstep(.15,.12,length(s1))+smoothstep(.07,.05,length(s2)));c=mix(c,fk,uK);}
 if(uCat>0.){vec2 e=vec2(dot(N,X),dot(N,Y));float sw=mix(.075,.60,uPup)*(1.+.25*uSnd),sh=mix(.80,.66,uPup),sl=length(e/vec2(sw*sqrt(max(1.-e.y*e.y/(sh*sh),.02))*.5+sw*.5,sh));
  float rr=length(e);vec3 ct=mix(vec3(1.25,.80,.16),vec3(.42,.66,.16),smoothstep(.25,.85,rr))*(.45+.95*f);ct+=vec3(.9,.75,.25)*exp(-max(sl-1.,0.)*7.)*.45;ct*=1.-.85*smoothstep(.80,.96,rr);
  ct=mix(vec3(.012,.010,.014),ct,smoothstep(.93,1.10,sl));ct+=vec3(1.5)*smoothstep(.13,.09,length(e-vec2(-.24,.36)))+studio(reflect(-V,N),uM)*.35;c=mix(c,ct,uCat);}
 // A goat's: a pale gold iris and a level bar, which stays level however the head turns.
 if(uGoat>0.){vec2 e=vec2(dot(N,X),dot(N,Y));float rr=length(e);vec2 b=vec2(.46,.105+.05*uNear+.03*uSnd),qq=abs(e)-b+.085;float bar=length(max(qq,0.))+min(max(qq.x,qq.y),0.)-.085;
  vec3 gt=mix(vec3(1.10,.84,.40),vec3(.70,.50,.22),smoothstep(.30,.86,rr))*(.55+.75*f);gt=mix(gt,gt*vec3(.88,.92,1.04),uN*(1.-uM)*.6);gt=mix(gt,gt*vec3(1.05,.52,.26),uM);gt*=.62+.38*smoothstep(.0,.16,bar);gt*=1.-.88*smoothstep(.80,.95,rr);
  gt=mix(vec3(.014,.012,.018),gt,smoothstep(-.012,.022,bar));gt+=vec3(1.4)*smoothstep(.12,.08,length(e-vec2(-.26,.36)))+studio(reflect(-V,N),uM)*.35;c=mix(c,gt,uGoat);}
 // A machine's: a lens, with seven aperture blades and a ring of lights that sweeps.
 if(uBot>0.){vec2 e=vec2(dot(N,X),dot(N,Y));float rr=length(e),an=atan(e.y,e.x),s=6.28318/7.,ap=mix(.27,.17,uM)*(1.+.4*uNear+.35*uSnd-.5*uHit)*(1.+.10*sin(tick(uT*.8)*2.3));
  float tw=an+tick(uT*.8)*.12,hx=rr*cos(mod(tw,s)-s*.5),bl=mod(tw+(rr-ap)*1.9,s);vec3 lc=lamp(uM);
  vec3 b=mix(vec3(.035,.045,.06),vec3(.20,.25,.30),bl/s)*(.6+.7*smoothstep(ap,.62,rr));b*=1.-.7*(1.-smoothstep(.0,.035,min(bl,s-bl)*rr));
  vec3 gl=vec3(.004,.008,.014)+mix(vec3(.10,.16,.42),vec3(.40,.05,.03),uM)*smoothstep(.0,ap,rr)*.35+lc*exp(-rr*rr*170.)*1.6;b=mix(gl,b,smoothstep(ap-.012,ap+.012,hx));b+=lc*.5*exp(-abs(hx-ap)*70.);
  float led=smoothstep(.28,.18,abs(fract(an/6.28318*28.)-.5))*smoothstep(.030,.018,abs(rr-.70)),swp=pow(.5+.5*cos(an-uT*1.5),8.);b=mix(b,vec3(.02,.025,.03),smoothstep(.63,.65,rr));b+=lc*led*(.22+1.6*swp);
  b=mix(b,steel(N,V,uM)*.9,smoothstep(.765,.785,rr));b*=1.-.6*(1.-smoothstep(.008,.02,abs(rr-.86)));
  b+=vec3(.9,.97,1.)*smoothstep(.13,.10,length((e-vec2(-.26,.30))*vec2(1.,1.5)))*.8+vec3(.5,.4,.9)*smoothstep(.07,.03,length(e-vec2(.20,-.22)))*.35;c=mix(c,b,uBot);}
 c*=mix(.5,1.,smoothstep(.0,.65,dot(N,V)));
 o=vec4(mix(vec3(.0863,.1490,.1647),c,uBorn),uCam.z-vW.z);
}`;
export const quadV=`out vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const f=(b)=>`precision highp float;in vec2 uv0;out vec4 o;\n${b}`;
export const adv=f(`uniform sampler2D uV,uS;uniform vec2 uPx;uniform float uDt,uDis;void main(){vec2 c=uv0-uDt*texture(uV,uv0).xy*uPx;o=texture(uS,c)*uDis;}`);
export const force=f(`uniform sampler2D uV;uniform vec4 uP;uniform vec2 uD;uniform float uA,uT,uM;${noise}
void main(){vec2 v=texture(uV,uv0).xy;vec2 p=uv0;p.x*=uA;vec2 q=vec2(uP.x*uA,uP.y);v+=uD*exp(-dot(p-q,p-q)*180.);
 float e=.02;vec2 s=p*2.6+vec2(0.,uT*.05);float a=fbm(s+vec2(e,0)),b=fbm(s-vec2(e,0)),c=fbm(s+vec2(0,e)),d=fbm(s-vec2(0,e));
 v+=vec2(c-d,b-a)/e*mix(.16,.42,uM);v.y-=uM*.35*texture(uV,uv0).z;o=vec4(v,0,1);}`);
export const div=f(`uniform sampler2D uV;uniform vec2 uPx;void main(){float l=texture(uV,uv0-vec2(uPx.x,0)).x,r=texture(uV,uv0+vec2(uPx.x,0)).x,b=texture(uV,uv0-vec2(0,uPx.y)).y,t=texture(uV,uv0+vec2(0,uPx.y)).y;o=vec4(.5*(r-l+t-b));}`);
export const jac=f(`uniform sampler2D uP,uD;uniform vec2 uPx;void main(){o=vec4((texture(uP,uv0-vec2(uPx.x,0)).x+texture(uP,uv0+vec2(uPx.x,0)).x+texture(uP,uv0-vec2(0,uPx.y)).x+texture(uP,uv0+vec2(0,uPx.y)).x-texture(uD,uv0).x)*.25);}`);
export const grad=f(`uniform sampler2D uP,uV;uniform vec2 uPx;void main(){vec2 v=texture(uV,uv0).xy;v-=.5*vec2(texture(uP,uv0+vec2(uPx.x,0)).x-texture(uP,uv0-vec2(uPx.x,0)).x,texture(uP,uv0+vec2(0,uPx.y)).x-texture(uP,uv0-vec2(0,uPx.y)).x);o=vec4(v,0,1);}`);
export const ink=f(`uniform sampler2D uS,uTx;uniform float uTi,uFo;uniform vec4 uP;uniform float uA,uT,uM,uG;${noise}
void main(){vec4 c=texture(uS,uv0);vec2 p=vec2(uv0.x*uA,uv0.y);vec2 q=vec2(uP.x*uA,uP.y);
 c.x+=uP.z*.22*exp(-dot(p-q,p-q)*420.);
 for(int i=0;i<4;i++){float f=float(i);vec2 e=vec2(uA*(.5+.42*sin(uT*.13+f*1.7)),.5+.36*cos(uT*.11+f*2.3));float g=exp(-dot(p-e,p-e)*170.)*.045*uG;c.x+=g*step(f,1.5);c.y+=g*step(1.5,f);}
 float top=exp(-(uv0.y-1.02)*(uv0.y-1.02)*169.)*.012*uM*step(.7,fract(sin(floor(uv0.x*22.)*91.7+floor(uT*.4))*431.));c.x+=top;
 c.x+=texture(uTx,uv0).r*uTi;{float fb=exp(-(uv0.y-.97)*(uv0.y-.97)*60.)*smoothstep(.35,.65,h21(vec2(floor(uv0.x*9.),1.)));c.y+=uFo*.12*fb;c.x+=uFo*.07*fb;}
 c.xy*=mix(1.,.992,uM);o=clamp(c,0.,3.);}`);
export const bg=f(`uniform sampler2D uS;uniform float uT,uM,uR,uA;uniform vec2 uC;uniform float uZ,uFar,uMush;${noise}${mood}
// The mushrooms' forest: ranks of trunks fading into mist. i is the rank, nearest last.
float trunks(vec2 q,float i){float n=mix(9.,3.4,i/3.),x=q.x*n+i*7.3+.10*sin(q.y*2.6+i*2.),c=0.;for(int j=-1;j<=1;j++){float k=floor(x)+float(j),h=h21(vec2(k,i+3.)),w=mix(.07,.20,h21(vec2(k,i+9.)));float d=abs(x-k-.2-.6*h-(h-.5)*.5*q.y)-w*(1.+.8*exp(-q.y*9.))-.018*vn(vec2(q.y*24.,k));c=max(c,smoothstep(.022,-.022,d)*step(.22,h));}return c;}
vec3 forest(vec3 c,vec2 uv){vec2 q=((uv-vec2(.5,.165))*uZ)*vec2(uA,1.);float y=max(q.y,0.);
 for(int i=0;i<4;i++){float f=float(i)/3.,t=trunks(vec2(q.x,y),float(i))*mix(.40,.80,f)*smoothstep(-.02,.30+.12*f,y+.10*fbm(vec2(q.x*2.+uT*.02,f*9.)));t*=mix(1.,smoothstep(.10,.75,abs(q.x)),.35+.5*f);
  vec3 k=mix(mix(vec3(.80,.875,.85),vec3(.50,.645,.615),f),mix(vec3(.45,.45,.52),vec3(.14,.145,.20),f),uN);k=mix(k,mix(vec3(.10,.022,.022),vec3(.010,.004,.007),f),uM);c=mix(c,k,t);}
 float s=q.x*.92+q.y*.55;c+=mix(vec3(.10,.095,.07),vec3(.05,.05,.065),uN)*(1.-uM)*smoothstep(.52,.80,vn(vec2(s*4.2+uT*.02,1.)))*smoothstep(0.,.9,y);return c;}

// One rank of towers. Returns coverage in x, lit windows in y, beacon in z.
vec3 rank(vec2 q,float n,float sd,float hmax,float rise){
 float cx=q.x*n+sd*17.,i=floor(cx),f=fract(cx),h=h21(vec2(i,sd)),h2=h21(vec2(i,sd+5.));
 float side=smoothstep(.10,.60,abs((i+.5-sd*17.)/n));float H=(.05+hmax*(.25+.75*h)*(.30+.70*side))*rise;
 float a=.06+.16*h2,b=.95-.14*h;float st=step(.55,h2)*.18*step(H*.72,q.y);
 float in_=smoothstep(a+st-.012*n*.1,a+st+.012*n*.1,f)*(1.-smoothstep(b-st-.012*n*.1,b-st+.012*n*.1,f));
 float c=in_*step(q.y,H);
 vec2 g=vec2(f*floor(75./n),q.y*105.);vec2 gi=floor(g),gf=fract(g);float w=step(.965,h21(gi+vec2(i*31.,sd*9.)))*step(.25,gf.x)*step(gf.x,.8)*step(.30,gf.y)*step(gf.y,.85)*step(.02,q.y);
 w*=.55+.45*step(.12,h21(vec2(floor(uT*3.),gi.x+gi.y*7.)));
 vec2 bp=vec2((f-(a+b)*.5)/n,q.y-H-.006);float bl=exp(-dot(bp,bp)*42000.)*step(.45,h)*pow(.5+.5*sin(uT*1.4+h*40.),6.);
 return vec3(c,w*c,bl);}
float wire(vec2 q,float n,float y,float sag){float f=fract(q.x*n+.3)-.5;float yy=y-sag*(1.-4.*f*f)+.004*sin(uT*.5+q.x*3.);return 1.-smoothstep(.0007,.0019,abs(q.y-yy));}
vec3 city(vec2 uv,vec3 sky,float m){
 vec2 q=vec2((uv.x-.5)*uA,uv.y-.165);if(q.y<0.)return sky;float rise=smoothstep(.25,1.,m);
 vec3 c=sky;float smog=exp(-q.y*3.4)*(.65+.7*fbm(q*vec2(1.6,3.)+vec2(uT*.02,0.)));
 c+=vec3(.36,.055,.026)*smog*rise+vec3(.11,.085,.012)*smog*smog*rise;
 for(int i=0;i<2;i++){float f=float(i)*2.-1.;vec2 o=vec2(f*uA*.36,.02);vec2 v=q-o;float an=atan(v.x,v.y)-(.55*sin(uT*.17+f*1.3)-f*.18);float l=length(v);
  c+=vec3(.42,.20,.15)*exp(-an*an*520.)*exp(-l*1.5)*smoothstep(.05,.3,l)*rise*.75;}
 vec3 a=rank(q,7.5,3.,.74,rise);c=mix(c,vec3(.075,.016,.018)+vec3(.10,.017,.012)*smog,a.x*.90);c+=vec3(.75,.20,.06)*a.y*.35*rise;c+=vec3(1.,.06,.03)*a.z*rise;
 c=mix(c,vec3(.012,.004,.007),(wire(q,.9,.40,.09)+wire(q,.9,.375,.10))*rise*.8);
 a=rank(q,4.6,8.,.58,rise);c=mix(c,vec3(.020,.005,.009)+vec3(.045,.007,.006)*smog,a.x*.97);c+=vec3(.95,.26,.07)*a.y*.55*rise;c+=vec3(1.4,.08,.04)*a.z*rise;
 return c;}
// Stock-photo sky, and a skyline that is also a growth chart.
vec3 office(vec2 uv){float y=max(uv.y-.165,0.);vec3 c=mix(vec3(.90,.97,1.),vec3(.13,.48,.92),smoothstep(0.,.9,y));
 vec2 s=(uv-vec2(.17,.88))*vec2(uA,1.);float an=atan(s.y,s.x);c+=vec3(1.,.96,.80)*(exp(-length(s)*4.)*.7+.10*smoothstep(.2,.9,sin(an*18.+uT*.12))*exp(-length(s)*1.1));
 c=mix(c,vec3(1.),smoothstep(.50,.76,fbm(vec2(uv.x*uA*1.7-uT*.014,uv.y*4.2+2.)))*.85*smoothstep(.12,.45,y));
 float n=11.,i=floor(uv.x*n),f=fract(uv.x*n),g=i/(n-1.),hh=.07+.52*pow(g,1.35)+.03*sin(i*2.6);
 float in_=smoothstep(.10,.11,f)*(1.-smoothstep(.89,.90,f))*step(y,hh)*step(.165,uv.y);
 vec2 w=fract(vec2(f*6.25-.625,y*46.));float pane=step(.10,w.x)*step(.16,w.y);
 vec3 pn=mix(vec3(.26,.58,.84),vec3(.80,.93,1.),y/max(hh,.01))+.16*smoothstep(.0,.05,sin((uv.x*uA+y)*9.));pn=mix(vec3(.93,.97,1.),pn,pane);pn*=mix(1.,.86,step(.62,f));c=mix(c,pn,in_*.92);
 float tx=clamp((uv.x-.04)/.88,0.,1.),ly=.15+.47*pow(tx,1.35)+.022*sin(tx*17.);float sl=(.635*pow(max(tx,.001),.35)+.374*cos(tx*17.))/.88/uA;
 float ln=abs(y-ly)/sqrt(1.+sl*sl);c=mix(c,vec3(1.),(1.-smoothstep(.013,.015,ln))*step(.04,uv.x)*step(uv.x,.92));c=mix(c,vec3(1.,.46,.03),(1.-smoothstep(.009,.011,ln))*step(.04,uv.x)*step(uv.x,.92));
 vec2 h=vec2((uv.x-.92)*uA,y-(.15+.47+.022*sin(17.)));float ca=.86,sa=.51;h=vec2(ca*h.x+sa*h.y,-sa*h.x+ca*h.y);c=mix(c,vec3(1.,.46,.03),step(-.012,h.x)*step(abs(h.y),(.055-h.x)*.62));
 return c;}
void main(){vec2 p=(uv0-uC)*vec2(uA,1.);vec4 d=texture(uS,uv0);float r=length(p);
 vec3 calm=mix(vec3(.985,.975,.955),vec3(.74,.845,.82),smoothstep(.1,1.15,r+.18*fbm(p*1.6+uT*.02)));
 calm=mix(calm,vec3(.44,.66,.66),1.-exp(-d.x*.85));calm=mix(calm,vec3(.95,.70,.68),1.-exp(-d.y*.9));
 {float h=uv0.y-.165;vec3 nt=mix(vec3(.60,.585,.625),vec3(.155,.165,.225),smoothstep(-.02,.95,h+.12*(fbm(p*1.3+uT*.012)-.5)));
  vec2 mp=((uv0-vec2(.5,.165))*uZ+vec2(0.,-.435))*vec2(uA,1.);float mr=length(mp),R=.475;
  float sea=fbm(mp*3.2+11.),cr=fbm(mp*9.+3.);vec3 mc=mix(vec3(.93,.895,.85),vec3(.66,.64,.67),smoothstep(.44,.66,sea))*(.86+.24*cr);
  mc*=mix(1.,.62,smoothstep(.15,1.,mr/R)*smoothstep(-.4,.5,dot(mp,vec2(.75,-.45))/R));
  nt+=vec3(.40,.37,.36)*exp(-max(mr-R,0.)*6.)*.6;nt=mix(nt,mc,(1.-smoothstep(R-.003,R+.003,mr))*mix(.45,1.,smoothstep(-.05,.5,h)));
  vec2 sg=uv0*vec2(uA,1.)*120.,si=floor(sg);float sh=h21(si);float st=step(.988,sh)*smoothstep(.16*fract(sh*777.)+.05,.0,length(fract(sg)-.5));nt+=st*smoothstep(R+.06,R+.3,mr)*smoothstep(.35,.8,h)*(.25+.25*sin(uT*.8+uv0.x*90.));
  float ml=smoothstep(.42,.78,fbm(vec2(p.x*1.1+uT*.018,uv0.y*5.5)))*exp(-abs(h-.10)*5.5);nt=mix(nt,vec3(.71,.70,.735),ml*.65);
  nt=mix(nt,vec3(.80,.79,.82),(1.-exp(-d.x*.8))*.45);nt=mix(nt,vec3(.11,.115,.16),(1.-exp(-d.y*.8))*.45);
  float nk=smoothstep(-.05,.12,uN*1.5-fbm(p*1.8+4.)*.9-(uv0.y)*.25+.0);calm=mix(calm,nt,nk);}
 if(uMush>0.)calm=mix(calm,forest(calm,uv0),uMush);
 calm=mix(vec3(.9333,.9451,.9373),calm,uR);
 vec3 dark=mix(vec3(.115,.010,.020),vec3(.010,.005,.010),smoothstep(.12,.72,r+.35*(fbm(p*2.+uT*.03)-.5)));
 float ix=max(d.x-.25,0.),iy=max(d.y-.25,0.);dark+=vec3(.17,.006,.02)*(1.-exp(-ix*.6))*.55+vec3(.055,.065,.012)*(1.-exp(-iy*.6))*.7;
 vec3 ember=dark;if(uMush<1.)dark=city((uv0-vec2(.5,.165))*uZ+vec2(.5,.165),dark,uM);
 if(uMush>0.){float y=max(uv0.y-.165,0.);ember+=(vec3(.42,.05,.022)*exp(-y*3.2)+vec3(.05,.07,.012)*exp(-y*1.6))*(.45+.8*fbm(p*vec2(1.6,2.6)+vec2(uT*.02,0.)))*uM;dark=mix(dark,forest(ember,uv0),uMush);}
 // ink floods in from the top and edges along a ragged front
 float fr=fbm(p*2.2+vec2(0.,uT*.03))*.9+(1.-uv0.y)*.35-r*.35+.05-.25*d.x;
 float k=smoothstep(-.03,.07,uM*1.75-fr-.12)*smoothstep(0.,.25,uR);
 vec3 c=mix(calm,dark,k);c=mix(c,c*vec3(.6,.25,.3),(1.-abs(2.*k-1.))*.6);
 if(uK>0.)c=mix(c,mix(vec3(.9333,.9451,.9373),office((uv0-vec2(.5,.165))*uZ+vec2(.5,.165)),uR),corp(uv0.x));
 o=vec4(c,uFar);}`);
export const blur=f(`uniform sampler2D uS;uniform vec2 uD;uniform float uTh;void main(){vec4 c=vec4(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=texture(uS,uv0+uD*float(i))*g;w+=g;}c/=w;o=c;}`);
export const fin=f(`uniform sampler2D uS,uB,uTx,uTb;uniform vec3 uTw;uniform float uT,uM,uR,uA,uSnd;uniform vec2 uRes;uniform vec2 uRow;uniform float uTrip;uniform sampler2D uPic;uniform vec4 uOrb[7],uOrbB[7];uniform float uFocus,uHit,uRage;uniform vec4 uClaw[8],uClawB[8];${noise}${light}${mood}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// Viscous drips hanging from the top edge; negative inside the liquid.
float drips(vec2 p){
 float amt=smoothstep(.35,1.,uM);
 float film=vn(vec2(p.x*2.1+3.,uT*.03));float top=(1.-p.y)-(.13*film*film*film-.012)*amt+(1.-amt)*.2;
 float N=23.,cx=p.x*N,d=top;
 for(int j=-1;j<=1;j++){float i=floor(cx)+float(j),h=h21(vec2(i,7.)),h2=h21(vec2(i,3.));
  float cyc=uT*(.035+.05*h)+h2*9.,ph=fract(cyc);
  float x=(i+.5+.95*(h2-.5))/N,wob=.004*sin(p.y*14.+h*30.);
  float len=amt*(.03+.62*pow(h,5.)*(.6+.4*sin(uT*.1+h2*20.)))+.005;
  float y0=1.-len,w=mix(.0011,.0034,h2);
  float dx=abs(p.x-x-wob);
  float stem=max(dx-w*(1.+2.6*pow(smoothstep(y0,1.02,p.y),6.)),y0-p.y);
  float bulb=length((p-vec2(x+wob,y0))*vec2(1.,.6))-w*2.5;
  float fall=y0-ph*ph*1.25*step(.35,h);
  float dr=length((p-vec2(x+wob,fall))*vec2(1.,.6+.0*ph))-w*1.7*step(.42,h)*amt+(1.-step(.42,h))*.3;
  float here=step(.42,h);d=smin(d,smin(stem,bulb,.010)+(1.-here)*.3,.022);d=smin(d,dr,.012);
 }return d+ (1.-amt)*.05;}
vec3 scene(vec2 u){float ca=uM*(.0035+.022*uHit)*dot(u-.5,u-.5)*4.;vec2 q=(u-.5)*ca;return vec3(texture(uS,u+q).r,texture(uS,u).g,texture(uS,u-q).b);}

// ---- the bubbles. Each holds one silhouette, drawn as a distance field so its outline can ripple outwards.
// Four fine strokes scored into the picture: a dark line with one lit edge.
vec3 claws(vec3 c,vec2 u){vec2 p=vec2(u.x*uA,u.y);
 for(int i=0;i<8;i++){vec4 a=uClaw[i],b=uClawB[i];if(a.w<=0.||b.y<=0.)continue;float cs=cos(a.z),sn=sin(a.z);vec2 q=mat2(cs,-sn,sn,cs)*(p-a.xy)/a.w;if(length(q)>1.35)continue;
  for(int j=0;j<4;j++){float fj=float(j),ln=1.-.16*abs(fj-1.3),t=q.y/ln*.5+.5;if(t<0.||t>1.)continue;float s=1.-t;
   float mx=(fj-1.5)*.24+.10*sin(t*2.7)+.006*(vn(vec2(q.y*9.,fj*7.+float(i)*3.))-.5);
   float w=.013*b.y*pow(sin(3.1416*t),.7)*smoothstep(b.x,b.x-.14,s)*(.8+.4*vn(vec2(q.y*12.,fj*5.)));if(w<.0004)continue;
   float d=abs(q.x-mx)-w,sd=sign(q.x-mx);
   c*=1.-.22*b.y*smoothstep(.035,0.,d)*step(0.,d)*step(0.,sd);c+=c*.55*b.y*smoothstep(.009,.001,abs(d-.003))*step(sd,0.);
   c=mix(c,c*vec3(.20,.15,.16),smoothstep(.004,-.004,d)*b.y*.9);}}
 return c;}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float vision(int k,vec2 p){
 if(k==0)return max(min(bx(p+vec2(0.,.12),vec2(.30,.48)),length(p-vec2(0.,.34))-.30),.05-length(p-vec2(.17,-.12)));
 if(k==1)return max(length(p)-.58,.50-length(p-vec2(.27,.12)));
 if(k==2){float d=9.;for(int i=0;i<4;i++){float f=float(i);d=min(d,bx(p-vec2(-.42+.28*f,-.55+.13*(f+1.)),vec2(.145,.13*(f+1.))));}return d;}
 if(k==3){float s=.05*sin(uT*2.+p.x*4.);p.y+=s;vec2 t=p-vec2(.52,0.);return min(max((length(p*vec2(1.,1.9)+vec2(.10,0.))-.50)*.7,.045-length(p-vec2(-.38,.06))),max(abs(t.y)-(t.x+.20)*.95,t.x-.14));}
 if(k==4){float d=abs(length(p-vec2(-.36,0.))-.20)-.07;d=min(d,bx(p-vec2(.24,0.),vec2(.38,.055)));d=min(d,bx(p-vec2(.40,-.13),vec2(.045,.12)));return min(d,bx(p-vec2(.57,-.11),vec2(.045,.10)));}
 if(k==5){float d=bx(p-vec2(-.27,.22),vec2(.06,.44));d=min(d,bx(p-vec2(.0,-.10),vec2(.33,.065)));d=min(d,bx(p-vec2(-.27,-.40),vec2(.05,.24)));return min(d,bx(p-vec2(.27,-.40),vec2(.05,.24)));}
 if(k==6)return max(max(bx(p,vec2(.60,.32)),.13-min(length(p-vec2(.22,.33)),length(p-vec2(.22,-.33)))),.022-abs(p.x-.22)-.06*step(.5,fract(p.y*9.)));
 if(k==7)return min(max(bx(p-vec2(-.08,-.05),vec2(.36-.10*(.3-p.y),.36)),-9.),abs(length(p-vec2(.34,.02))-.17)-.05);
 if(k==8)return min(max(bx(p-vec2(0.,-.24),vec2(.38,.32)),-bx(p-vec2(0.,-.38),vec2(.09,.19))),max(abs(p.x)*.68+p.y*.73-.44,.05-p.y));
 if(k==9){p.x+=.10*sin(p.y*5.+uT*2.2)*(p.y+.6);float w=.40*sqrt(max(1.-p.y*p.y/.55,0.))*(1.-.75*smoothstep(-.3,.75,p.y));return max(abs(p.x)-w,abs(p.y+.02)-.70)*.8;}
 if(k==10){float a=-uT*.8,b=uT*.13;vec2 u=vec2(sin(a),cos(a)),v=vec2(sin(b),cos(b));float d=abs(length(p)-.54)-.055;d=min(d,length(p-u*clamp(dot(p,u),0.,.42))-.035);return min(d,length(p-v*clamp(dot(p,v),0.,.27))-.05);}
 p.y+=.04*sin(uT*1.1);p=mat2(.995,.09*sin(uT*.8),-.09*sin(uT*.8),.995)*p;return min(max(length(p-vec2(0.,-.18))-.50,p.y+.20),min(bx(p-vec2(0.,.18),vec2(.022,.42)),max(max(.05-p.x,p.x*1.1+p.y-.58),-.08-p.y)));}
vec3 spectrum(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));}
// Oil on dark water: petrol, violet, rose and gold, with ink between them.
vec3 oil(float x){x=fract(x);vec3 a=vec3(.03,.10,.20),b=vec3(.10,.46,.50),d=vec3(.42,.22,.62),e=vec3(.95,.42,.50),g=vec3(1.,.78,.46);
 return x<.2?mix(a,b,smoothstep(0.,.2,x)):x<.45?mix(b,d,smoothstep(.2,.45,x)):x<.65?mix(d,e,smoothstep(.45,.65,x)):x<.82?mix(e,g,smoothstep(.65,.82,x)):mix(g,a,smoothstep(.82,1.,x));}
// k is the picture's place on the sheet. Edges mirror, and stay half a pixel in, so neighbours never bleed.
vec3 picture(float k,vec2 p){p=1.-abs(1.-mod(p*.5+.5,2.));p=clamp(p,.003,.997);return textureLod(uPic,(vec2(mod(k,7.),3.-floor(k/7.))+p)/vec2(7.,4.),0.).rgb;}
vec3 orbs(vec3 c,vec2 uv){vec2 p=vec2(uv.x*uA,uv.y);
 for(int i=0;i<7;i++){vec4 a=uOrb[i],b=uOrbB[i];if(a.w<=.001||a.z<=.0005)continue;vec2 q=(p-a.xy)/a.z;float l=length(q);if(l>1.7)continue;
  q*=1.+.035*sin(atan(q.y,q.x)*3.+uT*1.3+b.y*9.)*(.4+b.z);l=length(q);float px=1.5/(uRes.y*a.z);
  c*=1.-.28*a.w*smoothstep(1.45,.95,l)*smoothstep(.98,1.02,l);
  // light gathers round the rim as it is held
  float an=fract(atan(q.x,q.y)/6.2832+1.);float arc=smoothstep(.045,.02,abs(l-1.13))*step(an,b.w);c+=(vec3(1.,.93,.82)*arc*1.2+spectrum(b.y+uT*.1)*exp(-abs(l-1.05)*9.)*b.w*.5)*a.w;
  if(l<1.02){float z=sqrt(max(1.-l*l,0.));float sw=(1.-l)*(.5+1.6*b.z+3.*b.w)*sin(uT*.35+b.y*6.);mat2 R=mat2(cos(sw),-sin(sw),sin(sw),cos(sw));
   vec2 g=a.xy-q*a.z*(.9+.8*l*l);vec3 bk=mix(texture(uS,vec2(g.x/uA,g.y)).rgb,texture(uB,vec2(g.x/uA,g.y)).rgb,.5);if(uM>0.)bk=mix(bk,1.-exp(-bk*2.3),uM);
   vec2 v=q*(1.02+.25*l*l)+(vec2(fbm(q*2.3+uT*.17+b.y*7.),fbm(q*2.3+9.-uT*.15))-.48)*(.07+.30*b.z);float sd=vision(int(b.x+.5),mix(v,R*v,smoothstep(.0,.9,l)));
   vec3 bands=oil(sd*(1.1+1.5*b.z)-uT*.09+b.y);bands*=.80+.20*smoothstep(-.25,.25,sin(sd*(26.+22.*b.z)-uT*1.4));
   bands=mix(bands,bands*vec3(1.15,.32,.26),uM*.75);bands=mix(bands,mix(vec3(dot(bands,vec3(.33))),bands,.55)*vec3(.98,.96,1.06),uN*(1.-uM)*.6);
   vec3 inn=mix(bk,bands,.40+.42*smoothstep(1.,.2,l));
   vec3 fig=mix(vec3(1.,.985,.95),vec3(.05,.03,.09),step(.5,uN)*(1.-uM));fig=mix(fig,oil(sd*1.4+uT*.06+b.y+.5),.12+.22*b.z);
   inn=mix(inn,fig,smoothstep(px*2.,-px*2.,sd)*.94);inn+=.35*exp(-abs(sd)*28.)*(.6+.4*sin(uT*1.1+b.y*8.));
   if(b.x>99.){vec2 w=q*(.90+.16*l*l)+(vec2(fbm(q*2.+uT*.13+b.y*7.),fbm(q*2.+9.-uT*.12))-.48)*(.05+.20*b.z);w=mix(w,R*w,smoothstep(.55,1.,l)*.6);float k=b.x-100.;
    vec3 ph=picture(k,w);ph=mix(ph,vec3(picture(k,w*1.03).r,ph.g,picture(k,w*.97).b),.4+.6*b.z);float g=dot(ph,vec3(.3,.59,.11));
    vec3 tint=oil(g*1.2+l*.5-uT*.05+b.y);ph=mix(ph,tint*(.25+1.25*g),.10+.26*b.z);ph=mix(ph,pow(ph,vec3(1.9))*vec3(1.02,.50,.42),uM*.8);
    inn=mix(ph*1.08,oil(l*1.6-uT*.09+b.y),smoothstep(.74,1.,l)*.75);}
   float fr=pow(1.-z,2.2);inn=mix(inn,oil(z*1.3+q.y*.35+uT*.06+b.y)*.9+.28,fr*.66);
   inn+=1.1*smoothstep(.20,.05,length((q-vec2(-.42,.52))*mat2(.8,.6,-.6,.8)*vec2(.75,1.5)))+.45*smoothstep(.10,.03,length(q-vec2(.46,-.55)));
   c=mix(c,inn,smoothstep(1.+px,1.-px,l)*a.w);}}
 return c;}
// ---- the trip. Everything here moves slowly: no strobing, whatever the dose.
vec3 hue(vec3 c,float a){vec3 k=vec3(.57735);return c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a));}
vec2 bend(vec2 u){vec2 d=(u-vec2(.5,.56))*vec2(uA,1.);float l=length(d);float a=uTrip*(.30*sin(uT*.31+l*4.5)*smoothstep(.08,.7,l));d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d*=1.+uTrip*.055*sin(l*15.-uT*1.25);return d/vec2(uA,1.)+vec2(.5,.56);}
// WordArt: slides in past its mark, settles, gets a shine, and slides off the other side.
vec3 wordart(vec3 c,vec2 uv){float t=uTw.x,ex=uTw.y;if(t<0.||ex>=1.||uv.y<.45)return c;
 vec2 q=uv;q.x+=exp(-t*4.2)*cos(t*8.)*1.1-ex*ex*1.3;if(q.x<0.||q.x>1.)return c;
 float g=texture(uTx,q).r,b=texture(uTb,q).r,sh=texture(uTb,q+vec2(-.004,.009)).r;
 c=mix(c,vec3(.02,.12,.32),smoothstep(.05,.6,sh)*.45);c=mix(c,vec3(1.),smoothstep(.13,.20,b));
 float yy=fract((uv.y-uRow.x)/uRow.y-.37);vec3 f=mix(vec3(.0,.22,.66),vec3(.05,.66,.95),smoothstep(.2,.8,yy));f+=.22*step(.5,yy);
 float sx=fract(t*.22-.25)*1.8-.4;f+=.75*smoothstep(.05,.0,abs(uv.x+uv.y*.35-sx-.3));return mix(c,f,g);}
float narrow(){return 1.-smoothstep(.75,1.05,uA);}
vec3 words(vec3 c,vec2 uv){if(uK>.5)return wordart(c,uv);
 float t=uTw.x,ex=uTw.y,span=uTw.z;if(t<0.||ex>=1.||uv.y<.45)return c;
 float n=fbm(vec2(uv.x*uA,uv.y)*9.+3.),n2=vn(vec2(uv.x*uA,uv.y)*70.),col=vn(vec2(uv.x*uA*85.,2.)),m=uM;
 vec2 q=uv;
 // leaving: calm lifts off like smoke, sinister sags and runs
 q+=mix(vec2((fbm(uv*7.+uT*.15)-.5)*.16,-.05*ex-.10*(n-.5))*ex*ex,vec2((n-.5)*.012*ex,(.02+.26*col*col)*ex*ex),m);
 float tear=step(.985,h21(vec2(floor(uv.y*90.),floor(uT*9.))))*m;q.x+=tear*(h21(vec2(floor(uT*9.),4.))-.5)*.03;
 vec4 id=texture(uTx,q);float ord=id.b,lt=t-ord*span;
 float bl=texture(uTb,q).r;
 float loc=clamp(lt/mix(2.1,.9,m),0.,1.);
 vec2 wq=q+(vec2(n2,vn(uv.yx*83.))-.5)*mix(.010,.004,m)*(1.-loc)*(1.-loc);
 float gl=texture(uTx,wq).r;
 float along=mix(id.g*.75+(n-.5)*.5,(1.-id.g)*.12+n2*.55,m);
 float rev=smoothstep(0.,.16,loc*1.45-along-.05);
 float front=rev*(1.-smoothstep(.16,.62,loc*1.45-along-.05));
 float gone=1.-smoothstep(.15,1.,ex+(n-.5)*.5);
 // ---- calm: watercolour, darker where it pools at the edge
 float pool=smoothstep(.95,.35,bl)*.5+.5;
 float wash=smoothstep(.02,.55,bl)*rev*(.35+.65*front)*(.55+.9*n);
 // Dark ink cannot be read on steel, so mist covers the top of the machine while it speaks.
 float mist=uBot*mix(smoothstep(.63,.73,uv.y+.05*(n-.5)),smoothstep(.57,.67,uv.y+.05*(n-.5)),narrow())*smoothstep(0.,1.2,t)*(1.-smoothstep(0.,1.,ex));
 vec3 pale=mix(c,vec3(.86,.915,.90),.80*mist);
 vec3 ka=mix(pale,pale*mix(vec3(.72,.86,.86),vec3(.98,.74,.74),smoothstep(.35,.65,n)),clamp(wash,0.,1.)*.75*gone);
 vec3 inkc=mix(vec3(.07,.19,.23),vec3(.34,.10,.19),smoothstep(.42,.68,fbm(uv*vec2(uA,1.)*3.+8.)));
 ka=mix(ka,mix(inkc,inkc*.55,pool-.5),gl*rev*gone*(.80+.2*n2));
 ka=mix(ka,vec3(1.),gl*front*(1.-front)*.7*gone);
 // ---- neutral: comes into focus out of mist
 float fo=smoothstep(0.,1.,clamp(lt/2.0,0.,1.));float soft=mix(smoothstep(.0,.9,bl)*.65,texture(uTx,q).r,fo*fo);float nv=fo*(1.-smoothstep(0.,.9,ex));soft=mix(soft,bl*.8,ex);
 // On a narrow screen the line lies over the bright sky and the petals, so the whole sky dims while it speaks.
 float dusk=narrow()*smoothstep(.56,.74,uv.y)*smoothstep(0.,1.6,t)*(1.-smoothstep(0.,1.,ex));
 vec3 kn=c*(1.-.52*smoothstep(.0,.45,bl)*nv);{float lm=dot(kn,vec3(.3,.59,.11));kn*=mix(vec3(1.),vec3(.96,.96,1.05)*min(.62,.40/max(lm,.001)),dusk);}kn=mix(kn,vec3(.985,.975,.99),soft*nv*(.94+.06*n2));kn+=vec3(.55,.54,.62)*bl*(1.-fo)*nv*.5;
 // ---- sinister: struck white-hot, cooling, running
 float run=0.,len=(.012+.12*col*col*col)*smoothstep(.5,5.,lt)*(1.+1.5*ex);
 float jt=h21(uv*uRes);for(int i=0;i<24;i++){float f=(float(i)+.35*jt)/24.;run+=mix(texture(uTx,q+vec2(0.,f*len)).r,texture(uTb,q+vec2(0.,f*len)).r,.35)*(1.-f);}run=smoothstep(.03,.34,run/12.)*smoothstep(.60,.80,col);
 float heat=exp(-max(lt-.15,0.)*1.25)*step(0.,lt);
 vec3 bone=mix(vec3(.90,.79,.72),vec3(2.6,1.25,.55),heat);
 vec3 kd=c*(1.-.55*smoothstep(.0,.6,bl)*rev*gone)*(1.-.35*dusk);
 kd+=vec3(1.1,.10,.04)*bl*bl*rev*gone*(.22+2.2*heat+.25*uSnd);
 kd=mix(kd,vec3(.40,.012,.018)+vec3(.30,.05,.03)*run*run*run,run*rev*gone*.92*(1.-gl));
 kd=mix(kd,bone,gl*rev*gone*(.93-.35*step(.93,h21(vec2(floor(uT*14.),ord*91.)))));
 kd+=vec3(2.,.5,.15)*front*gl*gone*.6;
 return mix(mix(ka,kn,smoothstep(.3,.7,uN)),kd,smoothstep(.25,.7,m));}
void main(){
 vec2 u=uv0;float wl=.165,wm=0.;
 if(u.y<wl){float z=(wl-u.y)/wl;float per=1./(.12+z);
  float n=fbm(vec2(u.x*uA*5.*per*.35,per*3.4+uT*.22))-.5;
  float rp=sin(length((u-vec2(.5,wl*.45))*vec2(uA*.55,3.4))*38.-uT*1.6)*.0035*(1.-smoothstep(.0,.8,abs(u.x-.5)*uA));
  n*=1.-uK;rp*=1.-uK;vec2 q=vec2(u.x+n*.035*z+rp,wl+(wl-u.y)*1.9+n*.06*z+rp*2.);wm=uR;u=mix(u,q,step(.001,uR));}
 if(uTrip>.001)u=bend(u);
 vec3 c=scene(u);
 vec4 b4=texture(uB,u);vec3 b=min(b4.rgb,vec3(1.6));
 float da=texture(uS,u).a;float near=max(uFocus-2.2-min(da,b4.a),0.)*.42,farz=max(min(da,b4.a+2.)-uFocus-1.6,0.)*.16;
 c=mix(c,b,clamp(max(near,min(farz,.5)),0.,.92)*uR);
 c=mix(c,mix(c,b,.16)+b*b*.03,uR*(1.-uM))*1.;c+=max(b-.16,0.)*uM*.8;
 if(uTrip>.001){vec2 ctr=vec2(.5,.56),d=(u-ctr)*vec2(uA,1.);float l=length(d);
  for(int i=1;i<4;i++){float f=float(i);vec3 e=scene(ctr+(u-ctr)*(1.-f*(.085+.03*sin(uT*.4))*uTrip));c=mix(c,hue(e,f*.9*uTrip),.26*uTrip*smoothstep(.10,.55,l));}
  float sg=6.2832/8.,a=atan(d.y,d.x)+uT*.045;a=abs(mod(a,sg)-sg*.5);vec2 kd=vec2(cos(a),sin(a))*(.10+l*.85);vec3 ks=hue(scene(ctr+kd/vec2(uA,1.)),l*3.-uT*.22);
  c=mix(c,ks,uTrip*uTrip*.72*smoothstep(.30,.85,l+.10*sin(uT*.5)));c=hue(c,uTrip*(1.5*l+.8*sin(uT*.19)));
  // A grey world has no hue to turn, so the trip brings its own.
  float gy=dot(c,vec3(.3,.59,.11)),st=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));vec3 dye=oil(gy*1.1+l*.7-uT*.05);dye*=(gy+.05)/(dot(dye,vec3(.3,.59,.11))+.12);c=mix(c,dye,uTrip*.62*(1.-smoothstep(.10,.40,st))*smoothstep(.12,.6,l));}
 if(wm>0.){float z=(wl-uv0.y)/wl;c=mix(c,mix(mix(c*vec3(.88,.96,.96)+.02,c*vec3(.80,.81,.88),uN),c*vec3(.62,.45,.5),uM),wm*smoothstep(0.,.3,z));c=mix(c,mix(mix(vec3(.88,.93,.91),vec3(.62,.61,.65),uN),vec3(.05,.01,.015),smoothstep(0.,.45,uM)),wm*exp(-z*9.)*.42);}
 if(wm>0.&&uK>0.){float z=(wl-uv0.y)/wl;float per=1./(.12+z);vec2 tl=abs(fract(vec2((uv0.x-.5)*uA*per*1.1,per*1.25))-.5);float ln=smoothstep(.485,.497,max(tl.x,tl.y));vec3 fl=mix(c,vec3(.95,.98,1.),.55+.25*z)-ln*.07;c=mix(c,fl,corp(uv0.x)*wm);}
 {float mm=uN*(1.-uM)*uR;float mb=smoothstep(.38,.80,fbm(vec2(uv0.x*uA*1.5-uT*.022,uv0.y*7.+uT*.008)))*exp(-abs(uv0.y-wl-.035)*11.);c=mix(c,vec3(.73,.72,.755),mb*mm*.72);}
 c=claws(c,uv0);c=words(c,uv0);
 if(uM>.3){vec2 p=vec2(uv0.x*uA,uv0.y);float d=drips(p);
  if(d<.0035){float e=.0022;vec2 g=vec2(drips(p+vec2(e,0))-d,drips(p+vec2(0,e))-d)/e;
   float th=clamp(-d/.007,0.,1.);float hz=sqrt(1.-(1.-th)*(1.-th));vec3 N=normalize(vec3(g*(1.-hz)*1.5,.25+hz));
   vec3 rf=texture(uS,uv0-N.xy*.09).rgb*vec3(.55,.12,.14);
   vec3 l=vec3(.012,.003,.007)+rf*.55*(1.-th*.6)+studio(reflect(vec3(0,0,-1),N),1.)*.55;
   l+=pow(1.-hz,4.)*vec3(.30,.05,.06)*.3;
   float over=uTw.x<0.||uK>.5?0.:narrow()*texture(uTx,uv0).r*(1.-uTw.y); // drips pass behind the letters there
   c=mix(c,l,smoothstep(.0012,-.0012,d)*(1.-over));}}
 c=orbs(c,uv0);
 float vg=length((uv0-.5)*vec2(1.05,.95));
 c*=mix(1.,1.-smoothstep(.5,1.,vg)*mix(mix(.16,.42,uN),.6,uM),uR);
 c=mix(c,1.-exp(-c*2.3),uM);if(uM<1.){float hz=exp(-(uv0.y-wl)*(uv0.y-wl)*225.)*uR*(1.-uM)*.32;c=mix(c,mix(mix(vec3(.90,.94,.92),vec3(.66,.65,.69),uN),vec3(.05,.015,.02),smoothstep(0.,.45,uM)),hz);}
 if(uRage>0.){float e=smoothstep(.80-.50*uRage,1.05-.25*uRage,vg+.10*(fbm(uv0*vec2(uA,1.)*4.+uT*.25)-.5));c=mix(c,vec3(.055,.002,.006),e*min(uRage*1.3,.94));}
 c+=(h21(uv0*uRes+fract(uT)*61.)-.5)*mix(.0,.035,uR);
 o=vec4(c,1.);}`);
export const grassV=`
precision highp float;
in vec4 aA,aB;in vec2 aC;uniform float uT,uM,uG,uSnd,uGust,uMush;uniform vec3 uPt;
${mood}
out vec3 vW,vN;out vec4 vG;
vec3 stalk(float v,float h,vec4 a,vec4 b){
 float gust=sin(a.x*.55-uT*.62+a.z*.5)*.6+sin(a.x*1.3-uT*1.05+b.z*3.)*.25+sin(uT*2.1+b.z*40.)*.06;
 float bend=b.x*(1.+uM*1.3)+gust*(.20-.08*uM)+uSnd*.05*sin(uT*5.+b.z*30.)+uGust*(.45+.3*sin(a.x*.9-uT*2.2+b.z*4.));bend*=1.-.85*uK;bend*=mix(1.,.55+.45*uM,uN);
 vec3 p=a.xyz+vec3(bend*h*v*v,h*v*(1.-.28*min(bend*bend,1.6)*v),b.x*.25*h*v*v);
 vec2 d=p.xy-uPt.xy;p.x+=sign(d.x+.001)*uPt.z*.55*exp(-dot(d,d)*1.6)*v;return p;}
void main(){
 float u=position.x,v=position.y,g=smoothstep(aB.w,aB.w+.34,uG),h=mix(aA.w*(1.-.5*uM),.66+.16*fract(aB.z*7.),uK)*g*(1.-.62*uMush);
 vec3 p,t;float hair=step(0.,aC.x);
 if(hair<.5){p=stalk(v,h,aA,aB);t=stalk(v+.02,h,aA,aB)-p;p.x+=u*aB.y*g*pow(max(1.-v,0.),.6)*(.55+.45*sin(min(v*4.,1.57)));}
 else{ // plume hair: rides the same stalk it is attached to
  float at=aC.x,k=smoothstep(.55,.9,g)*(1.-.75*uM)*(1.-uK)*(1.-uMush);p=stalk(at,h,aA,aB);vec3 s=normalize(stalk(at+.02,h,aA,aB)-p+1e-5);
  float side=sin(aC.y),L=k*.40*aA.w*.42*(1.-.6*abs(at-.80)/.2);
  vec3 o=normalize(s*1.15+vec3(side*.75,-.10*v,cos(aC.y)*.5));p+=o*L*v+vec3(side*.22*L*v*v+.05*v*v*sin(uT*1.3+aC.y*3.+at*9.),-.30*L*v*v,0.);t=o;p.x+=u*.0095*(1.-v*.7)*k;}
 vW=p;vN=normalize(vec3(-t.y,t.x,.0)*(.6*u)+vec3(0.,.25,1.));vG=vec4(v,aB.z,hair,u);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(g<=.001)gl_Position=vec4(2.,2.,2.,1.);
}`;
export const grassF=`
precision highp float;in vec3 vW,vN;in vec4 vG;out vec4 o;uniform float uT,uM;uniform vec3 uCam;
${mood}
void main(){float v=clamp(vG.x,0.,1.),s=vG.y,e=clamp(abs(vG.w),0.,1.),m=smoothstep(0.,1.,clamp(uM*1.7-.6*fract(s*7.)*(1.-uM),0.,1.));
 vec3 lo=mix(vec3(.20,.38,.35),vec3(.33,.47,.38),s),hi=mix(vec3(.60,.75,.62),vec3(.88,.84,.68),smoothstep(.45,1.,fract(s*5.)));
 vec3 c=mix(lo,hi,smoothstep(.05,1.,v));c=mix(c,vec3(.93,.76,.70),step(.82,fract(s*11.))*smoothstep(.6,1.,v)*.7);
 c*=mix(.62,1.,smoothstep(.0,.55,v))*(.90+.16*smoothstep(-1.,1.,clamp(vG.w,-1.,1.)));
 if(vG.z>.5)c=mix(mix(vec3(.80,.66,.62),vec3(.86,.80,.70),fract(s*3.)),vec3(1.,.97,.93),v);
 c=mix(c,smoke(c*mix(.75,1.12,v)),uN);
 vec3 k=mix(vec3(.010,.005,.008),vec3(.085,.022,.028),v*v)+vec3(.30,.07,.07)*e*e*e*e*v*.25;
 c=mix(c,k,m);c=mix(c,mix(vec3(.10,.42,.06),vec3(.45,.82,.16),v)*(.9+.2*s),corp(vW.x/13.+.5));c=mix(c,haze(uM),smoothstep(-.2,-4.6,vW.z)*mix(.78,.35,uK));o=vec4(c,uCam.z-vW.z);}`;

export const lensV=`
in vec3 aO;in vec2 aS;uniform float uT,uM;out vec3 vN,vW;out float vS;
${sway}
void main(){float o=smoothstep(.45+.3*aS.y,.62+.3*aS.y,uM);float bl=1.-pow(max(sin(uT*(.35+.3*aS.y)+aS.y*50.),0.),60.);
 vec3 n=position;vec3 q=n*.135*aS.x*o;q.y*=max(bl,.06);vN=n;vS=aS.y;vec3 w=aO+sway(aO,uT,uM)+vec3(0.,0.,.16*aS.x)+q;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(o<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
export const lensF=`
precision highp float;in vec3 vN,vW;in float vS;out vec4 o;uniform float uT,uM;uniform vec3 uCam,uAim;
${light}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vW),L=normalize(uAim-vW);float r=acos(clamp(dot(N,L),-1.,1.));
 vec3 c=vec3(.014,.004,.006)+vec3(.55,.02,.02)*exp(-r*r*7.)+vec3(1.6,.40,.16)*exp(-r*r*70.);
 c+=vec3(.35,.03,.02)*smoothstep(.05,0.,abs(r-.82));c+=studio(reflect(-V,N),1.)*.8;o=vec4(c,uCam.z-vW.z);}`;
export const moteV=`
in vec4 aP;uniform float uT,uM,uG,uPx,uDrift,uFly;out float vA;out vec2 vH;
${mood}
void main(){
 vec3 p=aP.xyz;p.y=mod(p.y+4.+uDrift*(.15+.21*aP.w),8.)-4.;p.x+=sin(uT*.3+aP.w*40.)*.35*(1.-.85*uN*(1.-uM));p.z=mod(p.z+4.+uFly*(.6+.8*fract(aP.w*5.)),13.)-4.+uM*.25*sin(uT*.7+p.y);
 vH=vec2(fract(aP.w*31.),aP.w*40.+uT*(1.+2.*fract(aP.w*17.)));
 vA=smoothstep(-4.,-2.5,p.z)*smoothstep(9.,6.5,p.z)*smoothstep(.35,.8,uG)*smoothstep(4.,2.8,abs(p.y))*(.35+.65*fract(aP.w*7.));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=uPx*(1.2+2.6*fract(aP.w*13.))*min(11./gl_Position.w,5.)*(1.+2.6*uK);}`;
export const moteF=`precision highp float;in float vA;in vec2 vH;out vec4 o;uniform float uM;${mood}
void main(){float r=length(gl_PointCoord-.5);o=vec4(mix(vec3(1.,.97,.86),vec3(.44,.33,.32),uM),vA*smoothstep(.5,.1,r)*mix(.8,.55,uM));if(uK>.0){vec2 q=gl_PointCoord-.5;float cs=cos(vH.y),sn=sin(vH.y);q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);float bx=step(abs(q.x),.34)*step(abs(q.y),.20*abs(cos(vH.y*1.7))+.03);o=mix(o,vec4(brand(vH.x),min(vA*2.,1.)*bx),uK);}}`;
export const headV=`out vec3 vW,vN;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const headF=`precision highp float;in vec3 vW,vN;out vec4 o;uniform vec3 uCam,uCol;void main(){vec3 N=normalize(vN),V=normalize(uCam-vW),R=reflect(-V,N);float d=dot(N,normalize(vec3(-.5,.75,.6)))*.5+.5;vec3 c=uCol*mix(.45,1.1,d)+.8*smoothstep(.82,.88,dot(R,normalize(vec3(-.35,.75,.6))));o=vec4(c,uCam.z-vW.z);}`;
