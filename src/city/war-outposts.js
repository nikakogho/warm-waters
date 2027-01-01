import {onLineFloor} from './war.js';
// The mini outposts (kind 'outpost' in war-plan.js): four layouts in fourteen lots, geometry at load, the men in the running game.
// Places and jobs are outpost-plan.js, what is built outpost-geometry.js. Whether one has fallen is known by war.js alone.
// The men are real: nobody comes back, whoever is fetched to the next post is missing in his own, and a wound stays a wound.
// They are ordinary street posts of ai/index.js; only the lot itself is theirs, and a rifle in the hand before it.
import * as T from 'three';
import {struck} from '../weapons/strike.js';
import {go,halt} from '../ai/move.js';
import {startSearch} from '../ai/calm.js';
import {d2} from '../ai/types.js';
import {CLIPS} from '../actors/poses.js';
import {outpostSites,POLE} from './outpost-geometry.js';
import {LAYOUT,crew} from './outpost-plan.js';
import {printPaint,sheet,wind} from './outpost-prints.js';
import './routine-kit.js';                   // its gestures: eating, smoking, sleeping

const PLACE=185,LEAVE=235,DRAW=420,FINE=70,CLOTH=280; // metres
const RING=5,REACH=25,REFILL=240;           // s until a call is through, m between a caller and his telephone, s until the chest is full again
const ARMED=22;                              // m round the middle of the lot where a rifle in the hand is an attack
const calm=e=>e.alive&&e.state==='post'&&!e.held&&!e.yielded&&!e.tied&&!e.disarmed&&!(e.turnT>0);
const living=m=>m.hp!==0&&m.hp!==-1;

export function buildOutposts(G,B,C,u){u.outposts=outpostSites(G,C,u)}

