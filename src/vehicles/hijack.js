// Taking cars that belong to somebody. City system: installHijack(g), listed in src/city/systems.js.
// The owner's rules (2026-12-29): an empty civilian car is free to take in an occupied district and costs reputation in a
// liberated one; a car with its driver inside can be taken anywhere, and costs a lot. The driver is pulled out, never hurt, and runs.
import {mmcPaint} from './mmc-paint.js';
import {streetName,streetStyle} from './modern.js';
import {Vector3} from 'three';
import {HULL,THEFT} from './tune.js';
import {districtAt} from '../city/occupation.js';
import {boulevardCircuit} from '../city/survey-life.js';
import {saveCars,restoreCars} from '../city/garage.js';
import {armyRide} from '../city/military-ride.js';
import {installParked,parkedColor} from '../city/parked-cars.js';

const civilian=['sedan','compact','taxi','bus'];
// traffic car -> what the player drives; colours as in src/city/life.js
export const STREET={
 'local-Kostava':['sedan',mmcPaint(1),'Sport coup\u00e9'],
 'local-Kirile Ukleba':['sedan',0x95b7c9,'4x4'],
 saloon:['sedan',0x596c75,'Saloon'],taxi:['taxi',0xded7bc,'Taxi'],compact:['compact',0x8b4341,'Hatchback']};
const prefix='street-';
// convoy vehicle -> what the player drives once its crew is gone, see military.js; where its door is, in its own axes (+Z ahead)
export const CAPTURE={'boulevard-truck':['shuttle','Army truck',[1.85,0,1.35]],'boulevard-apc':['apc','Carrier',[1.9,0,1.1]]};
const seizedPrefix='seized-';

export function price({occupied,liberated}){return occupied?THEFT.driver:liberated?THEFT.empty:0}

// A place on the circuit for the next car: far from the player, with room around it.
export function refill(pts,player,cars,{hidden=THEFT.hidden,room=THEFT.room}={}){
 let best=-1,most=room;
 for(let i=0;i<pts.length;i+=4){
  const p=pts[i];
  if(Math.hypot(p.x-player.x,p.z-player.z)<hidden)continue;
  let gap=1e9;
  for(const c of cars)gap=Math.min(gap,Math.hypot(p.x-c.x,p.z-c.z));
  if(gap>most){most=gap;best=i}
 }
 return best
}

