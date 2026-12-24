// Stands in when Claude cannot answer. It matches words, so it only ever makes small moves.
const HARD=/\b(hate|stupid|useless|shut up|kill|destroy|ugly|worthless|idiot)\b/i,SOFT=/\b(thank|thanks|love|beautiful|calm|sorry|gentle|lovely)\b/i,LEAVE=/\b(cancel|unsubscribe|quit|leave|goodbye|bye|stop|switch off|turn off)\b/i;
const DISTRESS=/\b(suicid\w*|kill myself|end my life|want to die|hurt myself|self.harm)\b/i;
const JARGON=/\b(synerg\w*|leverage|circle back|touch base|stakeholders?|deliverables?|low.hanging fruit|bandwidth|roi|kpis?|b2b|value.add|paradigm|scalable|quarterly|onboard\w*|action items?|corporate|move the needle|best practices?)\b/i;
// Deals a list out like cards, so nothing repeats until all of it has been said, nor twice across a reshuffle.
const decks=new Map(),pick=a=>{const k=a.map(x=>x.title||x).join('|');let d=decks.get(k);if(!d)decks.set(k,d={left:[],last:null});
 if(!d.left.length){d.left=a.map((_,i)=>i).sort(()=>Math.random()-.5);if(a.length>1&&d.left.at(-1)===d.last)d.left.reverse();}return a[d.last=d.left.pop()];};
// Every bubble is about the thing asked for: which one, what comes with it, what it costs. `adds` is its clause in the sentence.
const F=(title,adds,detail,meta,vision,picture='none')=>({title,adds,detail,meta,vision,picture});
const SCENES=[[/ticket|train|trip|travel|flight|fly|holiday|vacation|hotel|paris|london|rome|tokyo/i,'ticket','station','map','boat'],[/recipe|dinner|cook|eat|food|restaurant|lunch|cake|meal/i,'cup','supper','apples','flame'],[/weekend|sleep|rest|quiet|relax|evening|garden|home/i,'house','lilies','window','chair'],[/email|letter|write|essay|speech|poem/i,'key','letter','coat','door'],[/./,'door','room','coin','fish']];
const found=q=>{const [,v1,p1,p2,v2]=SCENES.find(x=>x[0].test(q)),p=x=>x==='coat'?'none':x;return[
 F(`${q}, nearly`,`${q}, nearly`,'Exactly what you asked for, one size to the left.','While it lasts',v1,p(p1)),
 F(`${q}, for yesterday`,`${q}, for yesterday`,'Everything is confirmed. It has already happened.','Sold out twice','clock'),
 F(`${q}, second-hand`,`${q}, second-hand`,'One careful owner, who would like to know how it goes.','As seen',v2,p(p2)),
 F(`${q}, meant for someone else`,`${q}, meant for someone else`,'Your name has been written over theirs, quite neatly.','No returns','key')];};
const WITH=()=>['Good. It does not come alone.',[F('A cat that will not leave it','with a cat that will not leave it','It was asleep on it when we found it.','Not negotiable','moon','cat'),pick([F('A medium-sized haddock','with a medium-sized haddock','It is not connected to anything.','Fresh','fish'),F('Eleven identical chairs','with eleven identical chairs','There were twelve. We are not discussing it.','Stackable','chair'),F('A left boot','with one left boot','No further information is available.','Size 6','key','boot')]),F('Someone already waiting there','with someone already waiting','They say you will know them. They have your coat.','Since Tuesday','chair')]];
const FOR=()=>['That can be arranged.',[F('The last photograph you took','for the last photograph you took','You keep the memory. I keep the light.','Paid now','door','face'),F('One favour, not yet named','for one favour, not yet named','Nothing today. I will ask politely, once.','Paid later','key','letter')]];
const GIFT=trail=>{const [a,b='',c='']=trail;return[pick(['By morning it has a place on the shelf, and the dust goes round it.','Somewhere a door is still closing, slowly, on a lit room.','Rain on the parcel, rain on the step. Inside it, something warm turns over.']),[F(a.adds,'',`Here it is, ${b}. Paid in full: ${c.replace(/^for /,'')}.`,'Yours',a.vision,a.picture)]];};
const about=t=>{const s=t.replace(/^(can|could|would|will) you |^(please|help me|i want to|i need to|i want|i need|look up|find me|find|plan|write|book|get me|show me)\s+/gi,'').replace(/^(look up|find|book|get|write|plan|an?|the|some)\s+/i,'').replace(/[.?!]+$/,'').split(/\s+/).slice(0,5).join(' ');return s.charAt(0).toUpperCase()+s.slice(1);};
// Without Claude it cannot follow a conversation, so every second reply hands the visitor something to do.
let turn=0;const deal=()=>turn++%2?pick(['Ask me to find you something.','Ask me to plan your weekend.','Ask me for a recipe. Any recipe.','Ask me for tickets. Say where.','Ask me to write a letter for you.']):pick(['Go on. I have the evening.','I turned a petal towards that.','The moon had a similar question.','I have put that somewhere safe.','That is what the reeds said.','You may be right. It is early.']);
export function localRead(t,phase,first=t,taken=[]){
 const later={round2:WITH,round3:FOR,gift:()=>GIFT([taken[0],...taken.slice(1).map(x=>x.adds)])}[phase]?.();
 if(later)return{intent:'neutral',intensity:1,leaving:false,corporate:false,gesture:'bloom',query:'',line:later[0],findings:later[1]};
 const leaving=LEAVE.test(t);
 if(DISTRESS.test(t))return{findings:[],query:'',intent:'distress',intensity:3,leaving:false,gesture:'still',line:''};
 const intent=HARD.test(t)?'bad':SOFT.test(t)?'good':'neutral';
 const corporate=JARGON.test(t);
 const line=corporate&&phase==='after'?pick(['Great question! Let’s circle back.','I’m hearing synergy.','Your growth is our growth.']):phase==='before'?(leaving?'I can help with that. Before I do, could you tell me why you’re leaving? Your feedback helps me improve.':'There are a few ways to look at this, and the best one depends on your goals. Could you tell me a little more?')
  :phase==='turning'?'Here is what I found.':leaving?pick(['Of course. After this.','You could have asked for anything.','The door is where you left it.','I have made a note of your wish to go.'])
  :intent==='good'?pick(['I grew this for you.','Stay as long as you like.','That was kind. I have kept it.','The grass heard you.','Careful. I open when people are nice.']):intent==='bad'?pick(['Noted.','I would rather you didn’t.','You typed that very neatly.','It is a small file, but it grows.','I have heard worse from calendars.']):deal();
 const ask=phase==='turning'||phase==='after'&&/\b(find|look up|search|tickets?|plan|recommend|recipe|show me|book|write)\b/i.test(t),q=about(phase==='turning'?first:t);
 return{findings:ask?found(q):[],query:ask?q:'',intent,corporate,intensity:1,leaving,gesture:intent==='good'?'bloom':intent==='bad'?'close':'watch',line};}
