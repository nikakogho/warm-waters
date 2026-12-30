import {Vector3} from 'three';
import {startInvestigation} from './roadblock-investigator.js';

// The second seat owns this actor. Neither replacement tickets nor the
// ambient garrison can provide another soldier for the same investigation.
const hp=e=>e.health>e.maxHealth*.5?2:1;
const live=e=>e?.alive&&!e.yielded&&!e.tied;
const valid=q=>q&&(q.hp===1||q.hp===2)&&Array.isArray(q.pos)&&q.pos.length===3&&q.pos.every(Number.isFinite)&&
 typeof q.blocker==='string'&&q.blocker.length<96&&Number.isFinite(q.health)&&q.health>0;

export function installRoadblock(g,a,seat,start=startInvestigation){
 let current,seconds=0,done=false,visit,pending,released=false,former;
 // A dismounted soldier is a street post, excluded from the mission's
 // prisoner list. Keep his one record here even if another guard frees him.
 function detach(){
  former=visit.enemy;
  visit.release();visit=null;released=true
 }
 for(const event of ['enemy:surrender','enemy:tied','enemy:freed','enemy:released','enemy:questioned','enemy:prisonerHurt','enemy:killed']){
  g.bus.on(event,({enemy})=>{
   if(!enemy)return;
   if(enemy===visit?.enemy&&enemy.yielded){detach();changed('gone');return}
   if(enemy===former)g.city.requestSave?.()
  })
 }
 function away(){
  if(a.wreck||a.captured)return false;
  return pending?!pending.released&&!pending.custody:!released&&!!live(visit?.enemy)
 }
 function snapshot(){
  if(pending)return pending;
  const e=former||(visit?.enemy.yielded?visit.enemy:null);
  if(e&&(e.alive||e.yielded))return {
   hp:hp(e),blocker:current?.m?.temporary?'':current?.id||'',pos:e.pos.toArray(),health:e.health,yaw:e.yaw,
   // Outer released means detached from the truck. A prisoner may still be bound.
   released:true,custody:{yielded:!!e.yielded,tied:!!e.tied,asked:!!e.asked,
    released:!!e.released,prisonerHurt:!!e.prisonerHurt}
  };
  if(!live(visit?.enemy))return null;
  return {...visit.snapshot(),hp:hp(visit.enemy),blocker:current?.m?.temporary?'':current?.id||'',released:released||a.wreck||!!a.captured}
 }
 function restore(data){
  visit?.dismiss();visit=current=former=null;
  seconds=0;done=released=false;
  pending=valid(data)?{...data,remaining:Number.isFinite(data.remaining)?Math.min(6,data.remaining):0}:null;
  return !!pending
 }
 function changed(stage){
  g.bus.emit('city:roadblock',{stage,id:a.id,blocker:current?.id});
  g.city?.requestSave?.()
 }
 function roadblock(dt,blocker){
  if(pending){
   if(!g.world.uptown?.survey||!g.ai?.isReal||g.mission?.id!=='stairs'||!g.story?.roaming)return away();
   if(pending.custody){
    const {custody,pos,health,yaw}=pending,id='roadblock-'+a.id;
    const existing=g.ai.enemies.find(e=>e.id===id);
    former=existing||g.ai.placePost({id,type:'rifleman',pos:new Vector3().fromArray(pos),yaw:Number.isFinite(yaw)?yaw:0});
    if(!former)return false;
    if(!existing){
     former.health=Math.min(health,former.maxHealth);
     if(custody.yielded)g.ai.debug.yields.restorePrisoner(former,custody);
     else{former.asked=!!custody.asked;former.prisonerHurt=!!custody.prisonerHurt}
    }
    pending=null;released=done=true;return false
   }
   const saved=pending;
   released=!!(saved.released||a.captured||a.wreck);
   current=g.vehicles.cars.find(k=>k.id===saved.blocker);
   visit=start(g,a,current,saved.hp,{...saved,released});
   // A parked car can obstruct the old return path. Never restore a
   // phantom seat or keep a jammed driver waiting for a missing actor.
   if(!visit&&!released){
    released=true;visit=start(g,a,null,saved.hp,{...saved,released})
   }
   if(!visit)return false;
   pending=null;done=true
  }
  if(former){
   if(!former.alive&&!former.yielded){former=null;changed('lost')}
   return false
  }
  if(visit){
   const e=visit.enemy;
   if(e.yielded){detach();changed('gone');return false}
   if(!released&&(a.captured||a.wreck)){
    released=true;visit.release()
   }
   if(released){
    if(!live(e)){visit=null;changed('lost')}
    return false
   }
   const result=visit.update(dt,current===blocker);
   if(result==='away')return true;
   visit=null;
   if(result==='returned')seat.board(hp(e),e);
   changed(result);return false
  }
  if(current!==blocker){current=blocker;seconds=0;done=false}
  if(!blocker||done||!seat.available()||a.captured||a.wreck||a.driverOut||a.stop>0||a.speed>.25||
     !g.world.uptown?.survey||g.mission?.id!=='stairs'||!g.story?.roaming||!g.ai?.isReal||
     !g.player.alive||g.player.pos.distanceToSquared(a.mesh.position)>70**2||
     g.ai.alert!=='calm'||g.city?.life?.alerted||g.city?.occupation?.wanted||g.city?.chapters?.inside||
     g.metro?.active){seconds=0;return false}
  if((seconds+=dt)<5)return false;
  seconds=0;
  visit=start(g,a,blocker,seat.available());
  if(!visit)return false;
  done=true;released=false;seat.leave();
  changed('checking');return true
 }
 return {snapshot,restore,roadblock,get investigator(){return released?null:visit?.enemy},get away(){return away()}}
}
