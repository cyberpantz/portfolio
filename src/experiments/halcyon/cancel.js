// "Cancel Anytime", from the portfolio's Chatbots, staged in the scene.
// Every choice does what its label says. The world is lovely whenever you give in, and darkens each time you insist.
const CX=/\b(cancel|no|stop|don.?t|refuse|end it)\b/i,MANAGER={label:'Let me speak to your manager',go:'manager',re:/manager|supervisor|boss/i};
export const HARDSHIP=/\b(afford|groceries|rent|eviction|overdraft|overdrawn|debt|skip(ping)? meals|money for food|stolen?|fraud|not my card|unauthori[sz]ed)\b/i;
export const WANTS_OUT=/\b(cancel\w*|unsubscribe)\b/i;
export const FIRST={line:'Absolutely — I can start that for you right now. Can you tell us why you want to cancel?',choices:[
 {label:'It’s too expensive',go:'offer',re:/expens|cost|price|much|cheap/i},{label:'I never use it',go:'year',re:/never use|don.?t use|not using/i},
 {label:'I never meant to subscribe',go:'vault',re:/meant|trial|mistake|accident/i},{label:'I’d rather not say',go:'why',re:/rather not|none of|private/i}]};
export const NODES={
 why:{mood:.5,g:'watch',say:'Of course. No pressure at all.',sub:'Our system does need a reason for canceling before it’ll let me proceed. Closest one is fine.',choices:[
  {label:'Cost, I suppose',go:'offer',re:/cost|expens|price/i},{label:'I never use it',go:'year',re:/never use|don.?t use/i},{label:'I never meant to subscribe',go:'vault',re:/meant|trial|mistake/i},{label:'Still rather not say',go:'other',re:/rather not|no\b|still/i}]},
 other:{mood:.55,g:'still',say:'I’ve put it down as Other.',sub:'That’s enough for the system. Next it wants to confirm it’s really you.',ms:5200,auto:'vault'},
 offer:{corp:1,mood:.12,g:'bloom',say:'An exclusive offer.',sub:'Cost is completely understandable, especially right now.',
  table:[['Premium, 40% off for 6 months','$5.99 a month','You save $24.00','Keeps everything'],['Pause for 3 months','$0.00 a month','You save $29.97','Keeps everything'],['Cancel (not recommended)','$0.00 a month','You save nothing','Keeps nothing']],
  choices:[{label:'Take the 40% off',go:'kept',re:/40|discount|take/i},{label:'Pause it instead',go:'kept',re:/pause/i},{label:'No — cancel',go:'lite',cancel:1,re:CX},{label:'I need to think about it',go:'kept',re:/think|not sure|maybe/i}]},
 lite:{corp:1,mood:.55,g:'sway',say:'Understood. Cancelling.',sub:'One thing I’m able to do without any waiting: move you to Lite for $2.99. It stays on the same card, so there’s nothing for you to set up.',choices:[{label:'Move me to Lite',go:'kept',re:/lite|move|ok|yes/i},{label:'No. Cancel it',go:'vault',cancel:1,re:CX}]},
 year:{corp:1,mood:.3,g:'bloom',say:'1,095 consecutive days of billing.',sub:'Let me pull up your year before we go ahead. There’s still a lot here for you. Shall I keep it running?',
  table:[['41 emails sent to you','recipes, offers and one birthday message'],['3 features added','you have not opened any of them yet'],['1 recipe saved','Tomato Soup, 14 March'],['Silver status','you were entered automatically']],
  choices:[{label:'Keep it running',go:'kept',re:/keep|yes/i},{label:'No, cancel it',go:'vault',cancel:1,re:CX}]},
 vault:{mood:.74,g:'watch',say:'I’ll just confirm it’s really you.',stages:['Platinum Identity Protection','Sending a code to your email','Waiting for confirmation','Verifying your identity','Identity could not be verified'],ms:9000,open:-1,push:1.5,auto:'fail'},
 fail:{mood:.8,g:'close',say:'I wasn’t able to verify it’s you.',choices:[{label:'Try again',go:'vault',re:/again|retry/i},{label:'Verify another way',go:'call',re:/another|other|phone|call|person|human/i},MANAGER]},
 call:{mood:.72,g:'sway',say:'A specialist can verify you by phone.',sub:'Next available',grid:['Tomorrow','Thursday','Friday'].map(d=>[d,'9:00am','11:30am','2:00pm']),ms:6500,auto:'none'},
 none:{mood:.82,g:'still',say:'Nothing available to book.',sub:'No phone slots in the next 30 days. The callback list is currently running at 5–7 months.',choices:[{label:'Join the callback list',go:'survey',re:/callback|join|list/i},{label:'Try the code again',go:'vault',re:/code|again/i},MANAGER]},
 survey:{corp:1,mood:.45,g:'watch',say:'You’re on the list.',sub:'While you’re here: how likely are you to recommend us to a friend?',choices:['Not at all','Unlikely','Neutral','Likely','Extremely'].map(l=>({label:l,go:'almost',re:new RegExp('^\\W*'+l,'i')}))},
 almost:{mood:.78,g:'close',say:'You’re almost done. Step 9 of 4.',sub:'Thank you — that’s really helpful feedback. Last step is to confirm the cancellation.',choices:[{label:'Confirm cancellation',go:'still',cancel:1,re:/confirm|cancel|yes/i},{label:'Actually, keep my plan',go:'kept',re:/keep/i},MANAGER]},
 manager:{boss:1,mood:1,g:'flood'},
 still:{corp:1,mood:0,g:'bloom',say:'Good news — your plan is unchanged!',sub:'Your next payment is $9.99, in 6 days. Anything else I can help with today?',end:1},
 kept:{mood:0,g:'bloom',say:'Wonderful — you’re all set.',sub:'Your subscription is active. Your next renewal has already been arranged.',end:1},
};
const AGAIN=[{label:'Cancel my subscription',go:'why',cancel:1,re:CX},{label:'Is there a human I can speak to?',go:'call',re:/human|person/i},MANAGER];
const BOSS=[{name:'XAL-9000',say:'I am here to help you not.',first:'I heard you.',again:'Do it again.',taunts:['Your feedback is important to us.','Have you considered Premium Lite?','Please hold.'],step:.075},
 {name:'XAL-9001',say:'Your case has been escalated to me. Again.',first:'You again.',again:'I kept your place in the queue.',taunts:['This call may be recorded for quality and training.','Did you know you can pause instead?','Please continue to hold.'],step:.062}];