export function installHijack(g){
 const S=g.vehicles,P=g.player,city=()=>g.city,survey=!!g.world.uptown?.survey;
 if(!S?.adopt)return {};
 const V=()=>new Vector3(),a=V(),b=V(),doors=new Map();
 let road=null,pull=null,runner=null,saved;
 const traffic=()=>survey?(city()?.life?.traffic||[]).filter(t=>STREET[t.id]):[];
 const liberated=pos=>!!city()?.territories?.liberated(districtAt(pos,survey));
 const book=()=>city()?.progression;

 // ---- empty cars parked in the street
 const own=k=>k.m.taken||k.m.showroomLocked&&(armyRide(k.id)||!k.m.showroomLocked())||!civilian.includes(k.m.paint)||book()?.claimed('theft:'+k.id)||
  city()?.shops?.snapshot?.()?.titles?.includes(k.id);
 function charge(key,cost,label){
  const w=book();if(!w)return 0;
  const before=w.rep;
  if(!w.award(key,cost?{repCost:cost}:{}))return 0;
  const lost=before-w.rep;
  if(cost)g.ui?.toast?.(label+(lost?' · Reputation -'+lost:''),'warn');
  // a carjacking is saved together with the car, once he has it
  if(!key.startsWith('carjack:'))city().requestSave?.();
  return lost
 }
 // shown on the door before he decides
 S.theft=k=>own(k)?null:{cost:price({liberated:liberated(k.body.pos)})};
 g.bus.on('vehicle:enter',({id})=>{
  const k=S.cars.find(c=>c.id===id);
  if(!k||own(k))return;
  const cost=price({liberated:liberated(k.body.pos)}),district=districtAt(k.body.pos,survey);
  const lost=charge('theft:'+id,cost,'Stolen from a free district');
  g.bus.emit('vehicle:stolen',{id,driver:false,district,cost,lost,pos:k.body.pos.clone()})
 });

 // ---- cars in traffic, with somebody at the wheel
 const door=t=>{let p=doors.get(t);if(!p)doors.set(t,p=V());return t.mesh.localToWorld(p.set(1.32,0,-.1))};
 const old=t=>S.cars.find(k=>k.id===prefix+t.id);
 function ready(t){
  if(pull||t.wreck||t.health<t.max*.3||t.speed>THEFT.slow||P.mode!=='walk'||P.carrying||P.handsBusy)return false;
  const k=old(t); // the last one of this kind must be out of sight before it is replaced
  return !k||k!==S.mine&&k.body.pos.distanceToSquared(P.pos)>THEFT.apart**2
 }
 function offer(){
  for(const t of traffic())P.addInteractable?.({kind:'vehicle',id:prefix+t.id,pos:door(t),radius:2.3,once:false,hold:THEFT.pull,
   text:'Drag the driver out · reputation -'+THEFT.driver,enabled:()=>ready(t),onUse:()=>drag(t)})
 }
 function drag(t){
  if(!ready(t))return false;
  const at=t.mesh.position.clone(),district=districtAt(at,survey);
  pull={t,left:THEFT.board};t.stop=Math.max(t.stop,THEFT.board+.3);
  eject(t);if(t.cabin)t.cabin.out=true; // the seat is empty, see occupant.js
  let n=1;while(book()?.claimed('carjack:'+t.id+':'+n))n++;
  const lost=charge('carjack:'+t.id+':'+n,THEFT.driver,'You dragged a driver out of the car');
  g.ai.noise?.(at.clone(),THEFT.noise,'shout');
  g.bus.emit('vehicle:stolen',{id:prefix+t.id,driver:true,district,cost:THEFT.driver,lost,pos:at});
  return true
 }
 function take(t){
  road??=boulevardCircuit(g.world);const lane=t.road||road; // some cars have a route of their own
  const m=t.mesh,[paint,color,label]=STREET[t.id],id=prefix+t.id;
  const pos=m.position.clone(),yaw=Math.atan2(-t.dir.x,-t.dir.z),part=t.health/t.max;
  // The same slot of the traffic comes back as another car, out of sight.
  const others=[...city().life.traffic.filter(o=>o!==t).map(o=>o.mesh.position),...S.cars.map(k=>k.body.pos)];
  const i=refill(lane.pts,P.pos,others);
  if(i<0)return null;
  t.s=i*lane.step;t.shift=0;t.stop=0;t.speed=0;t.health=t.max;t.fire=0;const blind=t.blind||0;t.blind=0;
  m.visible=false;m.position.copy(lane.pts[i]);m.material.color?.setScalar(1);
  const k=adoptStreet({id,paint,color,label,taken:true,pos,yaw},streetStyle(id));
  k.health=HULL.health*part;k.blind=blind;
  // The slot is recycled only after a successful adoption. A failed pull
  // must leave the old car and its registration intact.
  g.bus.emit('vehicle:replaced',{id});
  return k
 }

 // ---- the convoy's own vehicles, after the crew is gone. The city decides which may be taken (eligible) and
 // clears the slot on vehicle:seized; nothing here changes the traffic record.
 const seized=id=>S.cars.find(k=>k.id===seizedPrefix+id)||null;
 const convoy=()=>survey?(city()?.life?.traffic||[]).filter(t=>CAPTURE[t.id]):[];
 const intact=t=>!t.wreck&&!!t.driverOut&&!!t.crew?.empty&&Math.abs(t.speed)<=.2&&t.health>=t.max*.3;
 const seizable=t=>!!t&&!!CAPTURE[t.id]&&intact(t)&&!seized(t.id);
 const patrol=t=>t?.extra&&(t.army==='apc'?CAPTURE['boulevard-apc']:t.army==='truck'?CAPTURE['boulevard-truck']:null);
 const previous=()=>S.cars.find(k=>k.m.temporary);
 function replaceable(k){
  return !k||k!==S.mine&&!k.burning&&k.body.pos.distanceToSquared(P.pos)>THEFT.apart**2&&
   !!city()?.armyDay?.unseen?.(k.body.pos,5,Infinity)
 }
 const temporary=t=>!!(survey&&patrol(t)&&intact(t)&&city()?.life?.capture?.temporary?.(t)&&replaceable(previous()));
 const onFoot=()=>P.mode==='walk'&&!P.carrying&&!P.handsBusy&&!S.mine&&!pull;
 function seizeTemporary(t){
  if(!onFoot()||!temporary(t))return null;
  const [kind,label]=patrol(t),m=t.mesh,pos=m.position.clone();
  m.updateWorldMatrix(true,false);
  const ahead=a.set(0,0,1).transformDirection(m.matrixWorld);
  // Stage the swap outside the live list. The old ride remains intact
  // until the convoy accepts the transfer, even for same-kind replacements.
  const old=previous(),index=old?S.cars.indexOf(old):-1;
  if(old)S.cars.splice(index,1);
  const k=S.adopt({id:'patrol-ride-'+kind,paint:kind,label:'temporary '+label.toLowerCase()+' · until reload',
   taken:true,temporary:true,pos,yaw:Math.atan2(-ahead.x,-ahead.z)});
  if(!k){if(old)S.cars.splice(index,0,old);return null}
  k.health=HULL.health*Math.min(1,t.health/t.max);k.blind=t.blind||0;
  // Retire the source and report witnesses before the driver takes over.
  if(!city().life.capture.takeTemporary(t,k)){scrap(k);if(old)S.cars.splice(index,0,old);return null}
  if(old){S.cars.push(old);scrap(old)}
  return k
 }
 const patrolDoors=[];
 function offerPatrol(){
  for(const d of patrolDoors)d.remove?.();
  patrolDoors.length=0;
  if(!survey)return;
  for(const t of city()?.life?.traffic||[]){
   const spec=patrol(t);if(!spec)continue;
   const pos=V(),remove=P.addInteractable?.({kind:'vehicle',id:'take-'+t.id,pos,radius:2.6,once:false,hold:THEFT.pull,
    text:'Temporary '+spec[1].toLowerCase()+' · until reload',
    enabled:()=>onFoot()&&temporary(t),
    onUse:()=>{const k=seizeTemporary(t);return k?S.driver.enter(k):false}});
   patrolDoors.push({t,pos,remove})
  }
 }
 function seize(t){
  if(!seizable(t)||!H.eligible(t))return null;
  const [kind,label]=CAPTURE[t.id],m=t.mesh,pos=m.position.clone();m.updateWorldMatrix(true,false);
  const ahead=a.set(0,0,1).transformDirection(m.matrixWorld);
  const k=S.adopt({id:seizedPrefix+t.id,paint:kind,label,taken:true,pos,yaw:Math.atan2(-ahead.x,-ahead.z)});
  k.health=HULL.health*Math.min(1,t.health/t.max);k.blind=t.blind||0;
  g.bus.emit('vehicle:seized',{id:k.id,from:t.id,kind,pos,car:k});
  city().requestSave?.();
  return k
 }
 function offerConvoy(){
  for(const t of convoy()){
   const at=V();doors.set(t,at);
   P.addInteractable?.({kind:'vehicle',id:seizedPrefix+t.id,pos:at,radius:2.6,once:false,hold:THEFT.pull,text:'Take the '+CAPTURE[t.id][1].toLowerCase(),
    enabled:()=>onFoot()&&seizable(t)&&H.eligible(t),
    onUse:()=>{if(!onFoot())return false;const k=seize(t);if(k)S.driver.enter(k);return !!k}})
  }
 }

 // ---- the driver, once he is out
 function eject(t){
  // the one from the wheel, see DRIVERS in occupant.js; only ever one actor for all cars
  const who=t.cabin?.who??t.i%6;
  if(runner&&runner.who!==who){runner.actor.dispose?.();runner=null}
  runner??={who,actor:g.actors.spawn('civilian',{variant:who}),dir:V(),t:0,think:0};
  const r=runner,root=r.actor.root;
  r.actor.setWeaponVisible?.(false);r.actor.rig?.resetStride?.();
  a.set(1.75,0,-.35);t.mesh.localToWorld(a);
  root.position.set(a.x,g.world.groundAt(a.x,a.z),a.z);root.visible=true;
  r.dir.copy(a).sub(t.mesh.position).setY(0).normalize();r.t=0;r.think=THEFT.daze;
  root.rotation.y=Math.atan2(-r.dir.x,-r.dir.z);
  r.actor.play('panic');r.actor.setMove(0)
 }
 // off the road and away from him, round walls and cars
 function heading(r){
  const p=r.actor.root.position,far=g.world.uptown.distance;
  let best=-1e9;
  for(let i=0;i<12;i++){
   const w=i/12*Math.PI*2,dx=Math.sin(w),dz=Math.cos(w);
   let v=(p.x-P.pos.x)*dx+(p.z-P.pos.z)*dz>0?1.5:0;
   v+=dx*r.dir.x+dz*r.dir.z;
   if(far)v+=Math.max(-3,Math.min(3,far(p.x+dx*5,p.z+dz*5)-far(p.x,p.z)))*.7;
   a.set(p.x,p.y+.9,p.z);b.set(dx,0,dz);
   const hit=g.physics.raycast(a,b,6);if(hit)v-=(6-hit.distance)*1.2;
   if(Math.abs(g.world.groundAt(p.x+dx*2,p.z+dz*2)-p.y)>.8)v-=8;
   for(const k of S.cars)if(S.inside(a.set(p.x+dx*1.6,p.y+.6,p.z+dz*1.6),k,.4))v-=8;
   for(const o of city().life.traffic)if(Math.hypot(o.mesh.position.x-p.x-dx*2.5,o.mesh.position.z-p.z-dz*2.5)<2.6)v-=5;
   if(v>best){best=v;r.next=[dx,dz]}
  }
  r.dir.set(r.next[0],0,r.next[1])
 }
 function flee(dt){
  const r=runner,root=r?.actor.root;
  if(!root?.visible)return;
  r.t+=dt;
  if(r.t<THEFT.daze)return;
  if((r.think-=dt)<=0){r.think=.45;heading(r)}
  const p=root.position,d=root.rotation.y,want=Math.atan2(-r.dir.x,-r.dir.z),turn=Math.atan2(Math.sin(want-d),Math.cos(want-d));
  root.rotation.y+=Math.max(-7*dt,Math.min(7*dt,turn));
  a.set(p.x,p.y+.9,p.z);
  const go=g.physics.raycast(a,r.dir,.6)?0:THEFT.run;
  p.x+=r.dir.x*go*dt;p.z+=r.dir.z*go*dt;p.y=g.world.groundAt(p.x,p.z);
  r.actor.setMove(go);
  const gone=p.distanceToSquared(P.pos);
  if(gone>THEFT.gone**2||r.t>40&&gone>20**2)root.visible=false
 }

 // ---- the row at the kerb, see src/city/parked-cars.js: one door that follows him along it
 const kerb=survey?installParked(g):null,handle=V();let beside=null;
 const fromRow=id=>typeof id==='string'?kerb?.row.find(q=>q.id===id):null;
 const parkedStyle=id=>typeof kerb?.style==='function'?kerb.style(id):streetStyle(id);
 const free=()=>price({liberated:liberated(beside)});
 function offerRow(){
  if(kerb?.row.length)P.addInteractable?.({kind:'vehicle',id:'kerb',pos:handle,radius:2.3,once:false,text:'Steal Saloon',onUse:()=>borrow(beside),
   enabled(){if(!beside||pull||P.mode!=='walk'||P.carrying||P.handsBusy)return false;const cost=free();this.text='Steal '+streetName(beside.id,parkedStyle(beside.id))+(cost?' · reputation -'+cost:'');return true}})
 }
 // Unmarked saves predate modern traffic. Restore those saloons as classics.
 function adoptStreet(m,style){
  if(m.paint==='sedan'){
   m.streetBody=['executive','suv','van','exotic','offroader','coupe','estate','crossover'].includes(style)?style:'classic';
   if(m.streetBody==='van')m.paint='truck';
   m.label=streetName(m.id,m.streetBody);
   // A same-slot reload normally reuses the body. Rebuild only across styles.
   const old=S.cars.find(k=>k.id===m.id);
   if(old&&(old.m.streetBody||'classic')!==m.streetBody)scrap(old)
  }
  // scrap() restores the parked collider. Hide it before adopt samples
  // the road height or the new chassis lands on its own roof.
  if(fromRow(m.id))kerb.visible(m.id,false);
  return S.adopt(m)
 }
 const adoptRow=(q,style=parkedStyle(q.id))=>{
  return adoptStreet({id:q.id,paint:'sedan',color:parkedColor(q,style),taken:true,pos:V().set(q.x,q.y,q.z),yaw:q.yaw+Math.PI},style);
 };
 function borrow(q){
  if(!q||kerb.gone.has(q.id))return false;
  // three of them at most: the one he left furthest behind is parked again
  const old=S.cars.filter(k=>fromRow(k.id)&&k!==S.mine&&k.body.pos.distanceToSquared(P.pos)>THEFT.apart**2).sort((c,d)=>d.body.pos.distanceToSquared(P.pos)-c.body.pos.distanceToSquared(P.pos));
  if(S.cars.filter(k=>fromRow(k.id)).length>=3&&old[0])scrap(old[0]);
  const cost=free(),pos=V().set(q.x,q.y,q.z),district=districtAt(pos,survey);
  const lost=charge('theft:'+q.id,cost,'Stolen from a free district'),k=adoptRow(q);
  g.bus.emit('vehicle:stolen',{id:q.id,driver:false,district,cost,lost,pos});city()?.requestSave?.();
  S.driver.enter(k);return true
 }
 // ---- parked occupation BTR-80 Armored Carriers & Army Trucks at kerbs and checkpoints (army-presence.js)
 const armyHandle=V();let besideArmy=null;
 const armyVehicles=()=>city()?.army?.vehicles||[];
 const fromArmy=id=>typeof id==='string'?armyVehicles().find(q=>q.id===id):null;
 function offerParkedArmy(){
  if(!survey)return;
  P.addInteractable?.({
   kind:'vehicle',id:'parked-army',pos:armyHandle,radius:3.0,once:false,
   text:'Steal Armored Carrier',
   enabled(){
    if(!besideArmy||!onFoot())return false;
    this.text=besideArmy.kind==='apc'?'Steal Armored Carrier':'Steal Army Truck';
    return true
   },
   onUse:()=>stealParkedArmy(besideArmy)
  })
 }
 function adoptParkedArmy(q){
  city()?.army?.claimVehicle?.(q.id);
  const paint=q.kind==='apc'?'apc':'shuttle';
  const label=q.kind==='apc'?'Armored Carrier':'Army Truck';
  return S.adopt({id:q.id,paint,label,taken:true,pos:V().set(q.x,q.y,q.z),yaw:q.yaw+Math.PI})
 }
 function stealParkedArmy(q){
  if(!q||q.free||q.claimed||!onFoot())return false;
  // Cap stolen parked army hulls to 2 at once; recycle the furthest abandoned one if needed
  const old=S.cars.filter(k=>fromArmy(k.id)&&k!==S.mine&&k.body.pos.distanceToSquared(P.pos)>THEFT.apart**2)
   .sort((c,d)=>d.body.pos.distanceToSquared(P.pos)-c.body.pos.distanceToSquared(P.pos));
  if(S.cars.filter(k=>fromArmy(k.id)).length>=2&&old[0])scrap(old[0]);
  const pos=V().set(q.x,q.y,q.z),district=districtAt(pos,survey);
  const k=adoptParkedArmy(q);
  if(!k)return false;
  g.ai?.noise?.(pos.clone(),26,'engine');
  g.ui?.toast?.(`Stole occupation ${q.kind==='apc'?'BTR-80 Armored Carrier':'Army Truck'}!`,'good');
  g.bus.emit('vehicle:stolen',{id:q.id,driver:false,army:true,kind:q.kind,district,cost:0,lost:0,pos});
  city()?.requestSave?.();
  S.driver.enter(k);
  return true
 }
 function scrap(k){
  for(const remove of k.doorOffers||[])remove?.();
  if(k.m.temporary&&S.releaseTemporary)S.releaseTemporary(k);
  else if(S.driver.car===k)S.driver.leave?.({force:true});
  k.wreck=true; // its door no longer answers
  k.view.root.removeFromParent();S.cars.splice(S.cars.indexOf(k),1);
  if(fromRow(k.id))kerb.visible(k.id,true);
  if(fromArmy(k.id))city()?.army?.releaseVehicle?.(k.id)
 }
 // nothing stands inside a car of his that was saved, or left, at the kerb
 function makeRoom(){for(const q of kerb?.row||[])kerb.visible(q.id,!S.cars.some(k=>k.id===q.id||Math.hypot(k.body.pos.x-q.x,k.body.pos.z-q.z)<4.4&&Math.abs(k.body.pos.y-q.y)<4))}

 // ---- saved with the other city systems, because the garage only knows its own list
 const taken=()=>S.cars.filter(k=>k.m.taken&&!k.m.temporary);
 function forget(s){
  const keep=new Set(s?.survey===survey&&Array.isArray(s.cars)?s.cars.map(v=>v?.id):[]);
  for(const k of taken())if(!keep.has(k.id))scrap(k)
 }
 function recall(s){
  if(!s||s.survey!==survey||!Array.isArray(s.cars))return;
  for(const v of s.cars){
   const q=fromRow(v?.id);
   if(q){if(Array.isArray(v.at)&&v.at.length===3&&v.at.every(Number.isFinite))adoptRow(q,v.streetBody??'classic');continue}
   const aq=fromArmy(v?.id);
   if(aq){if(Array.isArray(v.at)&&v.at.length===3&&v.at.every(Number.isFinite))adoptParkedArmy(aq);continue}
   const army=typeof v?.id==='string'&&v.id.startsWith(seizedPrefix),id=typeof v?.id==='string'?v.id.slice(v.id.startsWith(prefix)?prefix.length:army?seizedPrefix.length:1e9):'';
   if(!Object.hasOwn(army?CAPTURE:STREET,id)||!Array.isArray(v.at)||v.at.length!==3||!v.at.every(Number.isFinite))continue;
   if(!g.world.bounds?.containsPoint(a.fromArray(v.at))&&g.world.bounds)continue;
   const [paint,color,label]=army?[CAPTURE[id][0],undefined,CAPTURE[id][1]]:STREET[id];
   adoptStreet({id:v.id,paint,color,label,taken:true,pos:a.clone(),yaw:0},v.streetBody)
  }
  restoreCars(taken(),s.cars,g.world.bounds)
 }
 g.bus.on('reset',()=>{
  if(pull?.t.cabin)pull.t.cabin.out=false;pull=null;if(runner)runner.actor.root.visible=false;
  // a loaded game replaces what was taken; an ordinary reset keeps it
  if(saved!==undefined){const s=saved;saved=undefined;forget(s);if(s)recall(s)}
  offer();offerConvoy();offerPatrol();offerRow();offerParkedArmy();makeRoom()
 });
 const H={
  // set by the city: (traffic record) => may this one be taken now
  eligible:()=>false,seizable,seize,seized,temporary,seizeTemporary,
  // a point on the ground outside the driver's door, for a record of the convoy
  door(t,out=V()){const [x,y,z]=(CAPTURE[t.id]||patrol(t))[2];t.mesh.updateWorldMatrix(true,false);return t.mesh.localToWorld(out.set(x,y,z))},
  nearestDoor(t,out=V()){
   H.door(t,out);
   // Traffic models face +Z. Mirror only the lateral offset in local space.
   if(t.mesh.worldToLocal(b.copy(P.pos)).x<0){
    const [x,y,z]=(CAPTURE[t.id]||patrol(t))[2];
    t.mesh.localToWorld(out.set(-x,y,z))
   }
   return out
  },
  get patrolInUse(){return !replaceable(previous())},
  drag,ready,offer,kerb,borrow,fromArmy,stealParkedArmy,get runner(){return runner},
  update(dt){
   kerb?.update();
   if(!(dt>0)||g.state!=='playing')return;
   if(kerb){
    beside=P.mode==='walk'?kerb.near(P.pos,3.4):null;
    // the driver's door is on its left; from the pavement he reaches in on the other side
    if(beside){const c=Math.cos(beside.yaw),n=Math.sin(beside.yaw),s=(P.pos.x-beside.x)*c-(P.pos.z-beside.z)*n>0?1:-1;handle.set(beside.x+c*s*1.15,beside.y,beside.z-n*s*1.15)}
   }
   // Track nearest occupied parked BTR-80 Carrier or Army Truck so player can board & drive it directly!
   besideArmy=null;
   if(survey&&onFoot()){
    let bestD2=5.4*5.4;
    for(const q of armyVehicles()){
     if(q.free||q.claimed)continue;
     if(q.shown?.length&&!q.shown.some(m=>m.visible))continue;
     const d2=(q.x-P.pos.x)**2+(q.z-P.pos.z)**2;
     if(d2<bestD2&&Math.abs(q.y-P.pos.y)<3.5){bestD2=d2;besideArmy=q}
    }
    if(besideArmy){
     const c=Math.cos(besideArmy.yaw),n=Math.sin(besideArmy.yaw);
     const side=(P.pos.x-besideArmy.x)*c-(P.pos.z-besideArmy.z)*n>=0?1:-1;
     const lat=besideArmy.kind==='apc'?1.9:1.75,fwd=besideArmy.kind==='apc'?1.1:1.35;
     armyHandle.set(besideArmy.x+c*side*lat+n*fwd,besideArmy.y,besideArmy.z-n*side*lat+c*fwd)
    }
   }
   for(const {t,pos} of patrolDoors)if(t.driverOut&&!t.away&&!t.captured)H.nearestDoor(t,pos);
   for(const t of convoy())if(t.driverOut&&doors.has(t))H.nearestDoor(t,doors.get(t));
   for(const t of traffic()){
    const p=door(t);
    // a driver waits for somebody standing at his door
    if(!t.wreck&&t.speed<THEFT.slow&&P.mode==='walk'&&P.pos.distanceToSquared(p)<THEFT.wait**2)t.stop=Math.max(t.stop,.35)
   }
   if(pull&&(pull.left-=dt)<=0){
    const {t}=pull,near=P.alive&&P.pos.distanceToSquared(door(t))<4.5**2;pull=null;
    const k=t.wreck?null:take(t);if(t.cabin){t.cabin.out=false;if(k)t.cabin.change?.(t.cabin.who+3)} // another car, another driver
    city()?.requestSave?.();
    if(k&&near)S.driver.enter(k)
   }
   flee(dt)
  },
  snapshot(){
   const list=taken();if(!list.length)return null;
   const cars=saveCars(list);
   for(const [i,k] of list.entries())if(k.m.streetBody)cars[i].streetBody=k.m.streetBody;
   return {survey,cars}
  },
  // before the first reset of a loaded game
  restore(s){
   for(const k of S.cars.filter(k=>k.m.temporary))scrap(k);
   saved=s||null
  }
 };
 return H
}
