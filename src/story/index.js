// Mission director: objectives, radio, overheard talk, win/fail and rank. Text in data.js / lines.js.
import {data} from './data.js';import {RADIO,PLACES,PA,PA_ALARM,TALK,RANKS} from './lines.js';import {Dialogue} from './dialogue.js';import {Civilians} from './civilians.js';import {createCheckpoints} from './checkpoint.js';import {createResults} from './results.js';
// Plain values and sets of S that a checkpoint keeps; the rest are timers.
const KEPT=['phase','time','tags','tagGoal','total','kills','stealth','byHand','shots','detected','alarms','optional','officerDown','half','pa','paOrder'],SETS=['tagged','cut','freed','papers','places','heard'];
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pick=a=>a[Math.floor(Math.random()*a.length)];
export function create(ctx){
 const{bus}=ctx,world=()=>ctx.world.markers;let S={},runs=0,resetting=true;
 const dlg=new Dialogue((speaker,text,seconds,info)=>{ctx.ui.subtitle?.(speaker,text,seconds,info);bus.emit('dialogue',{speaker,text,seconds,...info})});
 const civ=new Civilians(ctx,c=>fail('civilian',c));
 const live=()=>!resetting&&S.started&&!S.over&&ctx.state==='playing';
 const cue=(id,o)=>dlg.cue(id,RADIO[id],o);
 const on=(t,f)=>bus.on(t,p=>{if(live())f(p||{})});
 const drops=(...ids)=>ids.forEach(i=>dlg.drop(i));
 const alive=()=>ctx.ai?.enemies?.filter(e=>e.alive)||[];

 // ---- objectives
 const obj=id=>o.objectives.find(x=>x.id===id);
 function add(id,text,optional=false,pos=null){let x=obj(id);if(!x){x={id,text,state:'active',optional,pos:pos?.clone?.()||null};o.objectives.push(x);bus.emit('objective',{id,state:'active',text,optional})}return x}
 function mark(id,state){const x=obj(id);if(!x||x.state===state)return;x.state=state;if(state!=='active')x.pos=null;bus.emit('objective',{id,state,text:x.text,optional:x.optional})}
 const count=(id,label,n,total)=>{const x=obj(id);if(x)x.text=total>1?`${label} (${n}/${total})`:label};
 function optionals(){if(S.optional)return;S.optional=true;const m=world(),n=k=>m[k]?.length||0;
  if(n('alarms')&&!S.alarms){add('alarms','',true);count('alarms','Cut the alarm boxes',S.cut.size,n('alarms'));if(S.cut.size>=n('alarms'))mark('alarms','done')}
  if(n('cages')){add('captives','',true);count('captives','Free the captives',S.freed.size,n('cages'));if(S.freed.size>=n('cages'))mark('captives','done')}
  if(n('intel')){add('intel','',true);count('intel','Collect the garrison\'s papers',S.papers.size,n('intel'));if(S.papers.size>=n('intel'))mark('intel','done')}}
 const clearText=n=>n>0?`Clear the quarter (${n} left)`:'Clear the quarter';
 function descend(quiet){if(S.phase!=='scout')return;S.phase='descend';mark('scout','done');add('descend','Get down to the baths',false,world().flag?.pos);optionals();if(!quiet)cue(S.tags>=S.tagGoal?'scouted':'scoutSkipped');cp.request('scout')}
 function arrive(quiet){if(S.phase==='scout')descend(true);if(S.phase!=='descend')return;S.phase='clear';mark('descend','done');add('clear',clearText(alive().length),false,world().flag?.pos);S.paT=25;
  dlg.drop('scouted');dlg.drop('scoutSkipped');if(!quiet)cue(world().cages?.length?'arrive':'arriveNoCage')}

 // ---- start, win, fail
 function begin(){S.started=true;S.spawn=ctx.player.pos.clone();S.total=alive().length;S.tagGoal=Math.max(1,Math.min(3,S.total));
  add('scout','');count('scout','Scout the quarter and tag soldiers',0,S.tagGoal);add('undetected','Stay undetected',true);cue(runs++?'restart':'start')}
 function finish(){if(S.over)return;mark('flag','done');mark('undetected',S.detected?'failed':'done');for(const x of o.objectives)if(x.state==='active')mark(x.id,x.optional?'failed':'done');
  score();ctx.stats.record=results.record(ctx.difficultyId||'rebel',ctx.stats);cp.clear();S.over=true;S.raise=.35;dlg.clear();ctx.ui.prompt?.(null);ctx.setState('outro')}
 function fail(reason){if(!live())return;S.over=true;o.failReason=reason;o.deathLine=pick(data.civilianFail);dlg.clear();ctx.stats.failReason=reason;bus.emit('mission:failed',{reason,text:o.deathLine});ctx.setState('dead')}
 function sync(){const m=world();Object.assign(ctx.stats,{detected:S.detected,alarms:S.alarms,captives:S.freed.size,captivesTotal:m.cages?.length||0,intel:S.papers.size,intelTotal:m.intel?.length||0,time:S.time,takedownsOnly:S.kills>0&&S.byHand===S.kills})}
 function score(){sync();const s=ctx.stats,part=(n,t)=>t?n/t:1;
  const v=Math.round(40+(S.detected===0?25:S.detected===1?10:0)+(S.alarms?0:15)+12*part(s.captives,s.captivesTotal)+8*part(s.intel,s.intelTotal)),r=v>=95?'S':v>=75?'A':v>=55?'B':'C';
  s.score=v;s.rank=r;[s.rankTitle,s.rankText]=RANKS[r]}

 // ---- events
 on('enemy:tagged',({enemy})=>{if(S.tagged.has(enemy?.id))return;S.tagged.add(enemy?.id);S.tags++;
  if(S.phase==='scout'){count('scout','Scout the quarter and tag soldiers',Math.min(S.tags,S.tagGoal),S.tagGoal);if(S.tags>=S.tagGoal)return descend()}
  const k={sniper:'tagSniper',heavy:'tagHeavy',officer:'tagOfficer'}[enemy?.type];if(!(k&&cue(k))){if(S.tags===1)cue('firstTag');else if(S.tags>=S.total&&S.total>3)cue('allTagged')}});
 on('alert',({level})=>{const was=S.level;S.level=level;if(level===was)return;
  if(level!=='calm')endTalk();else drops('detected','suspicious');
  if(level==='combat'){S.detected++;ctx.stats.detected=S.detected;S.combatAt=S.time;mark('undetected','failed');dlg.drop('scouted');cue('detected');if(S.phase==='scout')descend(true)}
  else if(was==='combat'){if(alive().length&&S.time-S.combatAt>5)cue('lost')}
  else if(level==='suspicious')cue('suspicious');else if(was==='suspicious')cue('suspicionOver')});
 on('enemy:killed',({enemy,stealth,takedown})=>{S.kills++;if(takedown)S.byHand++;S.recent.push(S.time);while(S.time-S.recent[0]>12)S.recent.shift();S.quiet=0;
  const left=alive().filter(e=>e!==enemy).length;if(stealth)S.stealth++;if(S.phase==='scout')descend(true);refresh(left);if(!S.half&&S.total>2&&left<=S.total/2){S.half=true;cp.request('half')}
  if(enemy?.type==='officer'){S.officerDown=true;dlg.drop('pa');if(left)cue('officerDown')}
  else if(left===1&&S.total>2)cue('lastOne');else if(left===2&&S.total>5)cue('lastTwo');
  else if(stealth&&S.stealth===1)cue('stealthKill');else if(stealth&&S.stealth===5&&!S.detected)cue('stealthFive');
  else if(S.recent.length>=5)cue('manyKills');else if(S.total>5&&left<=S.total/2)cue('half')});
 on('shot',({by,suppressed,pos})=>{if(by!=='player')return;S.shots++;if(!suppressed&&S.phase!=='done')cue('loud');
  const c=ctx.camera;if(civ.list.length&&weaponIsGun())civ.shot(c.getWorldPosition(new ctx.THREE.Vector3()),c.getWorldDirection(new ctx.THREE.Vector3()))});
 const weaponIsGun=()=>!/grenade|knife|launcher/i.test(ctx.weapons.current?.id||'');
 on('explosion',({pos,radius=6,by})=>{if(pos&&by!=='enemy'){civ.blast(pos,radius);if(live()&&flat(pos,ctx.player.pos)<120)cue('grenade')}});
 for(const t of['enemy:hit','civilian:hurt'])on(t,({enemy,by})=>{if(t==='civilian:hurt'?by!=='enemy':by==='player'&&/civilian|captive/.test(enemy?.type||''))fail('civilian')});
 on('player:damaged',({health})=>{if(health>0&&health<(ctx.player.maxHealth||100)*.3)cue('lowHealth')});
 on('alarm:disabled',({id})=>{if(S.cut.has(id))return;S.cut.add(id);S.quiet=0;optionals();const n=world().alarms?.length||0;count('alarms','Cut the alarm boxes',S.cut.size,n);
  if(S.cut.size>=n){dlg.drop('alarmCutFirst');if(!S.alarms)mark('alarms','done');cue('alarmCutAll')}else cue('alarmCutFirst');cp.request('alarm')});
 on('alarm:triggered',()=>{S.alarms++;ctx.stats.alarms=S.alarms;optionals();if(S.cut.size<(world().alarms?.length||0))mark('alarms','failed');cue('alarm');
  if(!S.officerDown)dlg.add({id:'paAlarm',p:4,ttl:14,channel:'pa',lines:[['Major Belsky',PA_ALARM]]})});
 on('reinforcements',()=>{cue('reinforcements');if(S.phase==='flag'){S.phase='clear';o.canRaiseFlag=false;o.objectives.splice(o.objectives.indexOf(obj('flag')),1);mark('clear','active')}S.total=Math.max(S.total,alive().length);refresh()});
 on('outpost:cleared',()=>{if(S.phase==='flag')return;arrive(true);S.phase='flag';o.canRaiseFlag=true;S.quiet=0;endTalk();drops('lastOne','lastTwo','half','officerDown','alarm','reinforcements','detected','manyKills','paAlarm','arrive');const x=obj('clear');x.text=clearText(0);mark('clear','done');
  add('flag','Raise the flag in the bath square',false,world().flag?.pos);cue(S.detected||S.alarms?'clearedLoud':'clearedQuiet');cp.request('cleared')});
 on('interact',({kind,id})=>{if(kind==='flag'){if(S.phase==='flag')finish();else cue('flagEarly')}else if(kind==='cage')free(id);else if(kind==='intel')paper(id)});
 on('pickup',({kind,id})=>{if(kind==='intel')paper(id)});
 bus.on('enemy:bark',({enemy,kind})=>{if(!live()||!enemy?.pos||dlg.busy||S.time<S.barkAt||kind==='idle'&&S.time<S.idleAt)return;const v=data.barks[kind];if(!v||flat(enemy.pos,ctx.player.pos)>34)return;
  let t=pick(v);if(t===S.lastBark)t=v[(v.indexOf(t)+1)%v.length];S.lastBark=t;S.barkAt=S.time+4.5;S.idleAt=S.time+25;dlg.add({id:'bark',p:0,ttl:.5,channel:'bark',lines:[['Soldier',t,{enemy,pos:enemy.pos,kind}]]})});
 bus.on('state',({state,prev})=>{if(state==='dead'&&!S.over){S.over=true;o.deathLine=pick(data.deathLines);dlg.clear()}if(state==='menu'){dlg.clear();S.over=true;runs=0}if(state==='complete'&&prev==='outro')ctx.world.raiseFlag?.(1)});
 function free(id){if(S.freed.has(id)||!world().cages?.some(c=>c.id===id))return;S.freed.add(id);S.quiet=0;optionals();ctx.world.openCage?.(id);const c=civ.free(id),n=world().cages.length;ctx.stats.captives=S.freed.size;
  bus.emit('captive:freed',{id});count('captives','Free the captives',S.freed.size,n);cue((c?.who||'otar')+'Free',{channel:'talk'});if(S.freed.size>=n){mark('captives','done');cue('captivesAll')}cp.request('captive')}
 function paper(id){const i=world().intel?.findIndex(m=>m.id===id)??-1;if(i<0||S.papers.has(id))return;const note=noteAt(i);S.papers.add(id);S.quiet=0;optionals();o.collected.push(note);ctx.stats.intel=S.papers.size;
  bus.emit('intel:found',{id,note});if(ctx.ui.note)ctx.ui.note(note);else ctx.ui.toast?.(note.title,'intel');const n=world().intel.length;count('intel','Collect the garrison\'s papers',S.papers.size,n);
  dlg.add({id:'remark',p:3,ttl:15,channel:'self',lines:[['Tako',note.remark]]});if(S.papers.size>=n){mark('intel','done');cue('intelAll')}}

 // ---- overheard talk: two soldiers standing together (or one muttering) near a hidden player
 const calm=e=>e.alive&&(e.awareness||0)<.35&&!/combat|search|investig|suspic|alert|chase|flee/i.test(e.state||'');
 function endTalk(){dlg.drop('talk')}
 function overhear(){if(S.time<S.talkAt||dlg.busy||S.level!=='calm'||S.phase==='flag')return;const p=ctx.player.pos,near=alive().filter(e=>e.type!=='officer'&&calm(e)&&e.pos.distanceTo(p)<20);if(!near.length)return;
  let who=null;for(const a of near){const b=near.find(b=>b!==a&&b.pos.distanceTo(a.pos)<6.5);if(b){who=[a,b];break}}
  if(!who){if(S.nearSolo===near[0].id)S.soloT+=.5;else{S.nearSolo=near[0].id;S.soloT=0}if(S.soloT<4)return;who=[near[0]]}
  const t=TALK.filter(t=>t.n===who.length&&!S.heard.has(t.id));if(!t.length)return;const c=pick(t);S.heard.add(c.id);const ids=who.map(e=>e.id);
  dlg.add({id:'talk',p:2,ttl:2,channel:'overheard',lines:c.l.map(([i,text])=>[who.length>1?(i?'Second soldier':'First soldier'):'Soldier',text,{enemy:who[i],pos:who[i].pos}]),
   valid:()=>S.level==='calm'&&who.every(calm)&&who[0].pos.distanceTo(ctx.player.pos)<27,end:()=>{S.talkAt=S.time+35;bus.emit('conversation',{enemies:who,ids,on:false})}});
  bus.emit('conversation',{enemies:who,ids,on:true})}

 function refresh(n=alive().length){const x=obj('clear');if(x?.state==='active')x.text=clearText(n)}
 const nearest=(list,skip)=>{let b=null,d=1e9;for(const m of list||[])if(!skip(m)){const l=flat(m.pos,ctx.player.pos);if(l<d){d=l;b=m.pos}}return b};
 const place=(id,p)=>{const x=obj(id);if(x?.state==='active')x.pos=p?(x.pos?x.pos.copy(p):p.clone()):null};
 // Twice a second: positions, phases, places, nudges, loudspeaker.
 function slow(){const p=ctx.player.pos,m=world(),A=alive();refresh(A.length);
  if(S.phase==='scout'&&flat(p,S.spawn)>38)descend();
  const goal=m.flag?.pos;if((S.phase==='scout'||S.phase==='descend')&&(p.y<S.spawn.y-20&&goal&&flat(p,goal)<95||nearest(m.enemySpawns,()=>false)&&flat(p,nearest(m.enemySpawns,()=>false))<24&&p.y<S.spawn.y-12))arrive();
  place('clear',A.length&&A.length<=2?nearest(A,()=>false):goal);place('alarms',nearest(m.alarms,a=>S.cut.has(a.id)));place('captives',nearest(m.cages,c=>S.freed.has(c.id)));place('intel',S.phase==='flag'?nearest(m.intel,i=>S.papers.has(i.id)):null);
  if(S.level!=='combat'&&!dlg.busy)for(const q of PLACES)if(!S.places.has(q.id)&&Math.hypot(p.x-q.x,p.z-q.z)<q.r){S.places.add(q.id);dlg.add({id:'place',p:2,ttl:6,lines:q.v});break}
  overhear();
  if(S.level==='calm'){S.quiet+=.5;if(S.quiet>(S.phase==='flag'?35:80)&&!dlg.busy){S.quiet=0;cue({scout:'nagScout',descend:'nagDescend',clear:'nagClear',flag:'nagFlag'}[S.phase])}
   if(S.phase==='clear'&&!S.officerDown&&(S.paT-=.5)<=0&&!dlg.busy){S.paT=60+Math.random()*30;const i=S.pa++;if(i<PA.length)dlg.add({id:'pa',p:1,ttl:4,channel:'pa',lines:[['Major Belsky',PA[S.paOrder[i]]]]})}}}

 const noteAt=i=>data.notes[i%data.notes.length];
 const o={data,results:null,checkpoint:null,objectives:[],collected:[],deathLine:'',failReason:null,canRaiseFlag:false,
  get phase(){return S.phase},get civilians(){return civ.list},raycastCivilian:(a,d,max)=>civ.raycast(a,d,max),
  hurtCivilian:()=>fail('civilian'),
  say:(speaker,text,{priority=2,ttl=8,channel='radio'}={})=>dlg.add({id:'say',p:priority,ttl,channel,lines:[[speaker,text]]}),
  // ---- checkpoints: everything the director knows, as plain data; restoring says and counts nothing
  snapshot(){const s={spawn:S.spawn.toArray(),objectives:o.objectives.map(x=>({...x,pos:x.pos?.toArray()||null})),said:[...dlg.done],last:[...dlg.last],now:dlg.now};for(const k of KEPT)s[k]=S[k];for(const k of SETS)s[k]=[...S[k]];return s},
  valid:s=>['descend','clear','flag'].includes(s?.phase)&&['time','tags','total','kills','detected','alarms','now'].every(k=>Number.isFinite(s[k]))&&[...SETS,'objectives','said','last','paOrder','spawn'].every(k=>Array.isArray(s[k]))&&s.objectives.every(x=>x.id&&typeof x.text==='string'),
  restore(s){for(const k of KEPT)S[k]=s[k];for(const k of SETS)S[k]=new Set(s[k]);S.spawn=new ctx.THREE.Vector3(...s.spawn);S.started=true;resetting=false;runs++;
   o.objectives=s.objectives.map(x=>({...x,pos:x.pos&&new ctx.THREE.Vector3(...x.pos)}));o.collected=s.papers.map(id=>noteAt(Math.max(0,world().intel.findIndex(m=>m.id===id))));o.canRaiseFlag=S.phase==='flag';
   dlg.done=new Set(s.said);dlg.last=new Map(s.last);dlg.now=s.now;S.talkAt=S.barkAt=S.time+12;S.idleAt=S.time+15;
   for(const id of S.freed)ctx.world.openCage?.(id);civ.restore(S.freed)},
  reset(){resetting=true;cp.reset();dlg.clear();dlg.forget();const order=PA.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
   S={started:false,over:false,phase:'scout',level:'calm',time:0,acc:0,tags:0,tagged:new Set(),tagGoal:3,total:0,kills:0,stealth:0,shots:0,recent:[],detected:0,alarms:0,combatAt:0,cut:new Set(),freed:new Set(),papers:new Set(),places:new Set(),heard:new Set(),
    optional:false,officerDown:false,half:false,byHand:0,quiet:0,talkAt:12,soloT:0,barkAt:0,idleAt:8,paT:40,pa:0,paOrder:order,raise:null};
   o.objectives=[];o.collected=[];o.failReason=null;o.canRaiseFlag=false;o.deathLine=pick(data.deathLines);civ.reset()},
  update(dt,rawDt=dt){const st=ctx.state;
   if(st==='outro'&&S.raise!=null&&S.raise<1){S.raise=Math.min(1,S.raise+rawDt/7);ctx.world.raiseFlag?.(S.raise)}
   if(dt>0&&(st==='playing'||st==='outro'))civ.update(dt);
   if(st!=='playing'||dt<=0)return;
   if(resetting){resetting=false;begin()}
   if(S.over)return;S.time+=dt;ctx.stats.time=S.time;dlg.update(rawDt);if((S.acc+=dt)>=.5){S.acc-=.5;slow()}cp.update(dt)}};
 const cp=o.checkpoint=createCheckpoints(ctx,o),results=o.results=createResults();
 return o}
