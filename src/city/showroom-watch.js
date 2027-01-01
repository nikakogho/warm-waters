// Delivery 38. Only the calm watchman's assignment is scripted. Movement,
// hearing, suspicion, combat and surrender all run on the regular street AI.
import {Vector3} from 'three';
import {go} from '../ai/move.js';
import {yawTo} from '../ai/types.js';
import {districtAt} from './occupation.js';

const id='showroom-38-watch',CHECK_SECONDS=30;
export function showroomWatch(g,site,s,cars){
 const {ai,bus,player,city}=g,district=districtAt(site.watch,true);
 // Walk round the car and then the rear edge of the ticket partition.
 const route=[site.watch,site.at(3,-31),site.at(-9,-31),site.check];
 const target=site.fleet.clone();target.y+=1;
 let q,guard,ready=false,siren,poll=0,check=0;
 function stop(){
  siren?.stop?.(.25);siren=null
 }
 function restore(){
  stop();guard=null;ready=false;poll=check=0;
  q=s.watch??={};
  if(!Number.isInteger(q.leg)||q.leg<0||q.leg>3)q.leg=0;
  if(q.inspect&&!Number.isFinite(q.left))q.left=CHECK_SECONDS
 }
 restore();

 function duty(A,e){
  const dest=route[q.leg];
  if(e.path||e.waiting){e.faceYaw=null;return}
  if(e.pos.distanceToSquared(dest)>.85**2){
   go(A,e,dest,1.65);e.faceYaw=null;return
  }
  const next=q.inspect?3:0;
  if(next!==q.leg){q.leg+=Math.sign(next-q.leg);go(A,e,route[q.leg],1.65);e.faceYaw=null;return}
  e.faceYaw=yawTo(e.pos,q.inspect?site.alcove:site.fleet)
 }
 function spawn(){
  const at=q.at,pos=Array.isArray(at)&&at.length===3&&at.every(Number.isFinite)?new Vector3().fromArray(at):site.watch;
  guard=ai.enemies.find(e=>e.id===id)||ai.placePost({id,type:'rifleman',pos,patrol:[],
   yaw:Number.isFinite(q.yaw)?q.yaw:yawTo(site.watch,site.fleet)});
  if(!guard)return;
  guard.duty=duty;guard.home.copy(site.watch);
  if(q.hp>0)guard.health=Math.min(guard.maxHealth,q.hp);
  if(q.yielded&&guard.alive)ai.debug.yields.restorePrisoner(guard,q)
 }
 function remember(e){
  e.pos.toArray(q.at??=[]);q.yaw=e.yaw;q.hp=e.health;
  q.dead=!e.alive&&!e.yielded;q.yielded=!!e.yielded;
  q.tied=!!e.tied;q.asked=!!e.asked;q.released=!!e.released;q.prisonerHurt=!!e.prisonerHurt
 }
 function stream(){
  if(guard&&!ai.enemies.includes(guard))guard=null;
  const free=city.territories?.status(district)?.state==='liberated';
  if(free)q.retired=true;
  if(guard){
   const d=guard.pos.distanceToSquared(player.pos);
   if((d>225**2||q.retired&&d>40**2)&&ai.withdrawPost(guard))guard=null;
   else if(d>225**2&&q.dead&&ai.retirePost?.(guard))guard=null
  }else if(!q.retired&&!q.dead&&player.pos.distanceToSquared(site.watch)<175**2)spawn()
 }
 function inspect(dt){
  ready=false;
  if(s.alarm||s.escaped){q.inspect=false;return}
  if(!s.handover)return;
  if(q.repeat!==(s.repeat||0)){
   q.repeat=s.repeat||0;q.inspect=true;q.left=CHECK_SECONDS
  }
  if(!s.delivered)return;
  if(q.dead||q.yielded||q.retired&&!guard){q.inspect=false;ready=true}
  else if(q.inspect&&guard?.alive&&!guard.held&&guard.state==='post'&&
   guard.pos.distanceToSquared(site.check)<.85**2&&!g.physics.lineOfSight(guard.eye,target)){
   ready=true;
   if((q.left-=dt)<=0){q.inspect=ready=false;q.left=0}
  }
  if(ready&&!s.service){s.service=true;city.requestSave?.()}
 }
 // A pushbutton identifies a fixed location. Only a genuine visual witness
 // can name the car and attach a plate report to the moving player.
 function ring(){
  if(q.rang)return;
  q.rang=s.alarm=true;q.inspect=ready=false;
  if(!q.witness){
   bus.emit('city:fortAlarm',{id,district,pos:site.alarm.clone()});
   if(guard?.alive&&!guard.held&&guard.state==='post')ai.challengePost(id,site.alarm)
  }
  siren=g.audio?.playAt?.('siren',site.alarm);q.sound=10;
  city.requestSave?.()
 }
 function witness(car){
  if(!car||q.witness||s.escaped)return;
  const pos=car.body.pos,who=city.occupation?.witnessTheft(pos);
  if(!who)return;
  q.witness=who;ai.witnessVehicle(who,pos);ring()
 }
 const off=bus.on('city:showroomTheft',({car})=>witness(car));
 function update(dt){
  if(dt<=0||!g.story?.roaming||city.chapters?.running)return;
  if(guard)remember(guard);
  if((poll-=dt)<=0){stream();poll=.45}
  if(s.alarm&&!q.rang)ring();
  if(siren&&(q.sound-=dt)<=0)stop();
  if(!q.witness&&s.stolen&&!s.escaped&&g.vehicles?.mine===cars.fleet&&(check-=dt)<=0){
   witness(cars.fleet);check=.12
  }
  inspect(dt)
 }
 function snapshot(){if(guard)remember(guard)}
 function dispose(){off?.();stop();if(guard?.duty===duty)guard.duty=null}
 return {update,restore,snapshot,dispose,get guard(){return guard},get inspecting(){return !!q.inspect},get ready(){return ready}}
}
