// Mission director: objectives, radio, overheard talk, win/fail and rank. What happens in which order, and every word, comes from ctx.mission (src/missions).
// The main objectives are stages, one active at a time. Types: tag (mark `count` soldiers; also ends when one is killed, a fight starts or the player goes `leave` m away),
// reach (come within r m of `at`; rise, drop: at least that high above sea level zero, that far below the start), clear (nobody left), alarms | captives | intel | radios (all of them; the id is the type), power (cut the generator), flag (hoist it), job (whatever calls story.job(id): the mission's own `script`; a later job also ends the ones before it). The last one done wins the mission.
import {textOf} from '../missions/index.js';import {timely} from './lines.js';import {Dialogue,lineSeconds} from './dialogue.js';import {Civilians} from './civilians.js';import {createCheckpoints} from './checkpoint.js';import {createResults} from './results.js';
// Plain values and sets of S that a checkpoint keeps; the rest are timers.
const KEPT=['phase','time','tags','tagGoal','total','kills','stealth','byHand','shots','detected','alarms','optional','officerDown','half','pa','paOrder','wiped','dark','sealed'],SETS=['tagged','cut','freed','papers','places','heard','radios','jobs'],LATER=['radios','jobs']; // LATER: not in older saves
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pick=a=>a[Math.floor(Math.random()*a.length)],arr=x=>x==null?[]:[].concat(x);
const HAS={alarms:['alarms','cut'],captives:['cages','freed'],intel:['intel','papers'],radios:['radios','radios']}; // countable objective -> markers, set in S
export function create(ctx){
 const{bus}=ctx,world=()=>ctx.world.markers;let S={},runs=0,ran=null,resetting=true,made=null;
 // a mission may bring its own play: script(ctx,story) -> {reset,update(dt),roam(dt,cue): instead of update once he roams free,snapshot,restore}
 const script=()=>{const f=ctx.mission.script;if(!f)return null;if(made?.f!==f)made={f,o:f(ctx,o)};return made.o};
 const T=()=>ctx.mission,text=()=>textOf(T()),stages=()=>T().objectives,at=()=>stages().findIndex(x=>x.id===S.phase),stage=()=>stages()[at()],clearing=()=>stages().find(x=>x.type==='clear');
 let saying=null; // info.voice: a line of story/voices with its own way of sounding (info.sound: phone, muffled); without it the player finds the recording by its text
 const dlg=new Dialogue((speaker,text,seconds,info)=>{const l=info?.voice;ctx.ui.subtitle?.(speaker,text,seconds,info);bus.emit('dialogue',{speaker,text,seconds,...info,voiced:!!l});if(l){const side=/bark|overheard/.test(info.channel);if(!side)saying?.stop();const h=ctx.voice?.play(l,{...info.sound,...info.enemy&&{follow:info.enemy,pos:info.enemy.pos}});if(!side)saying=h}},Math.random,(t,who,v)=>{const l=v||ctx.voice?.find(who,t);return l&&ctx.voice.has(l)?ctx.voice.seconds(l):lineSeconds(t)});
 const civ=new Civilians(ctx,c=>fail('civilian',c));
 const playing=()=>!resetting&&S.started&&!S.over&&ctx.state==='playing',live=()=>playing()&&!S.roaming;
 const cue=(id,o)=>dlg.cue(id,T().radio?.[id],o);
 const on=(t,f,active=live)=>bus.on(t,p=>{if(active())f(p||{})});
 // a loudspeaker line: a string, or {text,by,voice}
 const loud=(pa,l)=>l.voice?[l.by||pa.speaker,l.text,{voice:l.voice,sound:{pa:true}}]:[pa.speaker,l];
 const drops=(...ids)=>ids.forEach(i=>dlg.drop(i));
 const alive=()=>ctx.ai?.enemies?.filter(e=>e.alive&&!e.streetPost)||[];

 // ---- objectives
 const obj=id=>o.objectives.find(x=>x.id===id);
 function add(id,text,optional=false,pos=null){let x=obj(id);if(!x){x={id,text,state:'active',optional,pos:pos?.clone?.()||null};o.objectives.push(x);bus.emit('objective',{id,state:'active',text,optional})}return x}
 function mark(id,state){const x=obj(id);if(!x||x.state===state)return;x.state=state;if(state!=='active')x.pos=null;bus.emit('objective',{id,state,text:x.text,optional:x.optional})}
 const count=(id,label,n,total)=>{const x=obj(id);if(x)x.text=total>1?`${label} (${n}/${total})`:label};
 function optionals(){if(S.optional)return;S.optional=true;const m=world(),n=k=>m[k]?.length||0;
  for(const id in HAS){const[k,set]=HAS[id];if(!n(k)||!T().side?.[id]||id==='alarms'&&S.alarms)continue;add(id,'',true);tally(id);if(S[set].size>=n(k))mark(id,'done')}}
 // the running count of a countable objective, optional or not
 const main=id=>stages().some(x=>x.id===id),total=id=>world()[HAS[id][0]]?.length||0,all=id=>S[HAS[id][1]].size>=total(id);
 const tally=id=>{
  if(id==='intel'&&text().intelTargets&&focusIntel())return;
  count(id,(main(id)?stages().find(x=>x.id===id).text:T().side?.[id])||'',S[HAS[id][1]].size,total(id))
 };
 const complete=id=>{mark(id,'done');if(S.phase===id)next()};
 const clearText=n=>n>0?`${clearing().text} (${n} left)`:clearing().text;
 // ---- stages
 const spot=x=>world().goals?world().goals[x.id]:world().flag?.pos,isDone=x=>x.type==='clear'?S.wiped:x.type==='tag'?S.tags>=S.tagGoal:x.type==='power'?!!S.dark:x.type==='job'?S.jobs.has(x.id):!!HAS[x.type]&&all(x.id);
 const tagText=x=>count(x.id,x.text,Math.min(S.tags,S.tagGoal),S.tagGoal);
 function open(x){const p=spot(x);if(x.type==='tag'){add(x.id,'');tagText(x)}else if(x.type==='clear'){add(x.id,clearText(alive().length),false,p);S.paT=25}else{add(x.id,x.text,false,p);if(HAS[x.type])tally(x.id)}}
 // The current stage is done: on to the next one, or the end. quiet: something louder is going on, no radio.
 function next(quiet){const i=at(),a=stage(),b=stages()[i+1];if(i>0)drops(...arr(stages()[i-1].say));if(!b)return finish(a);
  // A downhill approach or an early fight can end scouting without all
  // marks. The completed timeline in Tab and Pause should say what happened.
  if(a.type==='tag'&&S.tags<S.tagGoal)obj(a.id).text=S.tags?'Scouting ended ('+S.tags+' of '+S.tagGoal+' tagged)':'Scouting skipped';
  S.phase=b.id;o.canRaiseFlag=b.type==='flag';if(a.type==='clear')obj(a.id).text=clearText(0);mark(a.id,'done');if(a.id===T().unseenUntil&&!S.sealed){S.sealed=true;mark('undetected',S.detected?'failed':'done')}open(b);if(i===0)optionals();
  const say=arr(a.say),well=a.type==='tag'?S.tags>=S.tagGoal:!(S.detected||S.alarms);if(!quiet&&say.length)cue(say[well?0:1]||say[0]);if(a.save)cp.request(a.save);
  if(isDone(b))next(quiet)}
 function job(id){if(!live()||S.jobs.has(id))return;const k=stages().findIndex(x=>x.id===id);S.jobs.add(id);S.quiet=0;while(at()<k&&/tag|reach|job/.test(stage().type))next(true);if(stage().id===id)next()}
 // Near enough, and far enough below the start where the mission asks for that; coming close to a post (foe) also counts.
 function reached(x){const p=ctx.player.pos,g=spot(x),below=d=>d==null||p.y<S.spawn.y-d;if(g&&flat(p,g)<x.r&&below(x.drop)&&(x.rise==null||p.y>=x.rise))return true;if(!x.foe)return false;const n=nearest(world().enemySpawns,()=>false);return!!n&&flat(p,n)<x.foe.r&&below(x.foe.drop)}

 // ---- start, win, fail
 function begin(){S.started=true;S.spawn=ctx.player.pos.clone();S.total=alive().length;S.tagGoal=Math.max(1,Math.min(stages().find(x=>x.type==='tag')?.count||3,S.total));
  open(stage());if(T().side?.undetected)add('undetected',T().side.undetected,true);if(stage().type!=='tag')optionals();cue(runs++?'restart':'start');
  const memory=runs===1&&T().remember?.(ctx.journal?.city||{});
  if(memory)dlg.add({id:'city',p:2,ttl:17,lines:[['Tako',memory]],valid:()=>S.level==='calm'})}
 function finish(last){if(S.over||S.roaming)return;if(last.type==='clear')obj(last.id).text=clearText(0);mark(last.id,'done');if(!S.sealed)mark('undetected',S.detected?'failed':'done');for(const x of o.objectives)if(x.state==='active')mark(x.id,x.optional?'failed':'done');
  score();ctx.stats.record=results.record(ctx.difficultyId||'rebel',ctx.stats);cp.clear();dlg.clear();ctx.ui.prompt?.(null);
  if(ctx.world.MAP?.city&&ctx.city&&!ctx.replayId){
   // Keep civilians, collectibles, combat and player control. The campaign owns the next destination.
   S.roaming=true;o.canRaiseFlag=false;saying?.stop();saying=null;
   if(last.type==='flag')ctx.world.raiseFlag?.(1);
   bus.emit('city:complete',{mission:T().id});ctx.city.complete();return
  }
  S.over=true;S.raise=last.type==='flag'?.35:null;ctx.setState(text().outro.length?'outro':'complete')}
 function fail(reason,line){if(!playing())return false;S.over=true;o.failReason=reason;o.deathLine=typeof line==='string'?line:pick(text()[reason+'Fail']||text().civilianFail);dlg.clear();ctx.stats.failReason=reason;bus.emit('mission:failed',{reason,text:o.deathLine});ctx.setState('dead')}
 function sync(){const m=world();Object.assign(ctx.stats,{detected:S.detected,alarms:S.alarms,captives:S.freed.size,captivesTotal:m.cages?.length||0,intel:S.papers.size,intelTotal:m.intel?.length||0,dark:!!S.dark,time:S.time,takedownsOnly:S.kills>0&&S.byHand===S.kills})}
 function score(){sync();const s=ctx.stats,part=(n,t)=>t?n/t:1;
  const v=Math.round(40+(S.detected===0?25:S.detected===1?10:0)+(S.alarms?0:15)+12*part(s.captives,s.captivesTotal)+8*part(s.intel,s.intelTotal)),r=v>=95?'S':v>=75?'A':v>=55?'B':'C';
  s.score=v;s.rank=r;[s.rankTitle,s.rankText]=T().ranks?.[r]||['','']}

 // ---- events
 on('enemy:tagged',({enemy})=>{if(enemy?.streetPost||S.tagged.has(enemy?.id))return;S.tagged.add(enemy?.id);S.tags++;
  if(stage().type==='tag'){tagText(stage());if(S.tags>=S.tagGoal)return next()}
  const k={sniper:'tagSniper',heavy:'tagHeavy',officer:'tagOfficer'}[enemy?.type];if(!(k&&cue(k))){if(S.tags===1)cue('firstTag');else if(enemy?.id===T().cage?.who&&cue(T().cage.seen));else if(S.tags>=S.total&&S.total>3)cue('allTagged')}});
 on('alert',({level})=>{const was=S.level;S.level=level;if(level===was)return;
  if(level!=='calm')endTalk();else drops('detected','suspicious');
  if(level==='combat'){if(!S.sealed){S.detected++;ctx.stats.detected=S.detected;mark('undetected','failed')}S.combatAt=S.time;drops(...arr(stages().find(x=>x.type==='tag')?.say).slice(0,1));cue('detected');if(stage().type==='tag')next(true)}
  else if(was==='combat'){if(alive().length&&S.time-S.combatAt>5)cue('lost')}
  else if(level==='suspicious')cue('suspicious');else if(was==='suspicious')cue('suspicionOver')});
 on('enemy:killed',({enemy,stealth,takedown})=>{if(enemy?.streetPost)return;S.kills++;if(takedown)S.byHand++;S.recent.push(S.time);while(S.time-S.recent[0]>12)S.recent.shift();S.quiet=0;
  const left=alive().filter(e=>e!==enemy).length;if(stealth)S.stealth++;if(stage().type==='tag')next(true);refresh(left);if(!S.half&&S.total>2&&left<=S.total/2){S.half=true;cp.request('half')}
  if(enemy?.type===(T().pa?.by||'officer')){S.officerDown=true;dlg.drop('pa');if(left)cue('officerDown')}
  else if(left===1&&S.total>2)cue('lastOne');else if(left===2&&S.total>5)cue('lastTwo');
  else if(stealth&&S.stealth===1)cue('stealthKill');else if(stealth&&S.stealth===5&&!S.detected)cue('stealthFive');
  else if(S.recent.length>=5)cue('manyKills');else if(S.total>5&&left<=S.total/2)cue('half')});
 on('enemy:surrender',({enemy})=>{if(enemy?.streetPost)return;S.quiet=0;if(stage().type==='tag')next(true);const n=alive().length;refresh(n);if(n===1&&S.total>2)cue('lastOne')});for(const t of['enemy:freed','enemy:slip'])on(t,()=>refresh());
 on('shot',({by,suppressed,pos})=>{if(by!=='player')return;if(!S.roaming){S.shots++;if(!suppressed)cue('loud')}
 },playing);
 on('stage:done',({id})=>{if(stage().id===id&&stage().type==='event')next()});
 on('explosion',({pos,radius=6,by})=>{if(pos&&by!=='enemy'){civ.blast(pos,radius);if(live()&&flat(pos,ctx.player.pos)<120)cue('grenade')}},playing);
 for(const t of['enemy:hit','civilian:hurt'])on(t,({enemy,by})=>{if(t==='civilian:hurt'?by!=='enemy':by==='player'&&/civilian|captive/.test(enemy?.type||''))fail('civilian')},playing);
 on('player:damaged',({health})=>{if(health>0&&health<(ctx.player.maxHealth||100)*.3)cue('lowHealth')});
 on('alarm:disabled',({id})=>{if(S.cut.has(id))return;S.cut.add(id);S.quiet=0;optionals();tally('alarms');
  if(all('alarms')){dlg.drop('alarmCutFirst');if(!S.alarms||main('alarms'))complete('alarms');if(!S.alarms)cue('alarmCutAll');else cue('alarmLate')}else if(!S.alarms)cue('alarmCutFirst');cp.request('alarm')});
 on('alarm:triggered',({id})=>{S.alarms++;ctx.stats.alarms=S.alarms;optionals();if(!all('alarms')&&!main('alarms'))mark('alarms','failed');
  drops('alarmCutFirst','arrive');
  cue((id==='alarmNorth'||id==='alarmSouth')&&T().radio?.[id]?id:'alarm');
  const pa=T().pa;if(pa?.alarm&&!S.officerDown&&!S.dark)dlg.add({id:'paAlarm',p:4,ttl:14,channel:'pa',lines:[loud(pa,pa.alarm)]})});
 on('reinforcements',()=>{cue('reinforcements');const c=clearing();if(S.wiped){S.wiped=false;if(c&&at()>stages().indexOf(c)){for(const x of stages().slice(stages().indexOf(c)+1)){const k=o.objectives.indexOf(obj(x.id));if(k>=0)o.objectives.splice(k,1)}S.phase=c.id;o.canRaiseFlag=false;mark(c.id,'active')}}S.total=Math.max(S.total,alive().length);refresh()});
 on('outpost:cleared',()=>{if(S.wiped)return;while(clearing()&&/tag|reach/.test(stage().type)&&at()<stages().indexOf(clearing()))next(true);S.wiped=true;S.quiet=0;endTalk();drops('lastOne','lastTwo','half','officerDown','alarm','reinforcements','detected','manyKills','paAlarm');if(stage().type==='clear')next()});
 on('flag:early',()=>{if(stage().type!=='flag')cue('flagEarly')});
 on('interact',({kind,id})=>{if(kind==='flag'){if(S.roaming)return;if(stage().type==='flag')next();else cue('flagEarly')}else if(kind==='cage')free(id);else if(kind==='intel')paper(id);else if(kind==='radio'&&!S.roaming)radio(id)},playing);
 on('power:cut',()=>{S.dark=true;S.quiet=0;cue(T().radio?.powerCutDay&&ctx.city?.weather?.daylight>.2?'powerCutDay':'powerCut');const k=stages().findIndex(x=>x.type==='power');while(at()<k&&/tag|reach/.test(stage().type))next(true);if(stage().type==='power')next(true);else cp.request('dark')});
 on('pickup',({kind,id})=>{if(kind==='intel')paper(id)},playing);
 bus.on('enemy:bark',({enemy,kind})=>{if(!live()||!enemy?.pos||dlg.busy||S.time<S.barkAt||kind==='idle'&&S.time<S.idleAt)return;const v=text().barks[kind];if(!v||flat(enemy.pos,ctx.player.pos)>34)return;
  let t=pick(v);if(t===S.lastBark)t=v[(v.indexOf(t)+1)%v.length];S.lastBark=t;S.barkAt=S.time+4.5;S.idleAt=S.time+25;dlg.add({id:'bark',p:0,ttl:.5,channel:'bark',lines:[['Soldier',t.text||t,{enemy,pos:enemy.pos,kind,...t.voice&&{voice:t.voice}}]]})});
 bus.on('state',({state,prev})=>{if(state==='dead'&&!S.over){S.over=true;o.deathLine=pick(text().deathLines);dlg.clear()}if(state==='menu'){dlg.clear();S.over=true;runs=0}if(state==='complete'&&prev==='outro'&&S.raise!=null)ctx.world.raiseFlag?.(1)});
 function free(id){if(S.freed.has(id)||!world().cages?.some(c=>c.id===id))return;S.freed.add(id);S.quiet=0;optionals();ctx.world.openCage?.(id);const c=civ.free(id),n=world().cages.length;ctx.stats.captives=S.freed.size;
  bus.emit('captive:freed',{id});
  // A neighbour can still answer after the flag. The score is already final.
  if(!S.roaming)tally('captives');
  if(c)cue(c.who+'Free',{channel:'talk'});
  if(S.roaming)return;
  if(S.freed.size>=n){complete('captives');cue('captivesAll')}cp.request('captive')}
 function paper(id){const i=world().intel?.findIndex(m=>m.id===id)??-1;if(i<0||S.papers.has(id))return;const note=noteAt(i);S.papers.add(id);S.quiet=0;optionals();o.collected.push(note);ctx.stats.intel=S.papers.size;
  bus.emit('intel:found',{id,note});if(ctx.ui.note)ctx.ui.note(note);else ctx.ui.toast?.(note.title,'intel');if(S.roaming)return;tally('intel');
  // Request once for either first list. The usual quiet window must
  // still pass, and the stage save supersedes this if both are taken.
  if(S.papers.size===1&&stage().type==='intel'&&stage().firstSave)cp.request(stage().firstSave);
  if(note.remark)dlg.add({id:'remark',p:3,ttl:15,channel:'self',lines:[['Tako',note.remark]]});if(all('intel')){complete('intel');cue('intelAll')}}

 function radio(id){if(S.radios.has(id)||!world().radios?.some(r=>r.id===id))return;S.radios.add(id);S.quiet=0;optionals();tally('radios');const n=total('radios')-S.radios.size;if(n){cue('radio'+S.radios.size);cp.request('radio')}else{complete('radios');cue('radiosAll')}}

 // ---- overheard talk: two soldiers standing together (or one muttering) near a hidden player
 const calm=e=>e.alive&&!e.script&&(e.awareness||0)<.35&&!/combat|search|investig|suspic|alert|chase|flee/i.test(e.state||'');
 function endTalk(){dlg.drop('talk')}
 function overhear(){if(S.time<S.talkAt||dlg.busy||S.level!=='calm'||S.wiped)return;const p=ctx.player.pos,near=alive().filter(e=>e.type!=='officer'&&calm(e)&&e.pos.distanceTo(p)<20);if(!near.length)return;
  let who=null;for(const a of near){const b=near.find(b=>b!==a&&b.pos.distanceTo(a.pos)<6.5);if(b){who=[a,b];break}}
  if(!who){if(S.nearSolo===near[0].id)S.soloT+=.5;else{S.nearSolo=near[0].id;S.soloT=0}if(S.soloT<4)return;who=[near[0]]}
  const boss=T().cage?.who;if(who[1]?.id===boss)who.reverse();const first=who[0].id===boss?boss:undefined;
  // Keep both greetings and the surrounding exchange together. A daytime
  // encounter must not spend this conversation before the evening patrol.
  const t=(T().talk||[]).filter(t=>t.n===who.length&&!S.heard.has(t.id)&&t.who===first&&
   (t.id!=='hush'||timely(t.l.map(([,line])=>line),ctx.city?.weather?.hour).length===t.l.length));
  if(!t.length)return;const c=pick(t);S.heard.add(c.id);const ids=who.map(e=>e.id);
  dlg.add({id:'talk',p:2,ttl:2,channel:'overheard',lines:c.l.map(([i,text,voice])=>[who[i].id===boss?'Sergeant Kruchin':who.length>1?(i?'Second soldier':'First soldier'):'Soldier',text,{enemy:who[i],pos:who[i].pos,...voice&&{voice}}]),
   valid:()=>S.level==='calm'&&who.every(calm)&&who[0].pos.distanceTo(ctx.player.pos)<27,end:()=>{S.talkAt=S.time+35;bus.emit('conversation',{enemies:who,ids,on:false})}});
  bus.emit('conversation',{enemies:who,ids,on:true})}

 // ---- the sergeant at the cage: he shouts, and everybody near him turns his back for a while
 function cage(){const g=T().cage;if(!g||S.level!=='calm'||(S.cageT-=.5)>0)return;const k=alive().find(e=>e.id===g.who),box=world().cages?.[0]?.pos;if(!k||!calm(k)||!box||S.freed.size>=total('captives')||flat(k.pos,box)>14)return;
  const near=flat(k.pos,ctx.player.pos)<38,talking=dlg.cur?.id==='talk';if(near&&dlg.busy&&!talking)return;S.cageT=22+Math.random()*16;endTalk();k.turnT=2.2;k.turnYaw=yaw(k.pos,box);k.actor?.play?.('point');if(near)shout(k,'cage');
  let w=null;for(const e of alive())if(e!==k&&calm(e)&&flat(e.pos,box)<17){e.turnT=4+Math.random();e.turnYaw=yaw(box,e.pos);if(!w||flat(e.pos,ctx.player.pos)<flat(w.pos,ctx.player.pos))w=e}if(w&&near&&Math.random()<.6)shout(w,'lookAway')}
 const yaw=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z),shout=(e,kind)=>dlg.add({id:kind,p:1,ttl:5,channel:'bark',lines:[[e.id===T().cage.who?'Sergeant Kruchin':'Soldier',pick(timely(text().barks[kind],ctx.city?.weather?.hour)),{enemy:e,pos:e.pos,kind}]],valid:()=>S.level==='calm'&&e.alive});

 function refresh(n=alive().length){const x=clearing()&&obj(clearing().id);if(x?.state==='active')x.text=clearText(n)}
 const nearest=(list,skip)=>{let b=null,d=1e9;for(const m of list||[])if(!skip(m)){const l=flat(m.pos,ctx.player.pos);if(l<d){d=l;b=m.pos}}return b};
 const place=(id,p)=>{const x=obj(id);if(x?.state==='active')x.pos=p?(x.pos?x.pos.copy(p):p.clone()):null};
 // Pick once so the words and the star always refer to the same paper.
 function focusIntel(){
  if(obj('intel')?.state!=='active')return false;
  const list=world().intel,point=S.wiped||main('intel')?nearest(list,i=>S.papers.has(i.id)):null;
  place('intel',point);
  const labels=text().intelTargets;
  if(!labels||!point)return false;
  const label=labels[list.find(m=>m.pos===point)?.id];
  if(label)count('intel',label,S.papers.size,total('intel'));
  return !!label
 }
 // Twice a second: positions, phases, places, nudges, loudspeaker.
 function slow(){const p=ctx.player.pos,m=world(),A=alive();refresh(A.length);
  if(stage().type==='tag'&&flat(p,at()&&spot(stages()[at()-1])||S.spawn)>stage().leave)next();
  const r=stage().type==='tag'?stages()[at()+1]:stage();if(r?.type==='reach'&&reached(r)){if(r!==stage())next(true);next();if(S.over||S.roaming)return}
  const c=clearing();if(c)place(c.id,A.length&&A.length<=2?nearest(A,()=>false):spot(c));place('alarms',nearest(m.alarms,a=>S.cut.has(a.id)));place('captives',nearest(m.cages,c=>S.freed.has(c.id)));place('radios',nearest(m.radios,r=>S.radios.has(r.id)));focusIntel();
  if(S.level!=='combat'&&!dlg.busy)for(const q of T().places||[])if(!S.places.has(q.id)&&Math.hypot(p.x-q.x,p.z-q.z)<q.r){S.places.add(q.id);dlg.add({id:'place',p:2,ttl:6,lines:q.v});break}
  overhear();cage();
  if(S.level==='calm'){S.quiet+=.5;// Leave room for a captive's first words. Freeing them resets quiet.
   if(S.quiet>(S.wiped?35:80)&&!dlg.busy&&!civ.list.some(c=>c.state==='held'&&c.near)){
    S.quiet=0;cue(stage().nag)
   }
   const pa=T().pa;if(pa&&(pa.during||['clear']).includes(stage().type)&&!S.officerDown&&!S.dark&&(S.paT-=.5)<=0&&!dlg.busy){S.paT=60+Math.random()*30;const i=S.pa++;if(i<pa.lines.length)dlg.add({id:'pa',p:1,ttl:4,channel:'pa',lines:[loud(pa,pa.lines[S.paOrder[i]])]})}}}

 const noteAt=i=>{const n=text().notes;return n[i%n.length]||{title:'Papers',body:''}};
 const o={get data(){return text()},results:null,checkpoint:null,objectives:[],collected:[],deathLine:'',failReason:null,canRaiseFlag:false,
  // Load a replay directly into the live post-Stairs streets, without
  // scoring a victory or writing any story progression along the way.
  enterRoaming(){
   if(!ctx.replayId||!ctx.city||T().id!=='stairs')throw Error('Invalid operation host');
   S.spawn=ctx.player.pos.clone();S.phase='out';S.started=true;
   S.roaming=true;resetting=false;S.wiped=true;o.canRaiseFlag=false;
   o.objectives=[];dlg.clear()
  },
  get roaming(){return !!S.roaming},get rescued(){return [...(S.freed||[])]},get phase(){return S.phase},get stage(){return stage()},get cleared(){return!!S.wiped},get civilians(){return civ.list},
  raycastCivilian(a,d,max){
   const h=civ.raycast(a,d,max);
   return ctx.city?.secondKey?.people?.civilianRay(a,d,h?.distance??max)??h
  },
  hurtCivilian:(c,source)=>c?.keyHurt?c.keyHurt(source):c?civ.hurt(c,source):fail('civilian'),job,get script(){return script()},
  // for missions with a script of their own (types use, ride, boss): this stage is done; it is lost, with the words <reason>Fail; play a radio entry, or drop it
  advance(id){if(!live()||S.phase!==id)return false;next();return true},lose:(reason,line)=>fail(reason,line),cue:(id,opts)=>live()&&cue(id,opts),hush:(...ids)=>ids.length?drops(...ids):dlg.clear(),get talking(){return dlg.busy},
  say:(speaker,text,{priority=2,ttl=8,channel='radio'}={})=>dlg.add({id:'say',p:priority,ttl,channel,lines:[[speaker,text]]}),
  // ---- checkpoints: everything the director knows, as plain data; restoring says and counts nothing
  snapshot(){const s={roaming:!!S.roaming,spawn:S.spawn.toArray(),objectives:o.objectives.map(x=>({...x,pos:x.pos?.toArray()||null})),said:[...dlg.done],last:[...dlg.last],now:dlg.now};for(const k of KEPT)s[k]=S[k];for(const k of SETS)s[k]=[...S[k]];const x=script()?.snapshot?.();if(x)s.script=x;const wounds=civ.wounds();if(wounds.length)s.wounds=wounds;return s},
  valid:(s,m=T(),travel=false)=>m.objectives.some(x=>x.id===s?.phase&&(travel||x.type!=='tag'))&&['time','tags','total','kills','detected','alarms','now'].every(k=>Number.isFinite(s[k]))&&[...SETS.filter(k=>!LATER.includes(k)||s[k]!==undefined),'objectives','said','last','paOrder','spawn'].every(k=>Array.isArray(s[k]))&&s.objectives.every(x=>x.id&&typeof x.text==='string'),
  restore(s){for(const k of KEPT)S[k]=s[k];for(const k of SETS)S[k]=new Set(s[k]||[]);S.spawn=new ctx.THREE.Vector3(...s.spawn);S.started=true;resetting=false;runs++;S.wiped=!!s.wiped||stages().slice(0,at()).some(x=>x.type==='clear'); // saves from before `wiped` existed
   o.objectives=s.objectives.map(x=>({...x,pos:x.pos&&new ctx.THREE.Vector3(...x.pos)}));o.collected=s.papers.map(id=>noteAt(Math.max(0,world().intel.findIndex(m=>m.id===id))));S.roaming=!!(ctx.world.MAP?.city&&s.roaming);o.canRaiseFlag=!S.roaming&&stage().type==='flag';
   if(S.roaming&&stage().type==='flag')ctx.world.raiseFlag?.(1);
   dlg.done=new Set(s.said);dlg.last=new Map(s.last);dlg.now=s.now;S.talkAt=S.barkAt=S.time+12;S.idleAt=S.time+15;
   for(const id of S.freed)ctx.world.openCage?.(id);civ.restore(S.freed);script()?.restore?.(s.script);civ.restoreWounds(s.wounds)},
  reset(){if(ran!==T()){ran=T();runs=0}resetting=true;cp.reset();dlg.clear();dlg.forget();const order=(T().pa?.lines||[]).map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
   S={started:false,over:false,phase:stages()[0].id,wiped:false,level:'calm',time:0,acc:0,tags:0,tagged:new Set(),tagGoal:3,total:0,kills:0,stealth:0,shots:0,recent:[],detected:0,alarms:0,combatAt:0,cut:new Set(),freed:new Set(),papers:new Set(),radios:new Set(),jobs:new Set(),dark:false,places:new Set(),heard:new Set(),
    optional:false,officerDown:false,half:false,byHand:0,quiet:0,talkAt:12,cageT:14,soloT:0,barkAt:0,idleAt:8,paT:40,pa:0,paOrder:order,raise:null,sealed:false};
   o.objectives=[];o.collected=[];o.failReason=null;o.canRaiseFlag=false;o.deathLine=pick(text().deathLines);civ.reset();script()?.reset?.()},
  update(dt,rawDt=dt){const st=ctx.state;
   if(st==='outro'&&S.raise!=null&&S.raise<1){S.raise=Math.min(1,S.raise+rawDt/7);ctx.world.raiseFlag?.(S.raise)}
   if(dt>0&&(st==='playing'||st==='outro'))civ.update(dt);
   if(st!=='playing'||dt<=0)return;
   if(resetting){resetting=false;begin()}
   if(S.over)return;if(S.roaming){dlg.update(rawDt);script()?.roam?.(dt,cue);return}S.time+=dt;ctx.stats.time=S.time;dlg.update(rawDt);if((S.acc+=dt)>=.5){S.acc-=.5;slow()}if(S.roaming)return;cp.update(dt);script()?.update?.(dt)}};
 const cp=o.checkpoint=createCheckpoints(ctx,o),results=o.results=createResults(ctx);
 return o}
