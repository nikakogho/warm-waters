import {Vector3} from 'three';
import {pressure} from '../ai/surrender-orders.js';
import {yawTo} from '../ai/types.js';
import {driverExit,aimedAtDriver} from './driver-exit.js';

// A seat has no combat mind. The fallback to this order runs only after
// ordinary enemies and tied prisoners have had first refusal on Y.
export function driverDemand(g,a,seat){
 const id='roadblock-driver-'+a.id;
 const who={id,type:'rifleman'};
 let obstacle,seconds=0,ordered=null,last=-1,hinted=false;
 let actor=null,pending=null;
 function isolated(){
  if(seconds<5||!seat.available()||a.wreck||a.captured||a.speed>.25||a.stop>0)return false;
  const c=g.city,origin=a.mesh.position;
  if(!g.world.uptown?.survey||g.mission?.id!=='stairs'||!g.story?.roaming||!g.ai?.isReal||
     c.chapters?.running||c.boxing?.active||g.metro?.active||c.life.transport?.manifest.length||
     c.seizures?.truckBusy||c.occupation?.inspection?.active)return false;
  const escort=c.life.traffic[0];
  if(escort&&escort!==a&&!escort.wreck&&!escort.captured&&!escort.crew?.empty&&origin.distanceToSquared(escort.mesh.position)<42**2)return false;
  return !g.ai.enemies.some(e=>e.alive&&!e.yielded&&!e.asleep&&!e.held&&!e.disarmed&&e.pos.distanceToSquared(origin)<30**2)
 }
 const outside=e=>!!e&&!e.tied&&!e.released&&(e.alive||e.yielded);
 function snapshot(){
  if(pending)return pending;
  if(!actor||!(actor.alive||actor.yielded))return null;
  return {pos:actor.pos.toArray(),yaw:actor.yaw,health:actor.health,yielded:!!actor.yielded,
   tied:!!actor.tied,asked:!!actor.asked,released:!!actor.released,prisonerHurt:!!actor.prisonerHurt}
 }
 function restore(s){
  obstacle=actor=ordered=null;seconds=0;last=-1;hinted=false;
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
  if(!blocker||!seat.available()||a.wreck||a.captured||a.speed>.25||a.stop>0||dt<=0){
   obstacle=ordered=null;seconds=0;return
  }
  if(obstacle!==blocker){obstacle=blocker;seconds=0;ordered=null}
  seconds+=dt;
  if(!hinted&&seconds>=5&&g.player.mode==='walk'&&g.player.pos.distanceToSquared(a.mesh.position)<13**2&&
     isolated()&&driverExit(g,a)){
   hinted=true;g.ui?.toast?.('Driver alone · Aim through his side window, press Y and keep him covered')
  }
 }
 function demand(eye,ray,time,fresh){
  // gun, crouch, input and existing target arbitration live in surrenderOrders.
  if(time-last>.12||time<last)ordered=null;
  last=time;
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
  seat.leave();actor=e;
  g.bus.emit('enemy:ordered',{enemy:e,pos:e.pos.clone()});
  system.yield(e,{gun:false});
  g.ui.toast('Driver surrendered · Tie his hands before taking the truck');
  g.city.requestSave?.();
  return false
 }
 return {update,demand,snapshot,restore,get isolated(){return isolated()},
  get outside(){return pending?!(pending.tied||pending.released):outside(actor)}}
}
