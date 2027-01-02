import {Vector3} from 'three';
import {TYPES,clamp,wrap,yawTo,d2,d3,rnd} from './types.js';
import {go,halt} from './move.js';
import {dropToken} from './fire.js';
// Firefight behaviour. Roles are handed out by the squad (assign): hold = cover and peek, flank, hunt, guard, retreat; heavy / sniper have their own.
const a=new Vector3(),b=new Vector3(),c=new Vector3(),t=new Vector3();
const eyeAt=(p,h,o)=>o.set(p.x,p.y+h,p.z);
// Is p a place where crouching hides me from the target, with a spot to shoot from? -> {hide,peek,low}|null
function rate(A,e,p){eyeAt(e.mem.pos,1.55,t);if(A.los(eyeAt(p,.75,a),t))return null;if(A.los(eyeAt(p,1.6,a),t))return{hide:p.clone(),peek:p.clone(),low:true};
 const dx=t.x-p.x,dz=t.z-p.z,l=Math.hypot(dx,dz)||1;for(const s of[1.2,-1.2,2,-2]){c.set(p.x-dz/l*s,p.y,p.z+dx/l*s);if(A.paths.ok(c.x,c.y,c.z,.6)&&A.los(eyeAt(c,1.6,b),t))return{hide:p.clone(),peek:c.clone(),low:false}}return null}
function findSpot(A,e,lo,hi,ideal){const C=[],T=e.mem.pos;const add=(p,bonus)=>{const d=d2(p,T);if(d<lo||d>hi||Math.abs(p.y-e.pos.y)>7)return;for(const q of A.enemies)if(q!==e&&q.alive&&q.spot&&d2(q.spot.hide,p)<1.8)return;C.push([d2(p,e.pos)+Math.abs(d-ideal)*.45+Math.random()*4-bonus,p])};
 for(const k of A.cover)if(Math.abs(k.x-e.pos.x)<24&&Math.abs(k.z-e.pos.z)<24)add(k,5);
 for(let i=0;i<7;i++)add(A.paths.near(e.pos,14,new Vector3()),0);
 C.sort((x,y)=>x[0]-y[0]);for(let i=0;i<Math.min(6,C.length);i++){const s=rate(A,e,C[i][1]);if(s)return s}return null}
function retreatSpot(A,e){eyeAt(e.mem.pos,1.55,t);const d0=d2(e.pos,e.mem.pos);let best=null,bs=1e9;for(let i=0;i<10;i++){const p=A.paths.near(e.pos,18,new Vector3()),d=d2(p,e.mem.pos);if(d<Math.min(d0,14)||A.los(eyeAt(p,1.2,a),t))continue;const s=d2(p,e.pos)-d*.4;if(s<bs){bs=s;best=p}}return best}
export function enterCombat(A,e){halt(A,e);e.chat=null;e.claim=null;e.curious=false;e.awareness=1;e.role=e.sidearm==='knife'?'melee':null;e.coverUntil=0;e.spot=null;e.spotCd=rnd(0,.5);e.phase='';e.crouch=false;e.canShoot=e.sidearm!=='knife';e.flankCd=rnd(3,7);e.charge=0;e.bursts=0;e.shotsHere=0;e.suppressN=2;A.enter(e,'combat');e.actor.play?.(e.sidearm==='knife'?'knifeReady':'aim')}
// A street post's rear man (city/war-outposts.js) holds his station while the fight is elsewhere. What he has seen himself, a last
// known place close by, a wound, a fuse or a lost crew sends him back to the ordinary rules
export const keepsRear=(A,e,at=e.mem.pos)=>!!e.rear&&e.type==='rifleman'&&!e.aid&&!e.held&&!e.script&&!e.egress&&!e.disarmed&&!e.yielded&&!e.fled&&
 !(e.sees>0)&&!(A.t-e.lastSeen<6)&&d2(e.rear.at,at)>=14&&e.rear.ok();
