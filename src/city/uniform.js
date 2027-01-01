// What a sentry may ask a man in uniform, and what the player can learn beforehand. Plain data and rules, no game objects.
// Owner, 2026-12-31: right answers come "by luck or by remembering things u questioned nearby tied soldiers about or extracted from papers".
// So the game never marks the right option; what was learned stays readable in the notes. All names are invented.
export const POOLS={
 word:{ask:['Halt. Password.','Password. Quickly.'],list:['Rowan','Granary','Ferryman','Lantern','Birch bark','Samovar','Milestone','Kingfisher'],say:v=>v+'.',learn:v=>`The password is “${v}”.`,paper:v=>`Password until further notice: ${v}`},
 officer:{ask:['Who is officer of the watch?','Who sent you here?'],list:['Captain Zorin','Lieutenant Makeev','Captain Drozd','Major Sychyov','Lieutenant Beryoza','Captain Lunin'],say:v=>v+'.',learn:v=>`${v} has the watch.`,paper:v=>`Officer of the watch: ${v}`},
 platoon:{ask:['Which platoon?','Who are you with?'],list:['First platoon','Second platoon','Third platoon','Transport','Signals','The kitchen'],say:v=>v+'.',learn:v=>`The new faces here are from: ${v.toLowerCase()}.`,paper:v=>`Replacements expected from: ${v.toLowerCase()}`},
 errand:{ask:['What do you want here?','And your business?'],list:['Batteries for the radio','A count of the blankets','The mail bag','A pump for the lorry','Boots, size forty-four','Lamp oil'],say:v=>v+'.',learn:v=>`They are waiting for somebody about this: ${v.toLowerCase()}.`,paper:v=>`Outstanding: ${v.toLowerCase()}`}
};
export const KINDS=Object.keys(POOLS);
export const DISTRICTS=['baths','stairs','liberty','rustaveli','vera','mast'];
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return (h^h>>>15)>>>0};

// One answer per district and question. `turn` moves on when a false soldier was found out there: then they change everything.
export function uniformRules(seed=1){
 let turns={},known=new Set();
 const key=(d,k)=>d+':'+k,turn=d=>turns[d]||0;
 const answer=(d,k)=>{const L=POOLS[k].list,a=hash(seed+key(d,k))%L.length;return L[(a+turn(d)*(1+hash(key(d,k))%(L.length-1)))%L.length]};
 return {
  answer,knows:(d,k)=>known.has(key(d,k)),
  // the next thing not yet known there; null if he has nothing new
  learn(d,pick=0){const left=KINDS.filter(k=>!known.has(key(d,k)));if(!DISTRICTS.includes(d)||!left.length)return null;const k=left[Math.floor(pick*left.length)%left.length];known.add(key(d,k));return {kind:k,value:answer(d,k)}},
  // three answers in random order, exactly one right
  question(d,avoid=[],rnd=Math.random){
   const free=KINDS.filter(k=>!avoid.includes(k)),kind=(free.length?free:KINDS)[Math.floor(rnd()*(free.length||KINDS.length))],P=POOLS[kind],right=answer(d,kind);
   const wrong=P.list.filter(v=>v!==right);while(wrong.length>2)wrong.splice(Math.floor(rnd()*wrong.length),1);
   const options=[...wrong];options.splice(Math.floor(rnd()*3),0,right);
   return {kind,ask:P.ask[Math.floor(rnd()*P.ask.length)],options:options.map(P.say),right:options.indexOf(right)}
  },
  changed(d){turns[d]=turn(d)+1;for(const k of KINDS)known.delete(key(d,k))},
  notes:d=>KINDS.filter(k=>known.has(key(d,k))).map(k=>POOLS[k].paper(answer(d,k))),
  snapshot:()=>({seed,turns:{...turns},known:[...known]}),
  restore(s){if(Number.isSafeInteger(s?.seed))seed=s.seed;turns={};for(const d of DISTRICTS)if(Number.isSafeInteger(s?.turns?.[d])&&s.turns[d]>0)turns[d]=s.turns[d];
   known=new Set((Array.isArray(s?.known)?s.known:[]).filter(q=>{const [d,k]=String(q).split(':');return DISTRICTS.includes(d)&&!!POOLS[k]}))}
 }
}