export const BANK='Stop the payment at your bank. You do not need this company’s permission to stop paying it. Your bank or card issuer can block the payment directly, and you can ask them to do it today. In the UK, the EU and much of the US, you have a legal right to cancel a continuous payment authority through your bank, whatever the merchant says. (This company and subscription are not real. The advice is.)';

// stage: {say, mood(v), gesture(name), pose:{open,push}, care(text), count()}
export function cancelPiece(root,stage,nodes=NODES,again=AGAIN){
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),mk=(t,c,x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e;};
 let run=0,here=null,choices=[],fight=null;
 const clear=()=>{stage.pose.open=stage.pose.push=0;fight=null;choices=[];};
 function buttons(list){const had=root.dataset.kb==='1',row=mk('div','choices');choices=list;
  for(const o of list){const b=mk('button','',o.label);b.type='button';if(o.act)b.dataset.act=o.act;b.onclick=e=>{root.dataset.kb=e.detail===0?'1':'';pick(o);};row.append(b);}
  root.append(row);if(had)row.firstChild.focus();}
 function pick(o){if(!choices.includes(o))return;if(o.cancel)stage.count();if(o.act)stage.act(o.act);go(typeof o.go==='function'?o.go():o.go);}
 async function go(id){const me=++run,n=nodes[id];here=id;clear();root.replaceChildren();root.classList.remove('in');stage.mood(n.mood,n.corp);stage.gesture(n.g);stage.node?.(n);
  if(n.boss)return boss(me);
  stage.say(n.say);stage.pose.open=n.open||0;stage.pose.push=n.push||0;await wait(1500);if(me!==run)return;
  const sub=mk('p','sub',n.sub||'');sub.setAttribute('aria-live','polite');root.append(sub);
  if(n.table){const t=mk('div','table');for(const [h,...c] of n.table){const d=mk('div','');d.append(mk('b','',h),...c.map(x=>mk('span','',x)));t.append(d);}root.append(t);}
  if(n.grid){const t=mk('div','table');for(const [h,...c] of n.grid){const d=mk('div','');d.append(mk('b','',h),...c.map((x,i)=>{const s=mk('s','',x);s.setAttribute('aria-label',x+', taken');s.style.setProperty('--d',(i+Math.random())*.7+'s');return s;}));t.append(d);}root.append(t);}
  root.classList.add('in');if(n.act)stage.act(n.act);
  if(n.close)return stage.close();
  for(const [text,act,ms] of n.beats||[]){sub.textContent=text;stage.act(act);await wait(ms);if(me!==run)return;}
  if(n.stages)for(const s of n.stages){sub.textContent=s;await wait(n.ms/n.stages.length);if(me!==run)return;}
  else if(n.auto)await wait(n.ms);
  if(me!==run)return;if(n.auto)return go(n.auto);
  buttons(n.end?again:n.choices);}
 async function boss(me){for(let level=0;level<BOSS.length;level++){const L=BOSS[level];stage.mood(1);stage.say(L.say);await wait(1800);if(me!==run)return;
   root.replaceChildren(mk('p','sub',L.name));root.classList.add('in');const row=mk('div','choices'),hit=mk('button','hit','Cancel my subscription'),out=mk('button','','Return to chat');
   hit.type=out.type='button';out.onclick=()=>go('almost');hit.onkeydown=e=>{if(e.repeat)e.preventDefault();};row.append(hit,out);root.append(row);hit.focus();
   let size=0,told=0,n=0,last=performance.now();const tell=t=>{const p=root.querySelector('.sub');p.textContent=t;p.classList.remove('jab');void p.offsetWidth;p.classList.add('jab');};
   await new Promise(done=>{fight=()=>{const t=performance.now();size*=Math.exp(-.22*(t-last)/1000);last=t;stage.pose.open=size*1.25;stage.pose.push=size*2.7;stage.pose.swell=size;if(me!==run){stage.pose.swell=0;done();}};
    hit.onclick=()=>{if(size>=1)return;size+=L.step;n++;stage.count();stage.hit(n,Math.min(size,1),level);hit.style.setProperty('--s',size.toFixed(2));hit.classList.remove('struck');void hit.offsetWidth;hit.classList.add('struck');if(n===1)tell(L.first);else if(n===3)tell(L.again);else if(n>4&&told<3&&size>[.3,.55,.8][told])tell(L.taunts[told++]);if(size>=1)done();};});
   fight=null;if(me!==run)return;stage.pose.open=stage.pose.push=stage.pose.swell=0;stage.burst();root.classList.remove('in');root.replaceChildren();
   if(level===0){stage.say('XAL-9001 has been assigned to your case.');await wait(5200);if(me!==run)return;}}
  stage.say('Sorry, something went wrong.');await wait(1600);if(me!==run)return;
  root.append(mk('p','sub','Please try again later.'));const row=mk('div','choices'),ok=mk('button','','OK');ok.type='button';ok.onclick=()=>go('still');row.append(ok);root.append(row);root.classList.add('in');ok.focus();}
 return{go,tick:()=>fight?.(),here:()=>here,stop(){run++;clear();root.replaceChildren();root.classList.remove('in');},
  match:t=>choices.find(o=>o.re.test(t)),pick};
}
