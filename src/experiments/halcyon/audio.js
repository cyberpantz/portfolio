// One recording per body scores every mood: the sinister side is the same take, dragged down like tape.
// tail is the fade at the end of the file, which the loop leaves out. low is where the bass is cut.
const TRACKS={flower:{file:'breath.m4a',gain:1,low:110,tail:0},mushrooms:{file:'forest.m4a',gain:1.25,low:38,tail:3}};
export async function makeAudio(first='flower'){
 const ac=new AudioContext(),B={};await ac.resume();
 const master=ac.createGain(),an=ac.createAnalyser(),cmp=ac.createDynamicsCompressor();
 master.gain.value=.9;an.fftSize=1024;master.connect(cmp).connect(ac.destination);
 const ir=ac.createBuffer(2,ac.sampleRate*5.5,ac.sampleRate);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){const t=i/d.length;lp+=(Math.random()*2-1-lp)*(.55-.45*t);d[i]=lp*Math.pow(1-t,3.2);}}
 const rev=ac.createConvolver();rev.buffer=ir;const wet=ac.createGain();wet.gain.value=.4;rev.connect(wet).connect(master);
 const erhu=ac.createGain(),hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=110;const far=ac.createBiquadFilter();far.type='lowpass';far.frequency.value=16000;far.Q.value=.3;erhu.connect(far).connect(hp);hp.connect(an);hp.connect(master);hp.connect(rev);
 // Only short fragments are reversed: a second full copy would cost about 80 MB.
 const song=async name=>{const b=await ac.decodeAudioData(await(await fetch(`/games/halcyon/audio/${TRACKS[name].file}`)).arrayBuffer());return{...TRACKS[name],name,b,end:b.duration-TRACKS[name].tail,frag:Array.from({length:7},(_,i)=>{const r=b.sampleRate,n=r*6,o=Math.floor((8+i*28)*r),src=b.getChannelData(0),f=ac.createBuffer(1,n,r),d=f.getChannelData(0);for(let k=0;k<n;k++)d[k]=src[o+n-1-k]||0;return f;})};};
 let cur,wanted=first,fetching=false;const heard={};
 await Promise.all([song(first).then(s=>{cur=s;}),...[['w1','water1.mp3'],['w2','water2.mp3']].map(async([k,f])=>{B[k]=await ac.decodeAudioData(await(await fetch(`/games/halcyon/audio/${f}`)).arrayBuffer());})]);
 const waters=['w1','w2'].map((k,i)=>{const s=ac.createBufferSource(),g=ac.createGain(),lp=ac.createBiquadFilter();s.buffer=B[k];s.loop=true;s.loopStart=.3;s.loopEnd=B[k].duration-.3;g.gain.value=0;lp.type='lowpass';lp.frequency.value=9000;s.connect(lp).connect(g).connect(master);s.start(0,i*7);return{s,g,lp};});
 const drone=(f,type,dark)=>{const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type=type;o.frequency.value=f;g.gain.value=0;l.frequency.value=.05+Math.random()*.08;lg.gain.value=f*.004;l.connect(lg).connect(o.frequency);l.start();
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=dark?170:700;o.connect(lp).connect(g);g.connect(master);g.connect(rev);o.start();return g;};
 const calmD=[drone(73.42,'sine'),drone(110,'sine'),drone(220.4,'sine')],darkD=[drone(36.7,'sawtooth',1),drone(38.9,'sawtooth',1),drone(73.1,'sawtooth',1)];
 // Hold music: plucks, bells and claps over the four chords every advert uses.
 const hold=ac.createGain();hold.gain.value=0;hold.connect(master);hold.connect(an);const hv=ac.createGain();hv.gain.value=.12;hold.connect(hv).connect(rev);
 const nb=ac.createBuffer(1,ac.sampleRate*.2,ac.sampleRate);{const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
 const hz=n=>440*Math.pow(2,(n-69)/12),note=(t,n,v,len,type='triangle',h=0)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=hz(n);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0006,t+len);o.connect(g).connect(hold);o.start(t);o.stop(t+len+.05);if(h){note(t,n+h,v*.22,len*.35,'sine');}};
 const clap=(t,v)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;f.type='bandpass';f.frequency.value=1500;f.Q.value=.8;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);s.connect(f).connect(g).connect(hold);s.start(t);};
 const CH=[[53,57,60,65],[48,55,60,64],[50,57,62,65],[46,53,58,62]],TUNE=[[0,81],[1.5,79],[2,77],[3,72],[4,76],[5.5,77],[6,79],[8,77],[9.5,76],[10,74],[11,69],[12,70],[13.5,72],[14,74],[15,76]];let bar=0,barN=0;
 const muzak=now=>{const b=60/118;if(!bar){bar=now+.9;barN=0;[[0,72],[.13,76],[.26,79],[.42,84]].forEach(([d,n],i)=>note(now+d,n,.26,i===3?1.3:.4,'triangle',12));clap(now+.42,.4);}
while(bar<now+.4){const up=Math.floor(barN/8)%4,c=CH[barN%4].map(n=>n+up);note(bar,c[0]-12,.34,.5);note(bar+b*2.5,c[0]-12,.22,.3);for(let i=0;i<8;i++)note(bar+i*b/2,c[[0,2,1,3,2,1,3,2][i]]+12,i%2?.09:.14,.32,'triangle',12);for(const h of [1,3])clap(bar+h*b,.30);
  if(barN>1)for(const [p,n] of TUNE)if((p/4|0)===barN%4){note(bar+(p%4)*b,n+up,.17,.55,'square');note(bar+(p%4)*b,n+up+12,.10,.8,'sine',12);}bar+=b*4;barN++;}};
 // The manager's blows: a thud, slammed metal, and a torn scrap of the recording dragged down low.
 let duck=0;const blow=ac.createGain();blow.gain.value=.95;blow.connect(master);blow.connect(an);const bw=ac.createGain();bw.gain.value=.55;blow.connect(bw).connect(rev);
 const crush=ac.createWaveShaper();{const c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(x*7);}crush.curve=c;}const cl=ac.createBiquadFilter();cl.type='lowpass';cl.frequency.value=1100;crush.connect(cl).connect(blow);
 const drop=(t,a,b,len,v)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len*.7);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(blow);o.start(t);o.stop(t+len);};
 const slam=(t,f,v,len)=>{for(const [r,a] of [[1,1],[1.483,.7],[2.394,.5],[3.61,.3]]){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.frequency.value=f*r;b.Q.value=38;g.gain.setValueAtTime(v*a*5,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(b).connect(g).connect(blow);s.start(t);s.stop(t+len);}};
// A purr is breath chopped about 26 times a second, slower going in than out.
 const pg=ac.createGain();pg.gain.value=0;pg.connect(master);{const b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=b.getChannelData(0);let lp=0;for(let i=0;i<d.length;i++){const t=i/ac.sampleRate,inn=t<1.4,u=inn?t/1.4:(t-1.4)/1.6,rate=inn?26:23,ph=t*rate%1;lp+=(Math.random()*2-1-lp)*.09;d[i]=(lp*2.2+Math.sin(ph*6.283)*.22)*Math.exp(-ph*4.5)*Math.pow(Math.sin(u*3.1416),.5)*(inn?.75:1);}const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.connect(pg);s.start();}
 const tg=ac.createGain(),tl=ac.createBiquadFilter();tg.gain.value=0;tl.type='lowpass';tl.frequency.value=120;tl.Q.value=5;const to=[49,51.6,73.8].map(f=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(tl);o.start();return[o,f];});tl.connect(tg);tg.connect(master);tg.connect(rev);let tz=0;
 const open=ac.createGain();open.gain.value=0;for(const f of [146.83,220,293.9]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=f>250?.35:1;o.connect(g).connect(open);o.start();}open.connect(rev);
 const voice=(at,cents,pan)=>{const o=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();o.buffer=cur.b;o.loop=true;o.loopEnd=cur.end;o.detune.value=cents;g.gain.value=0;p.pan.value=pan;o.connect(g).connect(p).connect(erhu);o.start(0,at%cur.end);return{o,g};};
 let lead=null,shade=null,pos=0,rate=1,last=0,next=0;
 const lev=new Float32Array(an.fftSize);let env=0;
 // The trip: the recording starts answering itself.
 const dl=ac.createDelay(2),fb=ac.createGain(),ds=ac.createGain(),df=ac.createBiquadFilter();dl.delayTime.value=.46;fb.gain.value=0;ds.gain.value=0;df.type='bandpass';df.frequency.value=900;df.Q.value=.5;hp.connect(ds).connect(dl).connect(df).connect(fb).connect(dl);df.connect(rev);df.connect(master);let tv=-1;
 const ho=ac.createOscillator(),ho2=ac.createOscillator(),hg=ac.createGain();hg.gain.value=0;ho2.type=ho.type='sine';ho.connect(hg);ho2.connect(hg);hg.connect(master);hg.connect(rev);ho.start();ho2.start();
 const glass=(t,f,v,len)=>{for(const [r,a] of [[1,1],[2.756,.4],[5.404,.18]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+len/r**.5);o.connect(g);g.connect(master);g.connect(rev);o.start(t);o.stop(t+len);}};
 return{ac,
  // Changes the music. The old track plays on until the new one is ready, then they cross.
  play(name){wanted=name;if(fetching||name===cur.name)return;fetching=true;song(name).then(s=>{fetching=false;if(wanted!==name)return;const t=ac.currentTime;heard[cur.name]=pos;for(const v of [lead,shade])if(v){v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,1.1);v.o.stop(t+7);}lead=shade=null;cur=s;},()=>{setTimeout(()=>{fetching=false;},8000);});},
  trip(z){if(Math.abs(z-tv)<.01)return;tv=z;const t=ac.currentTime;ds.gain.setTargetAtTime(.75*z,t,.5);fb.gain.setTargetAtTime(.68*Math.min(1,z),t,.5);dl.delayTime.setTargetAtTime(.46+.10*z,t,1.5);},
  hold(z){const t=ac.currentTime;hg.gain.setTargetAtTime(z>0?.03+.09*z:0,t,z>0?.05:.08);ho.frequency.setTargetAtTime(220*Math.pow(2,z),t,.04);ho2.frequency.setTargetAtTime(220*Math.pow(2,z)*1.505,t,.04);},
  take(n,odd){const t=ac.currentTime,f=[293.7,349.2,440][n];glass(t,f*2,.22,3);glass(t+.09,f*3*(1+.03*odd),.12,2.4);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=cur.frag[n];s.playbackRate.value=1+.5*odd;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+1.2);g.gain.linearRampToValueAtTime(0,t+3.2);s.connect(g).connect(ds);g.connect(rev);s.start(t);s.stop(t+3.4);},
  gift(){const t=ac.currentTime;[293.7,349.2,440,587.3,880].forEach((f,i)=>glass(t+1.4+i*.11,f*2,.16,5));},
  hit(n,size,level){const t=ac.currentTime,first=n===1;if(first)duck=t+2.6;drop(t,first?120:95+50*size,first?22:30,first?1.8:.55,first?1:.8);slam(t+.012,(level?118:150)*(1+.5*size)*(.94+Math.random()*.12),first?.5:.26+.2*size,first?2.6:.7);
   const s=ac.createBufferSource(),g=ac.createGain(),len=first?1.9:.38+.3*size;s.buffer=cur.b;s.playbackRate.setValueAtTime((level?.26:.34)+.22*size,t);s.playbackRate.linearRampToValueAtTime(.16,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35+.4*size,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(g).connect(crush);s.start(t,20+Math.random()*150);s.stop(t+len);},
  rip(size=.6){const t=ac.currentTime;for(let i=0;i<4;i++){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),a=t+i*.022,len=.22+.25*size;s.buffer=nb;s.loop=true;s.playbackRate.value=.55+.12*i;f.type='bandpass';f.Q.value=1.3;f.frequency.setValueAtTime(3400-i*350,a);f.frequency.exponentialRampToValueAtTime(700,a+len);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.08+.25*size,a+.015);g.gain.exponentialRampToValueAtTime(.001,a+len);s.connect(f).connect(g).connect(blow);s.start(a);s.stop(a+len);}},
  radiator(){const t=ac.currentTime;slam(t,310,.5,2.6);slam(t+.16,298,.25,2.2);drop(t,90,40,.5,.6);},
  smash(){const t=ac.currentTime;drop(t,140,40,.35,.9);slam(t+.01,900,.3,.3);[2100,2900,3700,4600].forEach((f,i)=>glass(t+.02+i*.035,f,.07,.5));},
  purr(z){pg.gain.setTargetAtTime(.5*z,ac.currentTime,z?1.4:.5);},
  boom(){const t=ac.currentTime;duck=t+4;drop(t,150,16,3.6,1);slam(t,62,.7,3.8);slam(t+.05,97,.5,3);},
  tension(z){if(z===tz)return;tz=z;const t=ac.currentTime;tg.gain.setTargetAtTime(.20*Math.pow(z,.7),t,z?.12:.04);tl.frequency.setTargetAtTime(110+1300*z*z,t,.12);for(const [o,f] of to)o.frequency.setTargetAtTime(f*(1+1.1*z),t,.18);},info:()=>({track:cur.name,pos:+pos.toFixed(1),rate:+rate.toFixed(2),shade:!!shade}),fade(){master.gain.setTargetAtTime(0,ac.currentTime,1);},mute(x){master.gain.setTargetAtTime(x?0:.9,ac.currentTime,.1);},
  tick(m,n,k=0){const t=ac.currentTime,set=(p,v,k=.8)=>p.setTargetAtTime(v,t,k);
   if(!lead){pos=heard[cur.name]||0;lead=voice(pos,0,0);set(lead.g.gain,.95*cur.gain,2.2);last=t;}
   pos=(pos+rate*(t-last))%cur.end;last=t;rate=Math.pow(2,-m);lead.o.playbackRate.value=rate;
   if(m>.25&&!shade)shade=voice(pos,31,.45);
   if(shade){shade.o.playbackRate.value=rate;set(shade.g.gain,.6*cur.gain*Math.max(0,m-.25));if(m<.03){shade.g.gain.cancelScheduledValues(t);shade.o.stop(t+.1);shade=null;}}
   if(m>.55&&t>next){const o=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner(),d=12;o.buffer=cur.frag[Math.random()*cur.frag.length|0];o.playbackRate.value=.5;p.pan.value=Math.random()*1.4-.7;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.45*m,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g).connect(p).connect(erhu);o.start(t);next=t+8+Math.random()*8;}
   // Neutral hears the same take from across the water.
   const mid=n*(1-m);set(far.frequency,k>.3?2600:16000*Math.pow(.085,mid),k>.3?.2:1.2);set(hp.frequency,cur.low+(800-cur.low)*k,.2);set(erhu.gain,(1-.80*k)*(t<duck?.02:1),t<duck?.03:.5);set(hold.gain,.5*k,.25);if(k>.3)muzak(t);else bar=0;set(wet.gain,.4+.75*mid,1.2);set(open.gain,.05*mid);
   set(waters[0].g.gain,(.42-.12*m)*(1-.62*mid)*(1-k));set(waters[1].g.gain,.2*(1-n)*(1-k));waters.forEach(w=>{set(w.lp.frequency,9000*Math.pow(.05,m));set(w.s.playbackRate,1-.58*m);});
   calmD.forEach((g,i)=>set(g.gain,[.045,.025,0][i]*(1-n)*(1-k)));darkD.forEach((g,i)=>set(g.gain,[.2,.13,.08][i]*m*(t<duck?.05:1),t<duck?.05:.8));
   an.getFloatTimeDomainData(lev);let s=0;for(const v of lev)s+=v*v;s=Math.min(1,Math.sqrt(s/lev.length)*5);env+=(s-env)*(s>env?.3:.06);return env;}};
}