const sameRole=(e,r)=>{if(e.role===r)return;e.role=r;e.phase='';e.spot=null;e.canShoot=r!=='retreat';e.crouch=false};
export function assign(A){const S=A.squad,age=A.t-S.t,D=A.D,L=[];let guards=0,flank=0,hunt=0,rear=0;
 for(const e of A.enemies){if(!e.alive||e.state!=='combat'||e.aid)continue;if(e.sidearm==='knife'){e.role='melee';e.canShoot=false;continue}if(e.type==='heavy'||e.type==='sniper'){e.role=e.type;continue}
  const d=d2(e.pos,e.mem.pos);if(!e.role)sameRole(e,d>58&&!e.reinf?'guard':'hold');
  if(e.role==='retreat'||e.phase==='duck')continue;if(keepsRear(A,e)){sameRole(e,'rear');rear++;continue}if(e.role==='rear')sameRole(e,'hold');
  if(e.role==='guard'){if(e.sees>0&&d<55)sameRole(e,'hold');else{guards++;continue}}
  if(e.type==='officer')continue;if(e.role==='flank')flank++;if(e.role==='hunt')hunt++;L.push(e)}
 L.sort((x,y)=>d2(x.pos,S.pos)-d2(y.pos,S.pos));
 const wantHunt=age>4.2?Math.min(1+D.flankers,Math.max(1,Math.ceil(L.length*.6))):0;
 if(age<1.2)for(const e of L)if(e.role==='hunt'){sameRole(e,'hold');hunt--}
 for(const e of L)if(hunt<wantHunt&&e.role==='hold'&&e.reload<=0){sameRole(e,'hunt');e.flankSide=hunt%2?(e.n&1?1:-1):0;hunt++;A.bark(e,'hunt')}
 if(!wantHunt&&flank<D.flankers&&L.length>1&&A.combatT>4&&S.known!==false&&!(A.nextFlank>A.t))pairFlank(A,L);
 // pull distant guards in one at a time as the fight drags on or thins out
 A.pullT-=1;if(guards&&(A.pullT<=0||L.length+rear<3)){A.pullT=9;let g=null,gd=1e9;for(const e of A.enemies)if(e.alive&&!e.aid&&e.state==='combat'&&e.role==='guard'){const d=d2(e.pos,S.pos);if(d<gd){gd=d;g=e}}if(g){sameRole(g,'hold')}}}
// Reserve a soldier who can actually cover the crossing. The nearest
// soldier might be reloading. Use only observed contact and shared memory.
const ready=e=>e.role==='hold'&&!e.held&&!e.egress&&!e.script&&!e.disarmed&&
 !(e.stagger>0||e.reload>0||e.busyT>0||e.mag<=0||e.phase==='move');