export function installOutposts(g){
 const {player:p,ai,bus,physics}=g,sites=g.world?.uptown?.outposts;
 // a compact visit carries the ledger back unchanged
 if(!sites?.length||!g.city.war?.active){let archive;return {posts:[],restricted:()=>false,state:()=>null,donor:()=>null,snapshot:()=>archive,restore(s){archive=s}}}
 const war=g.city.war,day=g.city.armyDay,data=new Map(),men=new Map(),v=new T.Vector3(),from=new T.Vector3();
 for(const site of sites){
  const f={site,id:site.id,district:site.district,label:site.label,men:[],muted:false,broken:false,loot:false,ready:0,report:null,called:0,taken:undefined,raised:1,near:false,scene:null};
  data.set(f.id,f);
  site.men.forEach((a,i)=>{const m={id:'fort-out-'+f.id+'-'+i,i,a,type:a.type,own:f.id,now:f.id,slot:0,hp:undefined,armor:undefined,due:0,e:null};f.men.push(m);men.set(m.id,m)})
 }
 const posts=[...data.values()],all=[...men.values()];
 const S=id=>data.get(id),size=()=>crew(g.difficulty?.presence??1),fallen=f=>war.done(f.id)||war.free(f.district);
 const active=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!g.metro?.active;
 const night=()=>{const h=g.city.weather?.hour??12;return h>=22||h<6};
 const away=f=>Math.hypot(f.site.x-p.pos.x,f.site.z-p.pos.z),save=()=>g.city.requestSave?.();
 const garrison=f=>all.filter(m=>m.now===f.id&&m.i<size()),here=f=>garrison(f).filter(m=>living(m)&&!m.due);
 const stocked=f=>f.taken?clock>=f.ready:!f.loot;
 const art=typeof document==='undefined'||!g.world.materials||!g.scene?null:draw(g,posts);
 let clock=0,tick=0,fresh=true,dirty=true,lx=1e9,lz=1e9;

 // ---- the men
 const floor=q=>{const h=physics.raycast(from.set(q.x,q.y+1.5,q.z),v.set(0,-1,0),2.6);return h?h.point.y:q.y};
 // where he belongs at this hour
 function spot(m){
  const s=S(m.now).site;
  if(m.now!==m.own){const h=s.help[m.slot%s.help.length];return {pos:h.pos,yaw:h.yaw}}
  const {a}=m,z=night()||m.nap;                  // nap: he believes his watch is over (city/post-features.js)
  if(a.seat&&z&&a.bunk)return {pos:a.bunk,yaw:a.bed,sit:.45,clip:'rtSleep',asleep:true};
  if(a.seat)return z&&(m.i===2||m.nap)?{pos:a.pos,yaw:a.yaw,sit:.44,clip:'rtSleep',asleep:true}:{pos:a.pos,yaw:a.yaw,sit:.44,clip:a.clip};
  return {pos:a.pos,yaw:a.yaw}
 }
 const at=(m,q=spot(m))=>new T.Vector3(q.pos.x,m.a.up&&m.now===m.own?q.pos.y:floor(q.pos),q.pos.z);
 function mark(m){
  const e=m.e;if(!e)return;
  m.hp=e.yielded||e.tied?-1:e.alive?Math.max(1,Math.round(e.health)):0;m.armor=e.alive&&Number.isFinite(e.armor)?Math.round(e.armor):undefined
 }
 // off his seat, with his hands free for the rifle
 function strip(e){
  if(!e.dressed)return;e.dressed=false;const r=e.actor.rig;if(!r||!e.alive)return;
  if(r.clip?.loop)r.clipOut();if(r.mode==='sit'&&!e.yielded&&!e.tied)r.setMode('normal')
 }
 function rest(m){
  return (A,e,dt)=>{
   const q=spot(m);if(!q.sit)return false;
   if(e.path||e.waiting){e.faceYaw=null;strip(e);return}
   const d=Math.hypot(e.pos.x-q.pos.x,e.pos.z-q.pos.z);
   if(d>.3){
    if(e.asleep)e.asleep=false;strip(e);
    if((e.lost=(e.lost||0)+1)>9)return false;
    const to=at(m,q);e.home.copy(to);go(A,e,to,1.2,{direct:d<2||e.noPath});return
   }
   e.lost=0;e.faceYaw=q.yaw;const r=e.actor.rig;e.dressed=true;
   if(r){r.seat=q.sit;if(r.mode!=='sit')e.actor.play('sit');if(r.clip!==CLIPS[q.clip]&&!(r.clip&&!r.clip.loop))e.actor.play(q.clip)}
   e.asleep=!!q.asleep
  }
 }
 // In a fight he covers the quiet way from his own station (ai/combat.js), as long as two others are left to do the rest
 function rear(m){
  const f=S(m.own),s=f.site;if(m.now!==m.own||LAYOUT[s.layout].rear!==m.i)return null;
  const at=m.a.pos.clone(),look=s.quiet.at(-1).clone();at.y=floor(at);look.y=floor(look)+1.2;
  return {at,look,ok:()=>m.now===m.own&&!f.taken&&here(f).length>2}
 }
 function place(m,arrival){
  const q=spot(m),pos=at(m,q),e=ai.placePost({id:m.id,type:m.type,pos,yaw:q.yaw,patrol:m.now===m.own?m.a.walk:[]},arrival);if(!e)return null;
  if(!arrival&&!m.a.walk.length||q.sit&&!arrival){e.pos.copy(pos);e.gy=pos.y;e.eye?.set(pos.x,pos.y+1.64,pos.z)}
  if(!m.a.walk.length||m.now!==m.own)e.home.copy(pos);
  // The fort mark keeps the street's own reports away from him (occupation.js): he has a telephone, and it can be cut
  e.outpostGuard=m.now;e.fortGuard='outpost';e.radioed=true;m.e=e;
  if(q.sit)e.duty=rest(m);
  e.rear=rear(m);
  if(m.hp>0)e.health=Math.min(e.maxHealth,m.hp);if(Number.isFinite(m.armor))e.armor=Math.min(e.armor??0,m.armor);
  return e
 }
 // A close checkpoint can cover every post in a small yard. During
 // initial placement use a free patrol or relief point if the player
 // occupies this guard's station. Keep his original duty and home so he
 // can walk back to it. Once playing, the normal unseen rule still holds.
 function onLoad(f,m,roster,q){
  const crowded=point=>roster.some(o=>o!==m&&o.e?.alive&&o.e.pos.distanceToSquared(point)<.75**2);
  // Patrol spawns use their nearest navigation node, other guards
  // stand exactly on the authored point.
  const snap=q=>ai.debug?.paths?.snap?.(q,new T.Vector3(),2)??q;
  const spawn=m.a.walk.length?snap(q):q;
  if(spawn.distanceToSquared(p.pos)>=2.5**2&&!crowded(spawn))return place(m);
  const s=f.site,slots=[...s.men.flatMap(a=>a.walk),...s.front,...s.help.map(a=>a.pos),...s.keep.map(a=>a.pos)];
  let best,score=-Infinity;
  for(const slot of slots){
   const pos=snap(slot);
   const distance=pos.distanceTo(p.pos);
   if(distance<2.5||crowded(pos))continue;
   // Keep a spot free for the sentry who normally stands there.
   const reserved=roster.some(o=>o!==m&&!o.e&&living(o)&&!o.due&&spot(o).pos.distanceToSquared(pos)<.75**2);
   const value=distance-(reserved?20:0);
   if(value>score){score=value;best=pos}
  }
  return place(m,best)
 }
 function stream(f){
  const d=away(f),roster=garrison(f);
  for(const m of roster){
   if(m.e&&!ai.enemies.includes(m.e)){m.e=null}
   const e=m.e;
   if(e){
    mark(m);if(!calm(e)||!e.duty)strip(e);
    if(!e.alive){if(d>LEAVE&&!e.yielded&&ai.retirePost(e))m.e=null;continue}
    if(d>LEAVE&&e.pos.distanceToSquared(p.pos)>200**2&&day.unseen(e.pos,3)&&ai.withdrawPost(e))m.e=null;
    continue
   }
   if(m.due){if(clock>=m.due)arrive(f,m);continue}
   if(!living(m)||f.taken||d>PLACE)continue;
   const q=spot(m).pos;
   if(fresh&&d<14)onLoad(f,m,roster,q);
   else if(fresh||day.unseen(q,3,165))place(m)
  }
 }
 // ---- the telephone. The caller has to live and stay near it for as long as it rings; then up to two men come from the nearest available post
 function mute(f){if(f.muted||f.taken)return;f.muted=true;f.report=null;dirty=true;p.makeNoise?.(5,'metal');g.ui?.toast?.(f.label+' · Telephone dead','good');save()}
 function smash(f){if(f.taken||f.broken)return;f.broken=true;dirty=true;if(!f.muted)mute(f);else save()}
 // Sight starts a report. Breaking sight alone cannot silence a witness.
 const able=e=>e?.alive&&!e.held&&!e.tied&&!e.yielded&&!e.disarmed&&!(e.turnT>0);
 const canCall=(f,e)=>able(e)&&!e.asleep&&d2(e.pos,f.site.phone)<REACH;
 const caller=f=>here(f).map(m=>m.e).find(e=>canCall(f,e)&&e.state==='combat'&&e.sees>0);
 function telephone(f,dt){
  if(f.taken||f.muted)return;
  if(f.report){
   const e=f.report.e;
   if(!canCall(f,e)||!ai.enemies.includes(e)){f.report=null;return}
   if((f.report.t-=dt)>0)return;
   f.report=null;f.called=clock||1e-3;help(f);return
  }
  if(f.called)return;
  const e=caller(f);if(!e)return;
  f.report={e,t:RING};e.actor.play?.('point');g.audio?.playAt?.('radio_on',f.site.box,{volume:.6});g.ui?.toast?.(f.label+' · They are calling for help','warn')
 }
 // Leave the lookout on his platform. A man who is already
 // fighting or in custody must not be reassigned by a neighbouring post.
 function available(m){
  if(m.a.up)return false;
  const e=m.e;
  return !e||able(e)&&
   (e.state==='post'||e.state==='patrol'||e.state==='return')
 }
 const connected=f=>war.works('tower',f.district)&&!g.city.resistance?.jammed?.(f.district);
 function findCrew(f){
  let next,candidates,far=Infinity;
  for(const o of posts){
   if(o===f||o.district!==f.district||o.taken||fallen(o))continue;
   const d=d2(o.site,f.site);if(d>=far)continue;
   const ready=here(o).filter(available);if(!ready.length)continue;
   next=o;candidates=ready;far=d
  }
  return {next,candidates,far}
 }
 function donor(id){
  const f=S(id);
  if(!f||f.taken||f.muted||f.called||fallen(f)||!connected(f))return null;
  return findCrew(f).next??null
 }
 function help(f){
  if(!connected(f)){g.ui?.toast?.('No reply on the line','good');return 0}
  const {next,candidates,far}=findCrew(f);
  if(!next){g.ui?.toast?.('Nobody left to answer the call','good');return 0}
  const sent=candidates.sort((a,b)=>(a.type!=='rifleman')-(b.type!=='rifleman')||b.i-a.i).slice(0,2);
  sent.forEach((m,k)=>{
   m.now=f.id;m.slot=k;
   // one who stands in the player's world already runs from where he is
   if(m.e?.alive){if(m.e.asleep)ai.debug.wake(m.e);strip(m.e);m.e.duty=m.e.rear=null;m.e.outpostGuard=f.id;m.e.home.copy(at(m));m.e.route.length=0;startSearch(ai.debug,f.site.pole,[m.e])}
   else m.due=clock+Math.max(12,Math.min(40,far/4.4))+k*1.5
  });
  g.ui?.toast?.((sent.length===1?'One man':'Two men')+' on the way · '+next.label,'warn');save();return sent.length
 }
 function arrive(f,m){
  if(away(f)>PLACE||!ai.debug?.paths){m.due=0;return}
  const o=S(m.own).site,base=Math.atan2(o.z-f.site.z,o.x-f.site.x),late=clock-m.due>12,u=g.world.uptown;
  for(let k=0;k<14;k++){
   const r=62+((k*37)%60),a=base+((k%5)-2)*.34,x=f.site.x+Math.cos(a)*r,z=f.site.z+Math.sin(a)*r;
   if(!(u.distance(x,z)<11))continue;
   const q=ai.debug.paths.snap(v.set(x,g.world.groundAt(x,z),z),new T.Vector3(),3);
   if(!q||q.distanceTo(p.pos)<(late?70:38)||!late&&!day.unseen(q,3)||!g.nav?.path?.(q,f.site.front[0],{maxNodes:9000}))continue;
   m.due=0;const e=place(m,q);if(!e)return;
   e.pos.copy(q);startSearch(ai.debug,p.pos.distanceTo(f.site.pole)<45?p.pos:f.site.pole,[e]);return
  }
  if(clock-m.due>30)m.due=0        // nobody found a way in time: he slips in with the others, out of sight
 }

 // ---- the flag
 const fight=f=>ai.enemies.some(e=>e.alive&&!e.yielded&&/combat|alarm|search/.test(e.state)&&d2(e.pos,f.site.pole)<70);
 function flagHint(f){
  const blocked=fight(f);
  g.ui?.toast?.(f.label+(blocked?' · Break contact before changing the flag':' · Change the flag'),blocked?'warn':'good')
 }
 function capture(f){
  if(f.taken)return false;
  for(const m of garrison(f))mark(m);
  if(here(f).length)return false;
  if(fight(f)){g.ui?.toast?.('Break contact before you change the flag','warn');return false}
  for(const m of garrison(f))if(m.due){m.due=0;m.now=m.own}      // too late: they turn back
  f.report=null;f.taken=true;f.raised=0;f.ready=0;dirty=true;
  art?.set(f,away(f),stocked(f));
  g.audio?.playAt?.('ui_confirm',f.site.pole,{volume:.6});war.take(f.id);save();return true
 }
 function chest(f){
  if(f.taken)f.ready=clock+REFILL;else{f.loot=true;f.ready=clock+REFILL}
  art?.set(f,away(f),stocked(f));
  g.weapons.addAmmo();p.medkits=Math.min(p.maxMedkits,p.medkits+1);g.audio?.play?.('pickup');g.ui?.toast?.('Ammunition and a dressing','good');save()
 }
 // ---- afterwards two people of the street look after the place
 const drop=f=>{for(const a of f.scene||[])a.dispose();f.scene=null};
 function people(f){
  const d=away(f);
  if(f.scene&&(!f.taken||d>165))drop(f);
  if(!f.taken||f.scene||d>150||!g.actors?.spawn||fight(f)||!fresh&&d<120&&!f.site.keep.every(q=>day.unseen(q.pos,3)))return;
  f.scene=f.site.keep.map((q,i)=>{
   const variant=(f.site.men.length+posts.indexOf(f)+i)%6,a=g.actors.spawn(i?'civilian':'rebel',{variant,id:'keep-'+f.id+i});
   a.root.position.set(q.pos.x,floor(q.pos),q.pos.z);a.root.rotation.y=q.yaw;if(i)a.setWeaponVisible?.(false);a.play?.(i?'talk':'idle');return a
  })
 }

 bus.on('reset',()=>{
  start();
  for(const f of posts){
   const {site}=f,free=()=>active()&&p.mode==='walk'&&p.grounded&&!p.handsBusy;
   const add=(key,q,o)=>{const pos=q.clone();p.addInteractable({id:'outpost-'+f.id+'-'+key,kind:'outpost',once:false,pos,...o,enabled:()=>free()&&o.enabled()})};
   add('phone',site.phone,{radius:1.9,hold:1.25,text:'Cut the telephone wire',enabled:()=>!f.taken&&!f.muted,onUse:()=>mute(f)});
   add('flag',site.pole,{radius:2.1,girth:.3,hold:2.5,text:'Change the flag',enabled:()=>!f.taken&&!here(f).length,onUse:()=>capture(f)});
   add('chest',v.copy(site.crate).setY(site.crate.y-.5),{radius:1.9,text:'Take ammunition and a dressing',enabled:()=>stocked(f),onUse:()=>chest(f)})
  }
 });
 for(const key of ['enemy:killed','enemy:surrender','enemy:tied'])bus.on(key,({enemy:e})=>{
  const m=men.get(e?.id);if(!m)return;m.e=e;mark(m);if(key==='enemy:killed')m.hp=0;
  const f=S(m.now);if(!f.taken&&!here(f).length&&!f.told&&away(f)<60&&!onLineFloor(g.world.uptown,p.pos)){f.told=true;flagHint(f)}
  save()
 });
 // his shout wakes the others
 bus.on('ai:sighting',({enemyId,id})=>{const m=men.get(enemyId||id);if(m)for(const k of here(S(m.now)))if(k.e?.asleep)ai.debug.wake(k.e)});
 bus.on('player:strike',s=>{
  if(!active())return;
  for(const f of posts){const a=f.site.box;if(f.taken||f.broken||!struck(s,a)||!physics.lineOfSight(s.from,a.clone().lerp(s.from,.25)))continue;s.hit=true;g.weapons.ball?.slashed?.(a.clone(),s.dir);smash(f)}
 });
 bus.on('impact',({point,surface,by})=>{if(point&&active()&&by!=='rock'&&surface==='metal')for(const f of posts)if(point.distanceToSquared(f.site.box)<.42**2)smash(f)});
 bus.on('explosion',({pos,radius})=>{if(!pos||!active())return;for(const f of posts){const a=f.site.box,d=pos.distanceTo(a);if(d<Math.min(4,radius)&&(d<.7||physics.lineOfSight(pos,a.clone().lerp(pos,.65/d))))smash(f)}});
 const panic=({pos,suppressed})=>{if(pos&&!suppressed)for(const f of posts)if(f.scene&&f.site.pole.distanceToSquared(pos)<50**2){f.quiet=9;f.scene.forEach((a,i)=>a.play?.(i?'panic':'aim'))}};
 bus.on('shot',panic);bus.on('explosion',panic);

 // The campaign restores before the mission reset. Clear transient actors
 // and incomplete reports, without cancelling a transfer already dispatched.
 function start(){for(const m of all)m.e=null;for(const f of posts){f.report=null;f.near=f.told=false;f.raised=1;f.taken=fallen(f);drop(f)}fresh=dirty=true;tick=0}
 function show(){
  if(!art||!dirty&&Math.hypot(p.pos.x-lx,p.pos.z-lz)<8)return;
  dirty=false;lx=p.pos.x;lz=p.pos.z;for(const f of posts)art.set(f,away(f),stocked(f))
 }
 start();show();
 return {
  posts,size,donor,garrison:id=>garrison(S(id)),
  // for the map and other helpers
  state(id){const f=S(id);return f?{taken:!!f.taken,remaining:f.taken?0:here(f).length,muted:f.muted,called:!!f.called}:null},
  restricted(id,q){
   const f=S(id);if(!f||f.taken||Math.abs(q.y-f.site.y)>6)return false;
   if(f.site.inside(q.x,q.z))return true;
   const dx=q.x-f.site.x,dz=q.z-f.site.z;
   return dx*dx+dz*dz<ARMED**2&&g.weapons?.holstered===false&&!g.weapons.hidden&&p.mode==='walk'&&!p.binoculars&&!p.handsBusy
  },
  // for the tests
  help:id=>help(S(id)),capture:id=>capture(S(id)),
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   const before=clock;clock+=dt;wind(dt);
   for(const f of posts){
    if(f.raised<1){f.raised=Math.min(1,f.raised+dt/2.6);art?.hoist(f)}
    if(f.taken&&before<f.ready&&clock>=f.ready)art?.set(f,away(f),stocked(f))
   }
   if((tick-=dt)>0)return;const step=.4-tick;tick=.4;
   if(active()){
    for(const f of posts){
     const d=away(f),t=fallen(f);
     if(t!==f.taken){f.taken=t;dirty=true}
     if(d>110&&ai.alert==='calm'){f.near=false;f.called=0}
     if(d>LEAVE+90&&!garrison(f).some(m=>m.e||m.due)&&!f.scene)continue;
     stream(f);people(f);if(d<120)telephone(f,Math.min(step,.8));
     if(f.quiet&&(f.quiet-=step)<=0){f.quiet=0;f.scene?.forEach((a,i)=>a.play?.(i?'talk':'idle'))}
     if(f.taken)continue;
     if(d<34&&!f.near&&!onLineFloor(g.world.uptown,p.pos)){f.near=true;const n=here(f).length;if(n)g.ui?.toast?.(f.label+' · Army post · '+n+(n===1?' man':' men'),'warn');else flagHint(f)}
    }
    fresh=false
   }
   show()
  },
  snapshot(){
   const out={};
   for(const f of posts){
    for(const m of f.men)mark(m);
    const o={},h=f.men.map(m=>m.hp??null),a=f.men.map(m=>m.armor??null),n=f.men.map(m=>m.now===m.own?null:m.now);
    if(h.some(x=>x!==null))o.h=h;if(a.some(x=>x!==null&&x>0))o.a=a;if(n.some(Boolean))o.n=n;
    // Store offsets, never the running clock. Prior saves without these
    // optional fields keep their existing posted defenders.
    if(f.called&&!f.taken)o.c=1;
    if(o.n)o.s=f.men.map(m=>m.now===m.own?null:m.slot);
    if(f.men.some(m=>m.due))o.d=f.men.map(m=>m.due?Math.max(.1,Math.ceil((m.due-clock)*10)/10):null);
    if(f.muted)o.m=1;if(f.broken)o.b=1;if(f.loot)o.l=1;if(f.ready>clock)o.r=Math.round(f.ready-clock);
    if(Object.keys(o).length)out[f.id]=o
   }
   return {v:1,posts:out}
  },
  restore(s){
   const ok=x=>Number.isFinite(x)&&x>=-1&&x<1000;
   for(const f of posts){
    const o=s?.posts?.[f.id]||{};
    f.muted=!!o.m||!!o.b;f.broken=!!o.b;f.loot=!!o.l;f.ready=clock+Math.max(0,Math.min(REFILL,Number(o.r)||0));
    f.called=o.c===1?1:0;
    f.men.forEach((m,i)=>{
     m.hp=ok(o.h?.[i])?o.h[i]:undefined;m.armor=ok(o.a?.[i])?o.a[i]:undefined;
     const n=S(o.n?.[i]),slot=o.s?.[i],delay=o.d?.[i];
     m.now=n&&n.district===f.district&&n!==f?n.id:f.id;
     m.slot=slot===0||slot===1?slot:i%2;
     m.due=living(m)&&Number.isFinite(delay)&&delay>0&&delay<=42&&(!o.n?.[i]||m.now!==m.own)?clock+delay:0
    })
   }
   start()
  }
 }
}

