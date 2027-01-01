import {MMC_RED} from '../vehicles/mmc-paint.js';
// The Second Key has its own visit record. Neither vehicle borrows a
// military patrol slot. Only actual theft transfers a car to the garage.
import {Vector3} from 'three';
import {saveCars,restoreCars} from './garage.js';
import {HULL} from '../vehicles/tune.js';
import {keyBody,poseKeyCar,gapAhead,touchKeyCar} from './key-road.js';
import {keyImpacts} from './key-impacts.js';
import {keyModels,keyStaff} from './key-models.js';

const guardId='key-escort-rifleman',spacing=7.6;
const sane=(x,fallback)=>Number.isFinite(x)?x:fallback;
const wheels=(car,dt,limit)=>Math.min(limit,car.speed+dt*2.7);
export function keyCars(g,SITE,s,models=keyModels(g)){
 const {player:p,vehicles:V,city:c,ai}=g,{road}=SITE;
 const sport=keyBody(models.sport,'key-sport'),suv=keyBody(models.suv,'key-escort');
 const fleet={sport,suv},cars=[sport,suv];
 Object.defineProperty(s,'fleet',{value:fleet,configurable:true});
 c.keyTraffic=cars;
 for(const a of cars)g.scene.add(a.mesh);
 let q,guard,stolen,remove,block=0,blocked=0;
 const off=keyImpacts(g,cars,hit);
 const save=()=>c.requestSave?.();
 const near=a=>a.mesh.position.distanceToSquared(p.pos);
 const pose=(a,d)=>poseKeyCar(a,road,d,g.world.groundAt);
 function appear(a){
  if(!a)return;
  const dist=near(a);a.mesh.visible=a.active&&dist<250**2;
  if(a.mesh.visible)a.sync(0,dist,a)
 }
 function staff(){
  if(!fleet.staff){
   fleet.staff=keyBody(models.staff||keyStaff(g),'key-staff');
   cars.push(fleet.staff);g.scene.add(fleet.staff.mesh)
  }
  return fleet.staff
 }
 function remember(){
  if(!guard)return;
  if(guard.yielded||!guard.alive)s.escort='lost';
  q.guard={at:guard.pos.toArray(),yaw:guard.yaw,hp:guard.health,yielded:!!guard.yielded,
   tied:!!guard.tied,asked:!!guard.asked,released:!!guard.released,prisonerHurt:!!guard.prisonerHurt}
 }
 function snapshot(){
  remember();
  if(stolen)q.garage=saveCars([stolen],g.world.uptown?.layoutVersion)[0]
 }
 function deploy(){
  if(guard||!suv.driverOut||s.escort==='lost'&&!q.guard?.yielded||near(suv)>145**2)return;
  const r=q.guard,at=r?.at;
  const pos=Array.isArray(at)&&at.length===3&&at.every(Number.isFinite)?new Vector3().fromArray(at):suv.at(1.58,.15);
  guard=ai.enemies.find(e=>e.id===guardId)||ai.placePost({id:guardId,pos,yaw:sane(r?.yaw,suv.yaw+Math.PI),type:'rifleman',patrol:[]});
  if(!guard)return;
  guard.keyEscort=true;
  if(r?.hp>0)guard.health=Math.min(guard.health,r.hp);
  if(r?.yielded&&guard.alive)ai.debug.yields.restorePrisoner(guard,r)
 }
 function stepOut(phase){
  const point=sport.at(-1.46,0);
  s.phase=phase;s.foot=[point.x,point.z];sport.speed=suv.speed=0;
  if(phase==='visit')s.remaining=45;
  if(s.escort==='ok'){suv.driverOut=q.outside=true;deploy()}
  save()
 }
 function hit(a,amount,by,seat){
  if(!a.active||a.wreck)return;
  if(seat==='son'&&s.phase==='drive'){
   s.phase='dead';s.dead=true;sport.speed=0
  }
  if(seat==='driver'&&a===suv&&!a.driverOut){
   s.escort='lost';a.driverOut=true;a.speed=0
  }
  if(seat==='civilian')g.bus.emit('civilian:hurt',{by});
  const key=a===sport?'hp':a===suv?'escortHp':'staffHp';
  q[key]=Math.max(0,q[key]-amount);
  if(!q[key]){
   a.wreck=true;a.speed=0;a.blast=by;
   if(a===sport){
    s.car='wrecked';
    if(s.phase==='drive'){s.dead=true;s.phase='dead'}
   }
   if(a===suv){
    if(!a.driverOut)s.escort='lost';
    a.driverOut=true
   }
   if(a.departing)g.bus.emit('civilian:hurt',{by})
  }
  if(s.escort==='ok'&&!suv.driverOut){
   suv.speed=0;suv.driverOut=q.outside=true;deploy()
  }
  if(s.phase==='drive'&&a===sport&&q.hp<90)stepOut('yielded');
  save()
 }
 function adopt(){
  const pos=sport.mesh.position.clone();
  stolen=V.adopt({id:sport.id,paint:'sedan',label:'Wedding coupé',taken:true,color:MMC_RED,pos,yaw:sport.yaw+Math.PI});
  stolen.health=HULL.health*q.hp/150;
  if(q.garage)restoreCars([stolen],[q.garage],g.world.bounds,g.world.uptown);
  sport.active=sport.mesh.visible=false
 }
 function doors(){
  remove?.();
  if(!V?.adopt)return;
  const eligible=()=>sport.active&&s.car==='ok'&&!s.outcome&&s.phase!=='drive'&&
   g.state==='playing'&&g.story.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active&&
   !V.mine&&p.alive&&p.mode==='walk'&&!p.carrying&&p.grounded&&p.pos.distanceToSquared(sport.door)<2.05**2;
  remove=p.addInteractable({kind:'vehicle',id:'take-key-sport',pos:sport.door,radius:2.05,once:false,hold:1.3,
   text:'Steal wedding car · Driver loses the hire',enabled:eligible,onUse(){
    if(!eligible())return;
    s.car='stolen';adopt();V.driver.enter(stolen);save()
   }})
 }
 function restore(){
  q=s.cars;guard=null;stolen=null;blocked=block=0;
  q.distance=sane(q.distance,road.length-42);
  q.escortDistance=sane(q.escortDistance,q.distance-spacing);
  // Park ahead of the damaged saloon and escort so the replacement can
  // pull away without having to drive through either of them.
  q.staffDistance=sane(q.staffDistance,6.5);
  q.hp=s.car==='wrecked'?0:sane(q.hp,150);
  q.staffHp=sane(q.staffHp,150);q.escortHp=sane(q.escortHp,185);
  sport.active=s.car!=='stolen'&&!(s.outcome==='keys'&&q.left);
  suv.active=true;suv.driverOut=!!q.outside||s.escort==='lost';
  sport.wreck=!q.hp;suv.wreck=!q.escortHp;
  if(s.outcome==='staff')staff();
  if(fleet.staff){fleet.staff.active=s.outcome==='staff'&&!q.left;fleet.staff.wreck=!q.staffHp;fleet.staff.ready=false}
  pose(sport,q.distance);pose(suv,q.escortDistance);
  if(fleet.staff)pose(fleet.staff,q.staffDistance);
  for(const a of cars){a.speed=0;a.blast=null;a.boarded=false;a.departing=!!q.departed&&a===(s.outcome==='staff'?fleet.staff:sport);appear(a)}
  if(s.car==='stolen')adopt();
  doors()
 }
 function drive(dt){
  const paired=s.escort==='ok'&&!suv.driverOut&&!suv.wreck;
  sport.paired=suv.paired=paired;
  const first=gapAhead(g,sport,cars),tail=paired?gapAhead(g,suv,cars):null;
  const distance=road.length-q.distance;
  const gap=Math.min(first.gap,tail?.gap??Infinity);
  const room=Math.min(distance,gap);
  const v=wheels(sport,dt,Math.min(7.5,Math.sqrt(8*room),room/dt));
  sport.speed=v;q.distance+=v*dt;pose(sport,q.distance);
  if(paired){suv.speed=v;q.escortDistance=q.distance-spacing;pose(suv,q.escortDistance)}
  const armed=!g.weapons.holstered&&p.mode==='walk'&&!p.binoculars&&near(sport)<13**2;
  block=v<.15&&first.own&&armed?block+dt:0;
  blocked=v<.15?blocked+dt:0;
  if(block>=4){stepOut('yielded');return}
  if(road.length-q.distance<.01||blocked>12){
   // A stationary roadblock makes him continue to the desk on foot.
   if(road.length-q.distance<.01)q.distance=0;
   stepOut('visit')
  }
 }
 function depart(dt){
  const staffRide=s.outcome==='staff',a=staffRide?staff():sport;
  if(a.wreck||q.left)return;
  if(staffRide)a.active=true;
  if(!a.active)return;
  const k=staffRide?'staffDistance':'distance';
  if(staffRide&&!a.ready){pose(a,q[k]);a.ready=true}
  if(!q.departed&&!a.boarded)return;
  if(!q.departed){q.departed=true;q.departureAt=q[k];save()}
  a.departing=true;sport.paired=suv.paired=false;
  const {gap}=gapAhead(g,a,cars);
  a.speed=wheels(a,dt,Math.min(7.2,Math.sqrt(gap*8),gap/dt));
  q[k]+=a.speed*dt;pose(a,q[k]);
  if(q[k]-q.departureAt>35&&near(a)>65**2&&!g.physics.lineOfSight(p.eye(),a.at(0,0,1))){
   q.left=true;a.active=a.mesh.visible=false;save()
  }
 }
 function update(dt,suspended=false){
  if(!(dt>0))return;
  // A live, culled car still owns its place in traffic. A frozen one
  // cannot advance and would hold the avenue until the player returned.
  c.keyTraffic=suspended?null:cars;
  if(s.phase==='drive'&&s.car==='ok'){
   if(!guard&&q.outside&&!q.guard&&s.escort==='ok')q.outside=suv.driverOut=false;
   if(guard&&guard.alive&&!guard.yielded&&guard.pos.distanceToSquared(suv.door)<4&&ai.withdrawPost(guard)){
    q.guard=guard=null;q.outside=suv.driverOut=false
   }
   drive(dt)
  }else{
   if(!sport.departing)sport.speed=0;
   suv.speed=0;blocked=block=0;
   if(s.outcome==='keys'||s.outcome==='staff')depart(dt)
  }
  if(guard&&!ai.enemies.includes(guard))guard=null;
  if(!guard)deploy();
  if(guard&&s.escort==='ok'&&(guard.yielded||!guard.alive)){remember();save()}
  for(const a of cars){
   if(!a.active)continue;
   if(a.blast){
    const by=a.blast;a.blast=null;g.weapons.explode?.(a.at(0,0,.8),3.5,105,by)
   }
   const d=near(a);a.mesh.visible=d<250**2;
   if(!a.mesh.visible)continue;
   a.sync(dt,d,a);
   if(d<12**2)touchKeyCar(g,a,(car,damage)=>hit(car,damage,'player'))
  }
 }
 const reset=g.bus.on('reset',doors);
 function dispose(){
  remove?.();reset();off();
  if(c.keyTraffic===cars)delete c.keyTraffic;
  for(const a of cars){a.mesh.removeFromParent();a.dispose?.()}
 }
 restore();
 return {update,restore,snapshot,dispose}
}