function pairFlank(A,team){
 const anchor=team.find(e=>ready(e)&&e.sees>0&&e.canShoot);
 if(!anchor)return;
 const mover=team.find(e=>e!==anchor&&ready(e)&&e.flankCd<=0&&!(e.coverUntil>A.t)&&
  !e.burst&&!A.apart(anchor.pos,e.pos)&&d2(anchor.pos,e.pos)<38&&
  d2(e.pos,A.squad.pos)>9&&d2(e.pos,A.squad.pos)<55);
 if(!mover)return;
 const other=team.find(e=>e.role==='flank');
 mover.flankSide=other?-other.flankSide:A.flankSign;
 sameRole(mover,'flank');mover.canShoot=false;dropToken(mover,.7);
 // Keep the covering angle briefly, but suppression, injury and reload
 // still interrupt it. Stagger departures even during a mass alert.
 anchor.coverUntil=A.t+1.25;A.nextFlank=A.t+1;
 A.bark(mover,'flank')
}
// Use the existing retreat role. A pinned rifleman loses precious time,
// and neither an unseen fuse nor a blocked exit gives away the attacker.
function escapeFuel(A,e){
 if(e.role==='retreat'||e.stagger>0||e.held||e.yielded||
    (e.type!=='rifleman'&&e.type!=='officer'))return false;
 const fire=A.ctx.city?.fuelDrums?.dangerAt?.(e.pos);
 if(!fire||!A.los(e.eye,fire))return false;
 const dx=e.pos.x-fire.x,dz=e.pos.z-fire.z,len=Math.hypot(dx,dz);
 if(len<.01)return false;
 a.set(fire.x+dx*7/len,e.pos.y,fire.z+dz*7/len);
 const dest=A.paths.snap(a,new Vector3(),2);
 if(!dest||Math.abs(dest.y-e.pos.y)>1.5||d2(dest,fire)<=len+.5)return false;
 sameRole(e,'retreat');dropToken(e,1.4);e.burst=0;e.pt2=1.7;
 go(A,e,dest,TYPES[e.type].run);
 return true
}
// A bounced grenade can flush exposed infantry. No trajectory prediction,
// fuse knowledge or player memory. Suppression delays recognition and escape.
function escapeGrenade(A,e){
 const live=A.ctx.weapons?.ball?.live;
 if(!live?.length){if(e.noticedGrenade)e.noticedGrenade=null;return false}
 if(e.role==='retreat'||e.stagger>0||e.held||e.yielded||e.aid||e.script||e.egress||
    e.grenadeCooldown>A.t||(e.type!=='rifleman'&&e.type!=='officer'))return false;
 let near=null,best=5.5**2;
 for(const g of live){
  if(g.k!=='grenade'||(!g.n&&!g.rest)||g.by!=='player')continue;
  const p=g.p,d=e.pos.distanceToSquared(p);
  if(d>=best||Math.abs(e.pos.y-p.y)>1.4)continue;
  // A clink right at his boots can turn him around, farther out he must face it.
  if(d>2.5**2&&Math.abs(wrap(yawTo(e.pos,p)-e.yaw))>1.35)continue;
  if(A.apart(e.pos,p)||A.ctx.city?.steam?.blocks?.(e.eye,p)||!A.los(e.eye,p))continue;
  near=g;best=d
 }
 if(!near){e.noticedGrenade=null;return false}
 if(e.noticedGrenade!==near){e.noticedGrenade=near;e.scrambleAt=A.t+.28;return false}
 if(A.t<e.scrambleAt)return false;
 e.noticedGrenade=null;e.grenadeCooldown=A.t+4.5;
 const p=near.p,start=A.paths.snap(e.pos,b,1);
 if(!start||start.distanceToSquared(e.pos)>1)return false;
 const dist=d2(e.pos,p),yaw=dist<.1?e.yaw:yawTo(e.pos,p),run=clamp(7.6-dist,3,6.2);
 // Try the open side of a doorway if the straight route is blocked.
 for(const turn of [0,.85,-.85]){
  a.set(e.pos.x+Math.sin(yaw+turn)*run,e.pos.y,e.pos.z+Math.cos(yaw+turn)*run);
  const dest=A.paths.snap(a,c,1);
  if(!dest||Math.abs(dest.y-e.pos.y)>1.5||d2(dest,p)<dist+1.5||
    A.apart(e.pos,dest)||!A.ctx.nav.walkable(start,dest)||A.ctx.city?.fuelDrums?.dangerAt?.(dest))continue;
  sameRole(e,'retreat');dropToken(e,1.4);e.burst=0;e.pt2=1.7;
  go(A,e,dest,TYPES[e.type].run,{direct:true});
  return true
 }
 return false
}
export function thinkCombat(A,e,dt){if(A.ctx.world.takeAlive?.(A,e,dt))return;const S=A.squad,T=TYPES[e.type],age=A.t-S.t;e.flankCd-=dt;e.spotCd-=dt;e.pt2-=dt;
 if(S.known&&S.t>e.mem.t+.3){e.mem.pos.copy(S.pos);e.mem.vel.copy(S.vel);e.mem.t=S.t}
 if(e.busyT>0)return;if(!e.role)assign(A);
 if(e.phase==='duck'){
  if(A.t<e.duckUntil)return;
  // Break the old sightline. Use normal hold movement and the existing
  // squad flank cap, without creating a new attack slot or target memory.
  e.phase='';e.spot=null;e.crouch=false;e.canShoot=true;
  e.wait=0;e.spotCd=.9;e.flankCd=0
 }
 if(escapeFuel(A,e)||escapeGrenade(A,e))return;
 const d=d2(e.pos,e.mem.pos);
 if(e.health<e.maxHealth*.38&&!e.fled&&(e.type==='rifleman'||e.type==='officer')&&A.alive>1){e.fled=true;const p=retreatSpot(A,e);if(p){sameRole(e,'retreat');dropToken(e,3);go(A,e,p,T.run);e.pt2=rnd(5,8);A.bark(e,'hurt',true)}}
 switch(e.role){
 case'retreat':if(e.arrived&&!e.waiting){e.crouch=true;if(e.pt2<=0||(e.sees>0&&d<9))sameRole(e,'hold')}return;
 case'guard':e.canShoot=true;if(e.pt2<=0&&!e.path&&e.sees<=0){e.pt2=rnd(5,9)}return;
 case'rear':return rear(A,e);
 case'heavy':return heavy(A,e,d,age);
 case'sniper':return sniper(A,e,d);
 case'melee':return meleePlan(A,e,d);
 case'flank':return flank(A,e,d);
 case'hunt':return hunt(A,e,d);
 default:return hold(A,e,dt,d,age)}}