// One group a post: what stands for good, small things for near, the telephone in its three states, the board and the two flags.
function draw(g,posts){
 const {scene}=g,mats=g.world.materials,paint=printPaint(),ru=sheet('ru',2,1.3),ge=sheet('ge',2,1.3),V=new Map();let tris=0;
 for(const f of posts){
  const {site}=f,group=new T.Group();group.name='outpost '+f.id;group.matrixAutoUpdate=false;const m={group};
  for(const [key,b] of Object.entries(site.batches)){const n=b.tris(),k=m[key]=new T.Group();k.matrixAutoUpdate=false;tris+=n;for(const o of b.build(k,mats)){o.raycast=()=>{};if(key!=='base')o.castShadow=false}group.add(k)}
  const add=(geo,mat,x,y,z,ry)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;o.updateMatrix();o.matrixAutoUpdate=false;o.receiveShadow=true;o.raycast=()=>{};group.add(o);tris+=geo.index.count/3;return o};
  const b=site.board,q=site.flag;
  m.post=add(sheet('post',b.w,b.h),paint.board,b.x,b.y,b.z,b.yaw);m.home=add(sheet('home',b.w*1.03,b.h*1.03),paint.board,b.x+Math.sin(b.yaw)*.02,b.y-.01,b.z+Math.cos(b.yaw)*.02,b.yaw);
  const wind=site.yaw+(site.flip?Math.PI:0)+.35;m.ru=add(ru,paint.flag,q.x,q.y,q.z,wind);m.ge=add(ge,paint.flag,q.x,q.y,q.z,wind);
  site.batches=null;group.updateMatrixWorld(true);scene.add(group);V.set(f.id,m)
 }
 const api={
  tris,groups:V,
  set(f,d,stocked){
   const m=V.get(f.id);m.group.visible=d<DRAW;if(!m.group.visible)return;
   const state=f.broken?'wreck':f.muted?'cut':'phone';
   for(const k of ['phone','cut','wreck'])if(m[k])m[k].visible=k===state&&d<160;
   if(m.fine)m.fine.visible=d<FINE;
   m.stock.visible=stocked&&d<FINE;
   m.aid.visible=f.taken&&stocked&&d<100;
   m.post.visible=!f.taken;m.home.visible=f.taken;m.ru.visible=!f.taken&&d<CLOTH;m.ge.visible=f.taken&&d<CLOTH;api.hoist(f)
  },
  // the new flag goes up the pole
  hoist(f){const o=V.get(f.id).ge,y=f.site.flag.y-(1-f.raised)*(POLE-2.6);if(o.position.y!==y){o.position.y=y;o.updateMatrix();o.updateMatrixWorld(true)}}
 };
 g.outpostArt=api;return api
}
