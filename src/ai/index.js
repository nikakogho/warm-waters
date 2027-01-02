import {fieldAid} from './field-aid.js';
import {resistanceReply} from './resistance-reply.js';
import {queueBurst,reactToBurst} from './burst-pressure.js';
import {streetStep} from './street-step.js';
import {unload,dismount} from './transport-response.js';
import {Vector3} from 'three';
import {TYPES,clamp,yawTo,d2,d3,rnd} from './types.js';
import {Paths} from './paths.js';
import {move,halt,go} from './move.js';
import {look,hear,remember,concealed} from './perception.js';
import {fireControl} from './fire.js';
import {Grenades} from './grenades.js';
import {makeGlint} from './glint.js';
import {barker} from './barks.js';
import * as T from './targets.js';
import {home,thinkCalm,thinkSuspicious,thinkInvestigate,thinkSearch,thinkAlarm,startSearch,sendRunner,goHome} from './calm.js';
import {enterCombat,thinkCombat,assign,meleeTick} from './combat.js';
import {surrender} from './surrender.js';
// The garrison. A = shared blackboard for all modules; the returned object is the public ctx.ai interface.
// enemy.state: post patrol return | suspicious investigate search | combat alarm | dead | surrender tied (alive=false, yielded=true; surrender.js)
const RANK={post:0,patrol:0,return:0,suspicious:1,investigate:1,search:1,combat:2,alarm:2,dead:-1},LEVEL=['calm','suspicious','combat'];
const THINK={post:thinkCalm,patrol:thinkCalm,return:thinkCalm,suspicious:thinkSuspicious,investigate:thinkInvestigate,search:thinkSearch,alarm:thinkAlarm,combat:thinkCombat};
export function create(ctx){const{physics,bus}=ctx,v=new Vector3();let clearedSent=false,levelT=0,assignT=0,runnerCd=0,msSum=0,msN=0;
 const A={ctx,enemies:[],alive:0,t:0,frame:0,level:'calm',paths:null,bodies:[],boxes:[],hides:[],cover:[],off:new Set(),badAlarm:new Set(),raised:false,running:false,pending:[],joins:[],
  get D(){return ctx.difficulty},stats:{stuck:0,shots:0,hits:0,ms:0,worst:0},spotBudget:1,combatT:0,flankSign:1,pullT:9,lastFight:-99,ownBlast:false,
  P:{pos:new Vector3(),eye:new Vector3(),chest:new Vector3(),vel:new Vector3(),speed:0,vis:1,noise:0,hidden:false,crouched:false,carry:false,active:false},
  squad:{pos:new Vector3(),vel:new Vector3(),t:-99,known:false},search:{on:false,center:new Vector3(),t0:0,done:[]},
  los:(a,b)=>physics.lineOfSight(a,b),
  apart:(a,b)=>{const f=ctx.world.sector;return f?f(a)!==f(b):false}, // places that know nothing of each other (the park and the bunker below it)
  earth:(a,b)=>!!ctx.world.uptown?.subsurface?.earth?.(a,b), // neither shots nor shouts carry from the deep galleries to the street
  wake(e){if(!e.asleep)return;e.asleep=false;e.duty=null;e.actor.play?.('idle')}};
 const reply=resistanceReply(A),aid=fieldAid(A);
 const barks=barker(A);A.bark=barks.say;const yields=A.yields=surrender(A);let grenades=null;
 A.enter=(e,s)=>{if(e.state===s)return;const was=RANK[e.state]??0,now=RANK[s];if(e.state==='combat'){e.token=0;e.crouch=false;e.spot=null;e.charge=0;e.busyT=0}e.state=s;e.st=0;e.moving=false;if(now>was)bus.emit('enemy:alert',{enemy:e,level:LEVEL[now]})};
 // ---- squad knowledge
 A.report=(e,heard=false)=>{const S=A.squad;if(e.mem.t<=S.t&&heard)return;S.pos.copy(e.mem.pos);S.vel.copy(heard?S.vel.set(0,0,0):A.P.vel);S.t=A.t;S.known=true;if(e.state!=='combat'&&e.state!=='alarm'){A.engage(e)}};
 A.engage=(e,{quiet=false}={})=>{if(!e.alive||e.state==='combat')return;if(e.disarmed)return yields.yield(e);const first=A.level!=='combat';if(first&&!quiet){A.flankSign=Math.random()<.5?-1:1;A.combatT=0;runnerCd=A.D.runnerDelay}
  enterCombat(A,e);e.shoutT=quiet?-1:A.D.comms;if(!quiet)A.bark(e,e.sees>0?'spotted':'shot',true);A.search.on=false};
 // the shout reached the others: near ones at once, the rest only while an officer with a radio is alive
 const shout=e=>{const officer=A.enemies.some(q=>q.alive&&q.type==='officer');for(const q of A.enemies)if(q!==e&&q.alive&&RANK[q.state]<2&&!A.apart(q.pos,e.pos)&&!A.earth(q.pos,e.pos)){A.wake(q);const d=d3(q.pos,e.pos);if(d<42||(officer&&d<110))A.joins.push({e:q,t:A.t+rnd(.3,1)+d*.02})}};
 A.heardFight=(e,pos,d,kind)=>{if(e.state==='combat'||e.state==='alarm'){if(kind!=='allyshot'&&A.t-e.lastSeen>1){remember(A,e,pos,1+d*.1);A.report(e,true)}return}
  if(kind==='allyshot'){if(!A.joins.some(j=>j.e===e))A.joins.push({e,t:A.t+rnd(.6,1.8)});return}
  e.stim.copy(pos);remember(A,e,pos,1.5+d*.14);e.awareness=Math.max(e.awareness,.9);
  if(/explo|grenade/.test(kind)){if(e.state!=='search'&&!A.joins.some(j=>j.e===e))A.joins.push({e,t:A.t+rnd(.3,1),search:true})}else if(!A.joins.some(j=>j.e===e))A.joins.push({e,t:A.t+rnd(.25,.9),own:true})};
 A.bodyFound=(e,b)=>{if(b.enemy.yielded)return yields.found(e,b);A.bark(e,'body',true);const who=[e];for(const q of A.enemies)if(q!==e&&q.alive&&RANK[q.state]<2&&d3(q.pos,e.pos)<38&&!A.apart(q.pos,e.pos)&&!A.earth(q.pos,e.pos)&&!q.asleep)who.push(q);e.actor.play?.('point');bus.emit('enemy:body',{enemy:e,body:b.enemy,pos:b.pos});A.bodyAlarm=true;runnerCd=Math.max(runnerCd,A.D.runnerDelay);startSearch(A,b.pos,who)};
 // somebody reached the last known position and nobody is there
 A.lost=e=>{const who=A.enemies.filter(q=>q.alive&&q.state==='combat');startSearch(A,A.squad.known?A.squad.pos:e.pos,who,A.squad.vel);A.squad.known=false;A.squad.t=-99};
 // ---- alarm and reinforcements
 A.raise=(al,e)=>{if(A.raised||A.off.has(al.id))return;A.raised=true;A.rang=al.id;A.raisedAt=al.pos;A.bark(e,'reinf',true);bus.emit('alarm:triggered',{id:al.id,pos:al.pos.clone(),enemy:e});wave(A.D.reinforcements,A.D.reinforceDelay);A.pullT=0;for(const q of A.enemies)if(q.alive&&!q.streetPost&&RANK[q.state]<2&&!A.apart(q.pos,al.pos)){A.wake(q);A.joins.push({e:q,t:A.t+rnd(.5,2.5),search:!A.squad.known})}};
 const wave=(count,delay)=>{A.pending.push({t:A.t+delay,count})};
 const spawnWave=w=>{const S=(ctx.world.markers.reinforcementSpawns||[]).filter(s=>!A.raisedAt||!A.apart(s.pos,A.raisedAt)).map(s=>({s,p:A.paths.snap(s.pos,new Vector3(),12)})).filter(x=>x.p);if(!S.length){A.pending.splice(A.pending.indexOf(w),1);A.checkCleared();return}
  const hid=x=>{v.copy(x.p);v.y+=1.5;const d=d3(v,A.P.eye);return(d>60?2:d>30?1:-3)+(A.los(v,A.P.eye)?-2:1)};S.sort((a,b)=>hid(b)-hid(a));const use=S.slice(0,w.count>3?2:1);A.pending.splice(A.pending.indexOf(w),1);
  const M=ctx.world.markers,kinds=M.reinforcementKinds||['rifleman'],rally=M.rally||M.flag?.pos;for(let i=0;i<w.count;i++){const s=use[i%use.length],p=A.paths.near(s.p,3.5,new Vector3()),e=make({id:'r'+(A.enemies.length),type:kinds[i%kinds.length],yaw:s.s.yaw||0,patrol:[]},p,true);e.wary=true;if(rally)e.home=A.paths.near(rally,12,new Vector3());
   if(A.squad.known||A.level==='combat'){e.mem.pos.copy(A.squad.t>0?A.squad.pos:A.P.pos);e.mem.t=A.squad.t;A.engage(e,{quiet:true})}else startSearch(A,A.search.center.lengthSq()?A.search.center:e.home,[e])}
  bus.emit('reinforcements',{count:w.count,pos:use[0].p.clone()})};
 A.checkCleared=()=>{if(clearedSent||ctx.mission?.noClear||A.enemies.some(e=>e.alive&&!e.streetPost)||!A.running)return;if(A.pending.length){for(const w of A.pending)w.t=Math.min(w.t,A.t+4);return}clearedSent=true;bus.emit('outpost:cleared')};
 const liveAlarm=e=>{if(e.streetPost)return null;let b=null,bd=75;for(const al of ctx.world.markers.alarms||[]){if(A.off.has(al.id)||A.badAlarm.has(al.id)||A.apart(al.pos,e.pos))continue;const d=d2(al.pos,e.pos);if(d<bd){bd=d;b=al}}return b&&{al:b,d:bd}};A.liveAlarm=liveAlarm;
 const runner=()=>{if(A.raised||runnerCd>0||(A.level!=='combat'&&!A.bodyAlarm))return;let best=null,bs=1e9;for(const e of A.enemies){if(!e.alive)continue;if(e.state==='alarm')return;if(e.aid||e.shoutT>0||e.stagger>0||e.type==='heavy'||e.type==='sniper'||(e.state!=='combat'&&e.state!=='search'))continue;const n=liveAlarm(e);if(!n)continue;const s=n.d+(e.sees>0?14:0)+(d2(e.pos,A.squad.pos)<10?10:0);if(s<bs){bs=s;best={e,al:n.al}}}
  if(best){runnerCd=12;A.bodyAlarm=false;sendRunner(A,best.e,best.al)}else runnerCd=2};
 // officer with a radio: a smaller second wave. The radio relays through the alarm line, so cutting every alarm silences him too.
 const radio=(e,dt)=>{if(e.radioed||e.state!=='combat'||A.combatT<14||A.D.reinforcements<4)return;const al=ctx.world.markers.alarms||[];if(e.stagger>0){e.radioT=0;return}if(e.sees>0||A.pending.length)return;
  if(e.radioT===0){e.actor.play?.('talk');A.bark(e,'radio',true)}e.radioT+=dt;e.canShoot=false;if(e.radioT>5){e.radioed=true;if(al.length&&al.every(a=>A.off.has(a.id))){A.bark(e,'alarmDead',true);return}wave(Math.floor(A.D.reinforcements/2),A.D.reinforceDelay*.8);bus.emit('officer:radio',{enemy:e})}};
 // ---- spawning
 let serial=0;const make=(s,p,reinf=false)=>{const type=TYPES[s.type]?s.type:'rifleman',actor=ctx.actors.spawn(type,s);actor.root.position.copy(p);actor.root.rotation.y=s.yaw||0;const n=serial++,mh=TYPES[type].health*ctx.difficulty.enemyHealth;
  const route=(s.patrol||[]).map(q=>A.paths.snap(q)).filter(Boolean);
  const e={id:s.id,n,type,...s.loot&&{loot:s.loot},...s.surrender!==undefined&&{surrender:+s.surrender},actor,pos:actor.root.position,yaw:s.yaw||0,health:mh,maxHealth:mh,armor:type==='heavy'?T.PLATE:0,helmet:type==='heavy'?T.HELMET:0,sidearm:null,primaryLost:false,meleePhase:'',meleeT:0,meleeCd:0,meleeHit:false,alive:true,state:'',awareness:0,tagged:false,sees:0,rate:0,calmT:9,lastSeen:-99,lostT:-99,had:false,mem:{pos:new Vector3().copy(p),vel:new Vector3(),t:-99,known:false},
   stim:new Vector3().copy(p),heard:'',curious:false,wary:false,bodyT:0,home:p.clone(),postYaw:s.yaw||0,route,ri:0,gait:rnd(.92,1.1),eye:new Vector3(p.x,p.y+1.64,p.z),gy:p.y,speed:0,speedWant:0,path:null,pi:0,goal:p.clone(),arrived:true,waiting:false,noPath:false,avoid:null,stuck:0,stuckT:0,lastD:1e9,lastPath:null,segW:null,segY:p.y,segL:1,
   faceYaw:null,lookT:rnd(.5,3),baseYaw:s.yaw||0,wait:rnd(1,14),st:0,crouch:false,chat:null,chatCd:rnd(1,20),chatT:0,talkT:0,glanceT:0,speaks:false,away:false,moving:false,phase:'',claim:null,watch:false,alarm:null,
   role:null,spot:null,spotCd:0,flankCd:0,flankSide:0,fled:false,pt2:0,canShoot:false,token:0,tokenCd:0,burst:0,burstCd:0,bursts:0,shotT:0,mag:TYPES[type].mag,reload:0,react:0,ramp:0,suppress:false,suppressN:0,charge:0,coolS:0,shotsHere:0,shots:0,stagger:0,hitT:-9,busyT:0,busy:false,barkT:0,shoutT:-1,reinf,radioed:false,radioT:0,pt:Math.random()*.15};
  A.enemies.push(e);A.alive++;home(A,e);e.wait=rnd(1,14);return e};A.make=make;
 const syncPlayer=()=>{const p=ctx.player,P=A.P;P.pos.copy(p.pos);P.vel.copy(p.vel||P.vel.set(0,0,0));P.speed=Math.hypot(P.vel.x,P.vel.z);P.eye.copy(p.eye());P.chest.copy(P.pos);P.chest.y+=(P.eye.y-P.pos.y)*.68;P.vis=clamp(p.visibility??1,0,1);P.lit=p.lit??-1;P.noise=p.noise||0;P.hidden=!!p.hidden;P.crouched=!!p.crouched;P.carry=!!p.carrying;P.grapple=p.mode==='struggle';P.active=ctx.state==='playing'&&p.alive!==false&&A.t>1};
 const bodyOf=e=>A.bodies.find(b=>b.enemy===e);
 const ai={enemies:A.enemies,bodies:A.bodies,
  // a body on somebody's shoulder cannot be found; laid down it counts from its new place. One that was found stays found.
  liftBody(e){const b=bodyOf(e);if(b)b.carried=true;return b},placeBody(e,p){const b=bodyOf(e);if(b){b.carried=false;b.pos.copy(p);b.where=concealed(A,p)}return b},concealed:p=>concealed(A,p),
 alert:'calm',debug:A,
  // Never free a slot by deleting a prisoner, visible corpse or carried body.
  retirePost(e){
   if(!e.streetPost||e.alive||e.yielded||e.held||A.joins.some(q=>q.e===e))return false;
   const b=bodyOf(e),p=b?.pos||e.pos,eye=ctx.player.eye();
   if(b?.carried||p.distanceToSquared(eye)<110**2||
      p.distanceToSquared(eye)<420**2&&A.los(eye,p.clone().setY(p.y+.3)))return false;
   const index=A.enemies.indexOf(e);
   if(index<0)return false;
   A.paths.cancel(e);A.enemies.splice(index,1);
   if(b)A.bodies.splice(A.bodies.indexOf(b),1);
   const tagged=ctx.player.tagged?.indexOf(e);
   if(tagged>=0)ctx.player.tagged.splice(tagged,1);
   bus.emit('city:reserveRetired',{enemy:e});
   e.actor.dispose?.();return true
  },
  deployPost(s,truck){
   if(!truck||truck.captured||truck.wreck||truck.speed>.3)return null;
   const base=truck.mesh.position,dir=truck.dir;
   for(const side of [-1,1]){
    const exit=base.clone().addScaledVector(dir,-3.45);
    exit.x+=side*.58*dir.z;exit.z-=side*.58*dir.x;exit.y+=1.05;
    const q=base.clone().addScaledVector(dir,-4.65);
    q.x+=side*1.35*dir.z;q.z-=side*1.35*dir.x;
    const at=A.paths.snap(q,new Vector3(),2);
    if(!at||at.distanceToSquared(q)>1.15||ctx.player.pos.distanceToSquared(at)<4||
       A.enemies.some(e=>e.alive&&e.pos.distanceToSquared(at)<1.3)||
       ctx.city.life.traffic.some(b=>b!==truck&&!b.captured&&at.distanceToSquared(b.mesh.position)<(b.half+.85)**2)||
       ctx.vehicles?.cars?.some(c=>at.distanceToSquared(c.body.pos)<16)||
       !A.los(exit,at.clone().setY(at.y+1)))continue;
    const e=ai.placePost(s,at);
    if(!e)return null;
    e.egress={exit,at,t:0};e.pos.copy(exit);e.eye.copy(exit);e.eye.y+=1.1;
    truck.stop=Math.max(truck.stop,2);
    return e
   }
   return null
  },
  placePost(s,arrival){
   if(!ctx.world.MAP?.city||!A.running||A.enemies.some(e=>e.id===s.id))return null;
   const p=A.paths.snap(s.pos,new Vector3(),2);
   if(!p)return null;
   const at=arrival&&A.paths.snap(arrival,new Vector3(),2);
   const e=make(s,at||p,true);
   e.streetPost=true;
   if(at){
    e.home.copy(p);e.ri=Math.max(0,e.route.length-1);goHome(A,e)
   }
   return e
  },
  // A relief order is not a death. Do not manufacture a body, loot,
  // notoriety, experience, an alarm or a change to the mission objective.
  withdrawPost(e){
   if(!e.streetPost||!e.alive||e.chat||e.held||e.tagged||e.yielded||e.turnT>0||
      e.awareness>.15||ai.alert!=='calm'||!['post','patrol','return'].includes(e.state))return false;
   const index=A.enemies.indexOf(e);
   if(index<0||A.joins.some(q=>q.e===e))return false;
   A.paths.cancel(e);A.enemies.splice(index,1);A.alive--;
   e.actor.dispose?.();return true
  },
  // The army has left the district: a reserve team that answered a report there goes as well, unseen and only when all is quiet.
  withdrawReserve(e){
   if(!/^(watch|avenue)-/.test(e.id)||e.streetPost||!e.alive||e.chat||e.held||e.tagged||e.yielded||e.egress||e.script||
      e.awareness>.15||ai.alert!=='calm'||!['post','patrol','return'].includes(e.state))return false;
   const index=A.enemies.indexOf(e);
   if(index<0||A.joins.some(q=>q.e===e))return false;
   A.paths.cancel(e);A.enemies.splice(index,1);A.alive--;
   bus.emit('city:reserveRetired',{enemy:e});
   e.actor.dispose?.();return true
  },
  rotatePost(e,patrol){
   if(!e.streetPost||!e.alive||e.chat||e.held||e.turnT>0||e.awareness>.15||
    (e.state!=='patrol'&&e.state!=='post'))return false;
   const route=patrol.map(q=>A.paths.snap(q,new Vector3(),2));
   if(route.some(q=>!q))return false;
   e.route=route;e.ri=0;e.moving=false;
   goHome(A,e);
   return true
  },
  // Occupation verified this observer's view of the incident. The normal
  // perception tick must still reacquire the driver before shooting.
  witnessVehicle(id,pos,local=false){
   const e=A.enemies.find(e=>e.id===id&&(local||e.streetPost));
   if(!A.running||!e?.alive||e.asleep||e.held||e.yielded||e.disarmed||e.script||e.egress)return;
   // Same edge as an ordinary sighting, so local alarm operators get
   // one chance to call and cannot restart the timer on each shot.
   if(local&&(!e.lastSighting||A.t-e.lastSeen>1.5)){
    e.lastSighting={enemyId:e.id,at:A.t,source:'vehicle-local',state:e.state,
     observer:e.eye.toArray(),target:pos.toArray(),distance:d3(e.eye,pos)};
    bus.emit('ai:sighting',e.lastSighting)
   }
   remember(A,e,pos);e.lastSeen=A.t;
   if(e.state!=='combat')e.pt=0;
   A.report(e)
  },
  challengePost(id,pos){
   const witness=A.enemies.find(e=>e.id===id&&e.alive&&e.streetPost);
   if(!witness||!pos)return;
   const nearby=A.enemies.filter(e=>e.alive&&e.streetPost&&RANK[e.state]<2&&d3(e.pos,witness.pos)<24);
   if(nearby.length)startSearch(A,pos,nearby)
  },
  unloadTransport:(truck,report,serial)=>unload(A,truck,report,serial),
  // outside {keep}: an alarm inside a walled site. The garrison has its own orders; this team comes from the street (city/occupation.js)
  respondToReport(report,serial,level,pursuit=false,outside=null){
   // a street, not a closed courtyard: on foot to the entrance in reasonable time, and not across the yard
   const walkable=(a,b,keep)=>{
    if(!ctx.nav?.path)return true;
    const way=ctx.nav.path(a,b,{maxNodes:30000});if(!way?.length)return false;
    let sum=0;for(let i=1;i<way.length;i++){sum+=d3(way[i-1],way[i]);if(keep(way[i].x,way[i].z))return false}
    return sum<130&&d3(way.at(-1),b)<8
   };
   if(!ctx.world.MAP?.city||!A.running||!A.paths||!outside&&A.enemies.some(e=>e.alive&&e.state==='search'))return 0;
   // Keep scripted garrisons intact. A report can draw a local post away
   // from its route without increasing a mission's remaining enemy count.
   const available=outside?[]:A.enemies.filter(e=>e.alive&&!e.script&&!e.asleep&&!e.baseMount&&
    e.type==='rifleman'&&/^(patrol|post|return)$/.test(e.state)&&d3(e.pos,report)<52);
   if(available.length){
    available.sort((a,b)=>d3(a.pos,report)-d3(b.pos,report));
    startSearch(A,report,available.slice(0,2));
    return -1
   }
   if(ctx.mission.id!=='stairs'||!ctx.story.roaming||serial>=3&&!pursuit)return 0;
   // Deploy from a blind approach. Check both nav points at eye height
   // before creating either actor. The reserve cannot appear in view.
   const eye=ctx.player.eye(),pair=[];
   // Six stable checkpoint slots. After the third team only a distant,
   // unseen body or a quiet returning reserve can release a slot. Never
   // retire a hostage, a carried body, a marked soldier or active contact.
   const slots=[];
   for(let i=serial<3?serial*2:0;i<(serial<3?serial*2+2:6)&&slots.length<2;i++){
    const id='watch-'+Math.floor(i/2)+'-'+i%2;
    const e=A.enemies.find(q=>q.id===id);
    if(e){
     if(serial<3||e.yielded||e.held||e.egress||e.chat||e.alive&&e.tagged||e.script||
        A.joins.some(q=>q.e===e)||bodyOf(e)?.carried)continue;
     if(e.alive&&(e.awareness>.15||!['post','return','patrol'].includes(e.state)))continue;
     const pos=bodyOf(e)?.pos||e.pos;
     if(pos.distanceToSquared(eye)<(e.alive?110:55)**2||
        A.los(eye,pos.clone().setY(pos.y+(e.alive?1.65:.3))))continue
    }
    slots.push({id,e})
   }
   if(slots.length<2)return 0;
   // The broad avenue has long sightlines. Use its two lateral streets
   // before sampling other approaches, so teams can round the actual corner.
   const approaches=[];
   if(!ctx.world.uptown?.survey&&Math.abs(report.x+300)<50&&report.z< -300){
    for(const z of [-367,-463])for(const x of [-335,-265])
     if(Math.hypot(report.x-x,report.z-z)<65)approaches.push([x,z])
   }
   for(let k=0;k<12;k++){
    const a=k*Math.PI/6,r=(outside?42:34)+k%3*5;
    approaches.push([report.x+Math.cos(a)*r,report.z+Math.sin(a)*r])
   }
   for(const [x,z] of approaches){
    if(outside?.keep(x,z))continue;
    const a=Math.atan2(z-report.z,x-report.x);
    if(ctx.world.uptown?.survey){
     if(!ctx.nav?.b?.containsPoint(new Vector3(x,report.y,z)))continue
    }else if(x<-480||x>108||z<-560||z>154)continue;
    const y=ctx.world.groundAt(x,z);
    if(!Number.isFinite(y))continue;
    const origin=new Vector3(x,y,z);
    const points=[-1,1].map(i=>A.paths.snap(origin.clone().add(new Vector3(Math.sin(a)*1.4*i,0,-Math.cos(a)*1.4*i)),new Vector3(),3));
    if(points.some(q=>!q||outside?.keep(q.x,q.z)||Math.abs(q.y-origin.y)>2||q.distanceToSquared(eye)<24**2||
      A.enemies.some(e=>e.alive&&e.pos.distanceToSquared(q)<1.5)||
      A.los(eye,new Vector3(q.x,q.y+1.6,q.z)))||points[0].distanceToSquared(points[1])<1)continue;
    if(outside&&!walkable(points[0],report,outside.keep))continue;
    for(const [i,p] of points.entries()){
     const {id,e}=slots[i];
     if(e){
      A.paths.cancel(e);A.enemies.splice(A.enemies.indexOf(e),1);
      if(e.alive)A.alive--;
      const body=bodyOf(e);if(body)A.bodies.splice(A.bodies.indexOf(body),1);
      const mark=ctx.player.tagged?.indexOf(e);
      if(mark>=0)ctx.player.tagged.splice(mark,1);
      bus.emit('city:reserveRetired',{enemy:e});
      e.actor.dispose?.()
     }
     pair.push(make({id,type:level>=5&&i===1?'heavy':level>=3&&level<5&&i===0?'shield':'rifleman',yaw:yawTo(p,report)},p,true))
    }
    if(pair.length){startSearch(A,report,pair,null,outside&&{at:report.clone(),keep:outside.keep});break}
   }
   return pair.length
  },
  // Only called in free roam after the second garrison's objectives are closed.
  // Reinforcement IDs survive the ordinary checkpoint serializer.
  dispatchPair(origin,report){
   if(!ctx.world.MAP?.city||!ctx.story.roaming||ctx.mission.id!=='stairs')return false;
   const pair=[];
   for(const i of [-1,1]){
    const id='avenue-'+i;
    if(A.enemies.some(e=>e.id===id))continue;
    const p=A.paths.snap(origin.clone().add(new Vector3(0,0,i*1.2)),new Vector3(),3);
    if(!p)continue;
    pair.push(make({id,type:'rifleman',yaw:yawTo(p,report)},p,true))
   }
   if(!pair.length)return false;
   startSearch(A,report,pair);
   bus.emit('city:patrol',{count:pair.length,pos:origin.clone()});
   return true
  },
  rebelHit(e,damage,source){
   if(!A.running||!e?.streetPost||!e.alive||e.yielded||e.held||e.egress||!A.enemies.includes(e)||
      !(damage>0&&Number.isFinite(damage))||!source||A.apart(source,e.pos))return false;
   const point=e.pos.clone().setY(e.pos.y+(e.crouch?.95:1.35));
   if(ctx.city?.steam?.blocks?.(source,point)||!A.los(source,point))return false;
   T.damage(A,e,{amount:damage,by:'resistance',part:'body',weapon:'ak',dir:point.clone().sub(source).normalize(),point});
   return true
  },
  raycast(o,d,m){
   const h=T.raycast(A,o,d,m);
   return ctx.city?.secondKey?.people?.officerRay(o,d,h?.distance??m)??h
  },
  damage:(e,i)=>e?.keyDamage?e.keyDamage(i):T.damage(A,e,i),kill:(e,i)=>T.kill(A,e,i),explosion:(p,r,d)=>T.explosion(A,p,r,d),
  noise(pos,radius,kind='noise'){hear(A,pos,radius,kind)},takedownTarget:(p,y)=>T.takedownTarget(A,p,y),
  // a fight over his rifle (player/struggle.js): he stands and pushes; won, he loses his rifle and switches randomly to a pistol or melee knife
  grapple(e){halt(A,e);e.held=true;e.burst=0;e.token=0;e.actor.play?.('struggle')},
  release(e,kind){
   e.held=false;e.pt=0;e.stagger=kind==='win'?1.7:.55;
   if(kind==='win'){
    e.open=A.t+1.7;e.robbed=A.t+7;
    if(!e.primaryLost&&!e.sidearm){
     yields.dropPrimaryGun(e);
     const pick=A.disarmPick?A.disarmPick(e):(Math.random()<.5?'pistol':'knife');
     e.sidearm=pick;
     e.actor.setSidearm?.(pick);
     e.burst=0;e.reload=0;e.token=0;
     if(pick==='pistol'){
      e.mag=TYPES.officer.mag;e.canShoot=true;e.actor.play?.('aim');
      ctx.ui?.toast?.('Disarmed · Soldier drew a pistol','info')
     }else{
      e.role='melee';e.canShoot=false;e.meleePhase='';e.meleeT=0;e.meleeCd=.5;
      e.actor.play?.('knifeReady');
      ctx.ui?.toast?.('Disarmed · Soldier drew a knife','warn')
     }
     bus.emit('enemy:sidearm',{enemy:e,sidearm:pick})
    }else e.actor.play?.(e.sidearm==='knife'?'knifeReady':'aim')
   }else e.actor.play?.('aim')
  },
  takedown(e,{drop=false,dir,duration=0}={}){T.kill(A,e,{drop,dir,hold:drop?0:duration*.42,part:'takedown',weapon:'knife',by:'player',takedown:true})},
  disableAlarm(id){if(id==null||A.off.has(id))return;A.off.add(id);ctx.world.setAlarmDisabled?.(id);bus.emit('alarm:disabled',{id})},alarmDisabled:id=>A.off.has(id),
  get reinforcementsPending(){return A.pending.length>0},get alarmRaised(){return A.raised},get alarmRang(){return A.rang??null}, // the box that called them
  get reinforcementsIn(){return A.pending.length?Math.max(0,Math.min(...A.pending.map(w=>w.t))-A.t):null},get grenades(){return grenades?.live||[]},
  nearestGrenade:(pos,r)=>grenades?.nearest?.(pos,r)||null,
  returnGrenade:(g,origin,vel)=>grenades?.throwBack?.(g,origin,vel)||null,
  tie:e=>yields.tie(e),snapshot:()=>({...yields.snapshot(),plates:A.enemies.filter(e=>e.type==='heavy'&&e.alive).map(e=>[e.id,e.armor,e.helmet])}),
  restore(s){yields.restore(s);for(const [id,armor,helmet] of s?.plates||[]){const e=A.enemies.find(q=>q.id===id&&q.type==='heavy');if(e){if(Number.isFinite(armor))e.armor=clamp(armor,0,T.PLATE);if(Number.isFinite(helmet))e.helmet=clamp(helmet,0,T.HELMET);e.actor?.syncArmor?.(e.armor>0,e.helmet>0)}}}, // men who gave up, for checkpoints
  init(){A.paths=new Paths(ctx.nav,ctx.world.navAreas);grenades=new Grenades(A);A.glint=makeGlint(A);
   bus.on('interact',i=>{if(i.kind==='alarm')ai.disableAlarm(i.id)});bus.on('alarm:disabled',i=>{A.off.add(i.id)});
   bus.on('shot',s=>{if(!A.running)return;queueBurst(A,s);const l=s.loudness||50;if(s.by==='enemy')hear(A,s.pos,l*.8,'allyshot');else hear(A,s.pos,l,s.suppressed?'quiet':'shot')});
   bus.on('explosion',x=>hear(A,x.pos,75,'explosion'));bus.on('noise',x=>hear(A,x.pos,x.radius,x.kind));
   bus.on('impact',i=>{if(A.level!=='combat'&&i.point)hear(A,i.point,4.5,'impact')});
   bus.on('conversation',({enemies:L,on})=>{if(!L||L.length<2)return;const[a,b]=L;for(const[e,q]of[[a,b],[b,a]]){if(!e?.alive)continue;if(!on){if(e.chat===q)e.chatT=Math.min(e.chatT,rnd(.5,3));continue}if((RANK[e.state]??1)>0)continue;halt(A,e);e.chat=q;e.chatT=40;e.talkT=e===a?0:3;e.speaks=e===a;e.lookT=99;e.glanceT=0;e.barkT=A.t+30}});
   bus.on('player:died',()=>{for(const e of A.enemies)if(e.alive&&e.state==='combat'){e.token=0;e.burst=0;e.canShoot=false}})},
  reset(){A.running=false;reply.reset();A.incoming=A.previousRay=null;A.nextFlank=0;yields.reset();for(const e of A.enemies)e.actor.dispose?.();A.glint?.reset();A.enemies.length=0;A.alive=0;A.paths?.clear();Object.assign(A,{t:0,nextSentrySound:0,frame:0,level:'calm',raised:false,raisedAt:null,rang:null,combatT:0,lastFight:-99,pullT:9,bodyAlarm:false});ai.alert='calm';A.bodies.length=A.pending.length=A.joins.length=0;A.off.clear();A.badAlarm.clear();A.squad.known=false;A.squad.t=-99;A.search.on=false;A.search.center.set(0,0,0);barks.reset();clearedSent=false;levelT=0;runnerCd=0;serial=0;Object.assign(A.stats,{stuck:0,shots:0,hits:0,ms:0,worst:0});msSum=msN=0;
   if(!A.paths)return;const M=ctx.world.markers;A.boxes=M.hideZones||[];A.hides=A.boxes.map(b=>b.getCenter(new Vector3()).setY(b.min.y+.3));A.cover=(M.cover||[]).map(c=>A.paths.snap(c.pos,new Vector3(),2)).filter(Boolean);grenades.reset();
   for(const s of M.enemySpawns||[]){const p=A.paths.snap(s.pos,new Vector3());if(p)make(s,p);else console.warn('ai: spawn off the nav mesh',s.id)}A.running=true},
  update(dt){if(!A.running||!(dt>0))return;const t0=performance.now();A.t+=dt;A.frame++;A.spotBudget=1;syncPlayer();
   if(A.incoming)reactToBurst(A);
   for(let i=A.joins.length-1;i>=0;i--){const j=A.joins[i];if(A.t<j.t)continue;A.joins.splice(i,1);const e=j.e;if(!e.alive||RANK[e.state]===2)continue;if(j.search&&A.level!=='combat'){startSearch(A,e.stim,[e]);continue}if(j.own&&!A.squad.known)A.report(e,true);else if(A.squad.known){e.mem.pos.copy(A.squad.pos);e.mem.t=A.squad.t}A.engage(e,{quiet:!j.own})}
   for(let i=A.pending.length-1;i>=0;i--)if(A.t>=A.pending[i].t)spawnWave(A.pending[i]);
   aid.update(dt);
   let top=0,fighting=false;
   for(let i=0;i<A.enemies.length;i++){const e=A.enemies[i];if(!e.alive){if(e.yielded)yields.tick(e,dt);continue}e.st+=dt;e.stagger-=dt;if(e.busyT>0)e.busyT-=dt;
    if(e.egress){dismount(e,dt);top=Math.max(top,RANK[e.state]);continue}
    const hdt=e.streetPost&&ctx.world.uptown?.survey?streetStep(e,A.P.pos,dt):dt;
    if(!hdt)continue;
    if(e.held){fighting=true;top=2;e.path=null;e.speedWant=0;e.mem.pos.copy(A.P.pos);e.mem.t=A.t;e.faceYaw=yawTo(e.pos,A.P.pos);move(A,e,dt);continue}
    if(e.script&&e.script(e,dt)){if(!e.ghost)move(A,e,dt);continue} // a mission's script has him (winter/finale.js); ghost: it moves him too
    if(e.shoutT>0&&(e.shoutT-=dt)<=0)shout(e);
    e.pt-=hdt;if(e.pt<=0){const h=e.state==='combat'?.11:.14,step=h-e.pt;e.pt=h;e.busy=!!e.chat;look(A,e,Math.min(step,.3));if(e.freeing&&e.state==='search')yields.free(e,Math.min(step,.3));else if(e.alive&&!e.aid)THINK[e.state](A,e,Math.min(step,.3));if(e.state==='combat'||e.disarmed&&e.state==='alarm')yields.consider(e,Math.min(step,.3));if(!e.alive)continue;if(e.type==='officer')radio(e,step)}
    if(e.state==='combat'){fighting=true;if(!e.aid){const run=e.path&&e.speedWant>3.2&&!e.canShoot&&e.sidearm!=='knife';const back=e.role==='rear'&&e.rear&&!e.path&&!(e.sees>0);e.faceYaw=run?null:yawTo(e.pos,back?e.rear.look:e.mem.pos);if(run||e.sidearm==='knife')e.actor.aimAt?.(null);else e.actor.aimAt?.(e.sees>0?A.P.chest:back?e.rear.look:v.copy(e.mem.pos).setY(e.mem.pos.y+1.2));if(e.sidearm==='knife')meleeTick(A,e,dt);else fireControl(A,e,dt,e.canShoot&&e.busyT<=0)}}
    move(A,e,hdt);let r=RANK[e.state];if(r===2&&e.shoutT>0&&A.level!=='combat')r=1;if(r>top)top=r}   // until he has shouted, only he knows: drop him now and nobody was alerted
   if(reply.active)reply.update();
   A.paths.update(.6);yields.update();runnerCd-=dt;
   if(fighting){A.combatT+=dt;assignT-=dt;if(assignT<=0){assignT=1;assign(A);if(A.t-A.squad.t>17){const e=A.enemies.find(q=>q.alive&&q.state==='combat');if(e)A.lost(e)}}}
   if(A.P.active)runner();grenades.update(dt);A.glint.update();
   // aggregate alert: rises at once, falls after a moment
   const l=LEVEL[Math.max(0,top)];if(l!==A.level){if(top>LEVEL.indexOf(A.level)||(levelT+=dt)>1.5){const prev=A.level;A.level=ai.alert=l;levelT=0;bus.emit('alert',{level:l,prev})}}else levelT=0;
   const ms=performance.now()-t0;msSum+=ms;msN++;A.stats.ms=msSum/msN;if(ms>A.stats.worst){A.stats.worst=ms;A.stats.worstAt=A.t}}};
 return ai}