function hold(A,e,dt,d,age){const T=TYPES[e.type],far=e.type==='officer';e.wait-=dt;
 if(e.phase==='move'){if(e.waiting)return;if(e.arrived){e.phase='hide';e.wait=rnd(.2,.9);e.canShoot=false}else{e.canShoot=d2(e.pos,e.goal)<5;if(e.sees>0&&d<8&&d2(e.pos,e.goal)>7){halt(A,e);e.spot=null;e.phase='';e.canShoot=true;e.spotCd=2.5}}return}
 if(e.phase==='hide'){e.crouch=true;e.canShoot=false;if(e.sees>0&&e.st>.5){e.spot=null;e.phase='';e.crouch=false;e.canShoot=true;e.spotCd=rnd(.5,1.5);return}
  if(e.wait<=0&&e.reload<=0){e.phase='peek';e.wait=rnd(3,5);e.bursts=0;if(e.spot.low)e.crouch=false;else{e.crouch=false;go(A,e,e.spot.peek,2.6,{direct:true})}e.canShoot=true}return}
 if(e.coverUntil>A.t&&e.sees>0&&e.reload<=0&&e.stagger<=0&&e.canShoot)return;
 if(e.phase==='peek'){const spent=e.bursts>=2&&e.token<=0;if(e.reload>0||e.wait<=0||spent){
   if(e.bursts===0&&age<2.5&&e.sees<=0){e.spot=null;e.phase='';e.spotCd=0;return}   // he can't be seen from here any more: move
   e.phase='hide';e.wait=rnd(.9,2.1)*(e.reload>0?1.6:1);e.bursts=0;e.canShoot=false;dropToken(e);if(!e.spot.low){go(A,e,e.spot.hide,2.6,{direct:true})}
   if(Math.random()<.22){e.spot=null;e.phase='';e.spotCd=0}}return}
 // no cover yet
 if(e.spotCd<=0&&A.spotBudget>0){A.spotBudget--;const s=far?findSpot(A,e,16,48,28):findSpot(A,e,6,36,17);if(s){e.spot=s;e.phase='move';const D=d2(e.pos,s.hide);go(A,e,s.hide,D>5?T.run:2.8);e.canShoot=false;return}
  e.spotCd=rnd(2,3.5)}
 e.canShoot=true;                                                              // caught in the open: keep moving sideways, close in if too far
 if(!e.path&&!e.waiting&&e.wait<=0){e.wait=rnd(1.4,2.8);const dx=(e.pos.x-e.mem.pos.x)/(d||1),dz=(e.pos.z-e.mem.pos.z)/(d||1),s=rnd(2,4)*(Math.random()<.5?-1:1),r=e.sees>0?(d>28?-3:d<9?3:0):d>16?-6:0;
  a.set(e.pos.x-dz*s+dx*r,e.pos.y,e.pos.z+dx*s+dz*r);if(A.paths.ok(a.x,a.y,a.z))go(A,e,a,2.3)}}
function flank(A,e,d){if(e.phase===''){const ang=Math.atan2(e.pos.z-e.mem.pos.z,e.pos.x-e.mem.pos.x);let ok=false;for(const k of[1.6,1.2,2,.8]){const y=ang+k*e.flankSide,R=clamp(d*.75,9,15);a.set(e.mem.pos.x+Math.cos(y)*R,e.mem.pos.y,e.mem.pos.z+Math.sin(y)*R);if(A.paths.snap(a,b,4)&&Math.abs(b.y-e.mem.pos.y)<6){ok=true;break}}
   if(!ok){e.flankCd=9;sameRole(e,'hold');return}e.phase='run';e.canShoot=false;go(A,e,b.clone(),TYPES[e.type].run*.92,{avoid:{pos:e.mem.pos.clone(),r:10}});return}
 if((e.arrived&&!e.waiting)||(e.sees>=.6&&d<13&&e.st>2)){halt(A,e);e.flankCd=rnd(11,17);sameRole(e,'hold');e.spotCd=1.5}}
