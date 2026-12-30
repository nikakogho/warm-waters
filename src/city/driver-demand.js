import {clearSight} from './street-sight.js';
import {cover,holdUp} from './roadblock-order.js';
import {Vector3} from 'three';
import {pressure} from '../ai/surrender-orders.js';
import {go} from '../ai/move.js';
import {yawTo} from '../ai/types.js';
import {driverExit,aimedAtDriver} from './driver-exit.js';

// Transfer to a walkable point just outside the step. The short stride
// uses regular AI motion and feet, with the surrender pose over the gait.
function stepDown(g,a,e){
 const A=g.ai.debug,end=e.pos.clone();
 const start=a.mesh.localToWorld(a.i===0||a.army==='apc'?new Vector3(1.94,0,1.55):new Vector3(1.78,0,1.42));
 const y=g.world.groundAt(start.x,start.z);
 if(!Number.isFinite(y)||Math.abs(end.y-y)>.28)return null;
 start.y=y;
 if(start.distanceToSquared(end)<.4**2||!A.paths.ok(start.x,y,start.z)||!A.paths.clear2(start,end))return null;
 e.pos.copy(start);e.gy=y;e.home.copy(end);
 return end
}

// A seat has no combat mind. The fallback to this order runs only after
// ordinary enemies and tied prisoners have had first refusal on Y.
export function driverDemand(g,a,seat){
 const carrier=a.i===0||a.army==='apc';
 const id='roadblock-driver-'+a.id;
 const who={id,type:'rifleman'};
 let obstacle,seconds=0,ordered=null,last=-1,hinted=false;
 let actor=null,pending=null,advised=null;
 // Street posts are excluded from the mission prisoner checkpoint.
 // Stable enemy IDs keep the normal first-tie receipt across saves.
 for(const event of ['enemy:tied','enemy:released','enemy:questioned','enemy:freed','enemy:killed']){
  g.bus.on(event,({enemy})=>{if(actor&&actor===enemy)g.city.requestSave?.()})
 }
 function eligible(){
  if(a.wreck||a.captured||a.speed>.25||a.stop>0)return false;
  const c=g.city;
  return !!(g.world.uptown?.survey&&g.mission?.id==='stairs'&&g.story?.roaming&&g.ai?.isReal&&
     !c.chapters?.running&&!c.boxing?.active&&!g.metro?.active&&(a.i!==1||!c.life.transport?.manifest.length)&&
     (a.i!==1||!c.seizures?.truckBusy)&&!c.occupation?.inspection?.active)
 }
 function isolated(){
  return seconds>=5&&!!seat.available()&&eligible()&&!cover(g,a)
 }
 function status(){
  if(!seconds||!seat.available()||!eligible())return null;
  return cover(g,a)||(seconds<5?(carrier?'Keep carrier boxed in':'Keep truck boxed in'):null)
 }
 const outside=e=>!!e&&!e.tied&&!e.released&&(e.alive||e.yielded);
 function snapshot(){
  if(pending)return pending;
  if(!actor||!(actor.alive||actor.yielded))return null;
  return {pos:actor.pos.toArray(),yaw:actor.yaw,health:actor.health,yielded:!!actor.yielded,
   tied:!!actor.tied,asked:!!actor.asked,released:!!actor.released,prisonerHurt:!!actor.prisonerHurt}
 }
 function restore(s){
  obstacle=actor=ordered=advised=null;seconds=0;last=-1;hinted=false;
  pending=s&&Array.isArray(s.pos)&&s.pos.length===3&&s.pos.every(Number.isFinite)&&
   Number.isFinite(s.yaw)&&Number.isFinite(s.health)&&s.health>0?s:null;
  return !!pending
 }
 function resume(){
  // Compact streets archive the survey location and its interrogation
  // receipt. Never create a second body at unrelated map coordinates.
  if(!g.world.uptown?.survey||!g.ai?.isReal||g.mission?.id!=='stairs'||!g.story?.roaming)return;
  const {pos,yaw,health}=pending;
  const existing=g.ai.enemies.find(e=>e.id===id);
  const e=existing||g.ai.placePost({...who,pos:new Vector3().fromArray(pos),yaw});
  if(!e)return;
  e.health=Math.min(e.maxHealth,health);
  if(pending.yielded&&!existing)g.ai.debug.yields.restorePrisoner(e,pending);
  e.asked=!!pending.asked;
  actor=e;pending=null
 }
 function update(dt,blocker){
  if(pending){resume();return}
  if(actor)return;
  const guard=seat.inspector();
  if(dt>0&&blocker&&guard?.alive&&eligible()){
   if(obstacle!==blocker){ordered=null;guard.challengedUntil=0}
   if(advised!==guard&&guard.checkingVan&&g.player.mode==='walk'&&g.ai.debug.yields.will(guard)>=.95&&
      g.player.pos.distanceToSquared(guard.pos)<10**2&&!cover(g,a,guard)&&
      clearSight(g,g.player.eye(),guard.eye)){
    advised=guard;
    g.ui?.toast?.(carrier?'Gunner distracted · Aim from behind within 4 m and press Y':'Co-driver distracted · Aim from behind within 4 m and press Y')
   }
   obstacle=blocker;seconds=0;return
  }
  if(!blocker||!seat.available()||a.wreck||a.captured||a.speed>.25||a.stop>0||dt<=0){
   if(guard)guard.challengedUntil=0;
   obstacle=ordered=null;seconds=0;return
  }
  if(obstacle!==blocker){obstacle=blocker;seconds=0;ordered=null}
  seconds+=dt;
  if(!hinted&&seconds>=5&&g.player.mode==='walk'&&g.player.pos.distanceToSquared(a.mesh.position)<13**2&&
     isolated()&&driverExit(g,a)){
   hinted=true;g.ui?.toast?.(carrier?'Driver alone · Aim at the open hatch, press Y and keep him covered':'Driver alone · Aim through his side window, press Y and keep him covered')
  }
 }
 function demand(eye,ray,time,fresh){
  // gun, crouch, input and existing target arbitration live in surrenderOrders.
  if(time-last>.12||time<last)ordered=null;
  last=time;
  const guard=seat.inspector();
  if(guard?.alive){
   // Only this soldier's instant radio report pauses while under the
   // muzzle. The audible order still turns him, and all others can see.
   // Renew per frame so a holster or a switch of targets clears it too.
   guard.challengedUntil=0;
   if(!obstacle||!eligible()||!holdUp(g,a,guard,eye,ray,ordered!=null)){ordered=null;return false}
   if(fresh)ordered=time;
   if(ordered==null){g.ui.prompt(carrier?'[Y] Surprise gunner':'[Y] Surprise co-driver');return false}
   if(time-ordered<=.45){
    guard.challengedUntil=Math.min(ordered+.5,time+.08);
    g.ui.prompt(carrier?'Keep the gunner covered':'Keep the co-driver covered',(time-ordered)/.45);return fresh
   }
   ordered=null;
   g.bus.emit('enemy:ordered',{enemy:guard,pos:guard.pos.clone()});
   g.ai.debug.yields.yield(guard);
   g.ui.toast((carrier?'Gunner':'Co-driver')+' surrendered · Tie him or risk him raising the alarm');
   g.city.requestSave?.();
   return false
  }
  if(eye.distanceToSquared(a.mesh.position)>13**2||!isolated()||!aimedAtDriver(g,a,eye,ray)){ordered=null;return false}
  const door=driverExit(g,a);
  const system=g.ai.debug.yields;
  // A cornered driver only gives in under the combined pressure of
  // isolation, a loaded gun trained on him and an explicit order.
  const score=pressure({hurt:seat.available()===1,robbed:false,alone:true,aimed:true,
    ordered:true,spent:false,urged:false,leader:false});
  if(!door||score*system.will(who)<=.55){ordered=null;return false}
  if(fresh)ordered=time;
  if(ordered==null){g.ui.prompt('[Y] Demand driver surrender');return false}
  if(time-ordered<=.45){g.ui.prompt('Keep the driver covered',(time-ordered)/.45);return fresh}
  ordered=null;
  const e=g.ai.placePost({...who,pos:door,yaw:yawTo(door,g.player.pos)});
  if(!e)return false;
  e.health=e.maxHealth*seat.available()/2;
  const landing=stepDown(g,a,e);
  seat.leave(e.actor);actor=e;
  g.bus.emit('enemy:ordered',{enemy:e,pos:e.pos.clone()});
  system.yield(e,{gun:false});
  if(landing){
   go(g.ai.debug,e,landing,1.45,{direct:true});
   e.cabStep=time;
   e.actor.setMove?.(0,0,true)
  }
  g.ui.toast(a.extra?'Driver surrendered · Patrol ignition locked':'Driver surrendered · Approach to secure him');
  g.city.requestSave?.();
  return false
 }
 return {update,demand,snapshot,restore,get isolated(){return isolated()},get status(){return status()},
  get outside(){return pending?!(pending.tied||pending.released):outside(actor)}}
}