function rear(A,e){
 if(!keepsRear(A,e)){sameRole(e,'hold');return}
 e.canShoot=true;e.crouch=false;
 if(d2(e.pos,e.rear.at)>2){if(!e.path&&!e.waiting&&e.pt2<=0){e.pt2=2;go(A,e,e.rear.at,2.8)}}else if(e.path)halt(A,e)}
function hunt(A,e,d){if(e.sees>0){halt(A,e);sameRole(e,'hold');e.spotCd=1.2;return}
 if(e.phase===''){e.phase='go';e.huntPos=e.mem.pos.clone();go(A,e,e.mem.pos,2.5,e.flankSide?{avoid:{pos:e.mem.pos.clone().setX(e.mem.pos.x+e.flankSide*4),r:9}}:{});return}
 if(d2(e.huntPos,e.mem.pos)>3){e.phase='';return}
 if((e.arrived&&!e.waiting)||(d<6.5&&A.los(e.eye,eyeAt(e.mem.pos,1,a))))A.lost(e)}
function heavy(A,e,d,age){e.canShoot=true;e.crouch=false;if(e.sees>0&&d<11){if(e.path||e.waiting)halt(A,e);return}
 if(age>5&&e.arrived&&!e.waiting&&d<4){A.lost(e);return}
 if(e.pt2<=0&&(!e.path||d2(e.goal,e.mem.pos)>2.5)&&!e.waiting&&d>3){e.pt2=1.6;go(A,e,e.mem.pos,e.sees>0?1.5:TYPES.heavy.run);if(Math.random()<.3)A.bark(e,'advance')}}
function sniper(A,e,d){e.canShoot=!e.path;if(e.shotsHere>=3&&e.sees<=0&&!e.path&&!e.waiting){e.shotsHere=0;A.paths.near(e.home,7,b);go(A,e,b.clone(),3)}}
// Generic melee combat role (used by disarmed soldiers who draw a combat knife).
function meleePlan(A,e,d){
 e.canShoot=false;e.crouch=false;
 if(e.meleePhase==='swing')return;
 if(d>1.85&&e.pt2<=0&&(!e.path||d2(e.goal,e.mem.pos)>1.2)&&!e.waiting){
  e.pt2=.45;
  go(A,e,e.mem.pos,TYPES[e.type].run);
  e.actor.play?.('knifeReady')
 }
}
export function meleeTick(A,e,dt){
 if(e.sidearm!=='knife'||!e.alive||e.aid)return;
 e.canShoot=false;e.crouch=false;
 if(e.stagger>0||!A.P.active||A.P.grapple||e.busyT>0){
  if(e.meleePhase==='swing'){e.meleePhase='';e.meleeT=0;e.meleeHit=false}
  return
 }
 const d=d2(e.pos,A.P.pos),dy=Math.abs(e.pos.y-A.P.pos.y);
 if(e.meleePhase==='swing'){
  e.meleeT+=dt;
  e.faceYaw=yawTo(e.pos,A.P.pos);
  if(!e.meleeHit&&e.meleeT>=.38){
   e.meleeHit=true;
   const facing=Math.abs(wrap(yawTo(e.pos,A.P.pos)-e.yaw))<1.15;
   if(d<2.35&&dy<1.3&&facing&&A.ctx.player?.mode==='walk'&&A.los(e.eye,A.P.chest)){
    const dmg=18*(A.D?.enemyDamage??1);
    A.ctx.player.damage?.(dmg,{from:e.pos.clone(),type:'knife',enemy:e});
    A.ctx.audio?.playAt?.('melee_hit',A.P.pos,{volume:.65,pitch:1.35});
    A.ctx.player._?.view?.punch?.(.06,-.05);
    A.ctx.cine?.shake?.(.28,.2)
   }
  }
  if(e.meleeT>=.72){
   e.meleePhase='recover';e.meleeT=0;e.meleeCd=.85;
   e.actor.play?.('knifeReady')
  }
  return
 }
 e.meleeCd=Math.max(0,(e.meleeCd||0)-dt);
 if(d<2.05&&dy<1.2&&e.meleeCd<=0&&e.sees>0){
  halt(A,e);
  e.meleePhase='swing';e.meleeT=0;e.meleeHit=false;
  e.actor.play?.('knifeSlash');
  A.ctx.audio?.playAt?.('melee_swing',e.pos,{volume:.75});
  A.lastFight=A.t
 }
}
