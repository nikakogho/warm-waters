import {temporaryRide} from './military-ride.js';
import {RAM} from '../vehicles/tune.js';
import {clearSight} from './street-sight.js';
// The watch desk only receives confirmed reports. Heat lives through a district
// crossing, while a cooling search stays centred on the last reported position.
import {Vector3} from 'three';
import {installPapers} from './papers.js';
import {installPlateWatch} from './plate-watch.js';
import {installInspection} from './inspection.js';
const bands=['Quiet','Notice','Search','Pursuit','Manhunt','Lockdown'];
const districts=['baths','stairs','liberty','rustaveli','vera','mast'];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function districtAt({x,z},survey=false){
 if(z>=-180)return x< -205?'stairs':'baths';
 if(survey){
  if(x< -1050&&z> -940)return 'mast';
  if(z> -390)return 'stairs';
  return z< -1710?'vera':z< -755?'rustaveli':'liberty'
 }
 if(x< -408)return 'mast';
 return z< -460?'vera':z< -310?'rustaveli':'liberty'
}
function display(){
 const root=globalThis.document?.getElementById('ui');
 if(!root)return ()=>{};
 const panel=document.createElement('aside');panel.id='city-watch';
 panel.style.cssText='position:absolute;right:1.6rem;top:2vh;max-width:21%;pointer-events:none;padding:8px 12px;color:#ffdcab;background:#18191ce6;border-left:3px solid #d58548;letter-spacing:.04em;font:600 clamp(12px,1vw,18px) system-ui';
 panel.hidden=true;root.append(panel);
 let previous='';
 return (level,mode)=>{
  const hide=(!level&&!mode)||root.classList.contains('map-open')||root.classList.contains('menu-open');
  if(panel.hidden!==hide)panel.hidden=hide;
  if(hide)return;
  const text=!level?mode:'▰'.repeat(level)+'▱'.repeat(5-level)+'   '+bands[level]+'  ·  '+mode;
  if(previous!==text)panel.textContent=previous=text
 }
}
export function installOccupation(g){
 const {player:p,bus,ai}=g,show=display(),report=new Vector3(),eye=new Vector3();
 const survey=!!g.world.uptown?.survey;
 const pressure=Object.fromEntries(districts.map(k=>[k,0]));
 let points=0,time=0,last=-60,check=0,hit=-60,seen=-60,tracked='',plateTime=0,cameraOff=survey;
 let dispatch=0,waves=0,next=0,previous=0,readAt=-60;
 // A truck hit on the avenue can divert the first response to its crew.
 // It uses a normal reinforcement slot and shares the camera's reserve.
 let unloading=null;
 const level=()=>Math.ceil(points/20);
 // Only the post-Stairs city can draw from rotating reserves. The scripted
 // garrison counts, relief orders and fixed response to reports stay intact.
 const roaming=()=>g.mission.id==='stairs'&&!!g.story?.roaming;
 const occupied=id=>roaming()&&g.city.territories?.status?.(id).state==='occupied';
 const influence=id=>clamp(Number(g.city?.progression?.influence?.[id])||0,0,100);
 function file(pos,amount,identified=false,vehicle=g.vehicles?.mine){
  if(!pos||g.state!=='playing'||!p.alive)return;
  const id=districtAt(pos,survey),newIncident=time-last>=6;
  if(newIncident)pressure[id]=Math.min(3,pressure[id]+1);
  points=clamp(points+(amount+(newIncident?(pressure[id]-1)*3:0))*(1-influence(id)*.002),0,100);
  report.copy(pos);last=time;
  if(identified&&vehicle){
   tracked=vehicle.id;plateTime=120
  }
 }
 const papers=installPapers(g),plateWatch=installPlateWatch(g);
 const inspection=installInspection(g,file,papers,plateWatch.decision);
 let inspectionText='';
 bus.on('state',({state})=>{if(state!=='playing')show(0)});
 bus.on('ai:sighting',({target,enemyId,source})=>{
  if(source==='vehicle-local')return;
  // A yard witness must get a call through the local alarm first.
  if(enemyId?.startsWith?.('line-watch-')||enemyId?.startsWith?.('departure-')||enemyId?.startsWith?.('relay6-')||enemyId?.startsWith?.('clinic-')||enemyId?.startsWith?.('pump-')||enemyId?.startsWith?.('base-')||enemyId?.startsWith?.('prison-')||enemyId?.startsWith?.('fort-')||enemyId?.startsWith?.('mast-'))return;
  if(!Array.isArray(target))return;
  file(eye.fromArray(target),time-seen>3?18:4,true);seen=time
 });
 // An alarm in a base or prison brings a patrol from the street besides the garrison (owner, 2026-12-31). It needs the time of a call.
 let called=null;
 const CALL=8;
 bus.on('city:fortAlarm',({pos,street,keep})=>{
  // A completed call can summon one response even under maximum local
  // influence. Search the reported alarm box, not the unseen player.
  file(pos,55);
  if(street&&keep&&roaming()&&!called)called={at:street.clone(),keep,from:time+CALL,until:time+CALL+45}
 });
 bus.on('alarm:triggered',({pos})=>file(pos,32));
 bus.on('city:cameraOff',()=>{cameraOff=true});
 bus.on('city:patrol',()=>{file(p.pos,26,true);next=time+25});
 // An unstaffed turret has no view around the vehicle. A seated driver
 // can still see down the road. During a seat change neither can report.
 function driverSees(a,target){
  if(a.driverOut||!a.dir||!a.crew?.cabEye?.(0,eye))return false;
  const dx=target.x-eye.x,dz=target.z-eye.z;
  return eye.distanceToSquared(target)<28**2&&dx*a.dir.x+dz*a.dir.z>=.4*Math.hypot(dx,dz)&&clearSight(g,eye,target)
 }
 bus.on('city:convoyHit',({by,pos,id})=>{
  if(by!=='player'||!pos||time-hit<1.8)return;
  hit=time;
  const observer=g.city?.life?.traffic?.find(a=>a.id===id);
  if(observer?.captured||observer?.crew?.empty||observer?.gunnerOut&&observer.driverOut)return;
  const identified=observer?.gunnerOut?driverSees(observer,p.eye()):pos.distanceTo(p.pos)<95&&clearSight(g,eye.copy(pos).setY(pos.y+1.65),p.eye());
  file(identified?p.pos:pos,25,identified);
  if(identified)seen=time;
  const life=g.city.life,truck=life?.traffic?.[1];
  if(!unloading&&truck&&!truck.captured&&!truck.wreck&&!life.sent&&life.markSent&&
    g.mission.id==='stairs'&&g.story.roaming&&truck.mesh.position.distanceToSquared(pos)<65**2){
   unloading={truck,at:time+1.6,expires:time+4,target:report.clone()}
  }
 });
 bus.on('city:convoyDown',({by,pos})=>{if(by==='player')file(pos,28)});
 bus.on('city:trafficWreck',({by,pos})=>{
  if(by!=='player'||!pos)return;
  const target=pos.clone().setY(pos.y+1);
  // Destroying a civilian vehicle can be reported by a checkpoint or its
  // escort. The report names the wreck, even if the shooter has moved on.
  const observed=(from,r)=>from.distanceToSquared(target)<r*r&&clearSight(g,from,target);
  const camera=!cameraOff&&observed(eye.set(-292.18,g.world.groundAt(-292,-349)+1.15,-349),35);
  const military=g.city?.life?.traffic?.some(a=>(a.i<2||a.army)&&!a.away&&!a.captured&&!a.wreck&&!a.crew?.empty&&
   (a.gunnerOut?driverSees(a,target):observed(eye.copy(a.mesh.position).setY(a.mesh.position.y+1.9),70)));
  if(camera||military)file(pos,45)
 });
 bus.on('enemy:killed',({by,stealth,enemy,weapon})=>{
  if(weapon==='vehicle')return; // handled once at impact, before the casualty is removed
  // A silent takedown without a witness never generates a report.
  if(by==='player'&&!stealth&&time-seen<3)file(enemy?.pos,11)
 });
 function forgetPlate({id}){
  if(id===tracked){tracked='';plateTime=0;plateWatch.restore(null)}
 }
 bus.on('vehicle:destroyed',forgetPlate);
 bus.on('vehicle:replaced',forgetPlate);
 bus.on('outpost:cleared',()=>{
  if(g.mission.id==='baths'&&districtAt(report,survey)==='baths')points=0
 });
 // Street troops tolerate passers-by, unlike mission garrisons. First find a
 // witness who can see the weapon at chest height. No report on a timer alone.
 const chest=new Vector3(),from=new Vector3();
 let challenged='',since=0,reported=-60,aimReport=false;
 function witness(){
  if(p.tankSeat&&p.alive){
   chest.copy(p.pos);chest.y+=1.65;
   return observerAtChest()
  }
  const w=g.weapons;
  if(g.city.trespass?.dressed())return '';   // a soldier with his rifle
  if(!w||w.holstered!==false||w.hidden||!p.alive||p.binoculars||p.handsBusy||p.hidden||
    p.mode!=='walk'||g.vehicles?.mine)return '';
  chest.copy(p.eye());chest.y-=.32;
  return observerAtChest()
 }
 function witnessTheft(pos){
  chest.copy(pos);chest.y+=1;
  const id=observerAtChest('slip');
  if(id){file(pos,32,true);seen=time}
  return id
 }
 // The binoculars can report a tagged sentry watching the fully exposed desk.
 // The later theft is checked independently at the actual player's position.
 function taggedWatch(point){
  chest.copy(point);
  return observerAtChest('slip',true)
 }
 // A seat alone isn't evidence. The same witness needs a view of both
 // the occupied vehicle and the strike/muzzle at the instant it happens.
 let lastViolence=-60,reportedCar='';
 function violence(point,impact,mounted){
  const car=g.vehicles?.mine,tank=p.tankSeat&&!impact;
  if(!point||!p.alive||g.state!=='playing'||p.mode!=='drive'||(!tank&&(!car||car.wreck)))return;
  if(mounted&&mounted!==car?.id)return;
  const source=tank?'tank':car.id;
  if(tank)chest.copy(p.pos).setY(p.pos.y+1.65);
  else if(impact)chest.copy(car.body.pos).setY(car.body.pos.y+.75);
  else chest.copy(p.eye());
  // The tank barrel projects farther from its hull than a passenger gun.
  const reach=tank?10:(impact||mounted)?5:2;
  if(point.distanceToSquared(chest)>reach*reach)return;
  const observer=observerAtChest(source,false,point,impact?.enemy);
  // A compound can defend itself without routing around a cut alarm.
  // Give a real street witness priority if both saw the same incident.
  const local=!observer&&observerAtChest(source,false,point,impact?.enemy,true);
  if(!observer&&!local)return;
  const pos=chest.clone();
  pos.y=impact?car.body.pos.y:p.pos.y;
  if(local){ai.witnessVehicle?.(local,pos,true);return}
  // Automatic fire grants no more heat per burst than aimed open carry.
  if(time-lastViolence>=3||source!==reportedCar){
   file(pos,55,!tank,car);
   lastViolence=time;reportedCar=source;
   bus.emit('city:brandish',{pos,observer,aimed:true})
  }
  seen=time;
  ai.witnessVehicle?.(observer,pos)
 }
 bus.on('shot',({by,pos,mounted})=>{
  if(by==='player')violence(pos,null,mounted)
 });
 bus.on('enemy:hit',event=>{
  if(event.by==='player'&&event.weapon==='vehicle'&&event.amount>0&&event.enemy)violence(event.point,event)
 });
 // The crowd reports actual contact, never the larger avoidance radius.
 bus.on('city:pedestrianImpact',event=>{
  if(event.by==='player'&&event.car===g.vehicles?.mine&&event.car?.body?.speed>=RAM.kill)violence(event.point,event)
 });
 function observerAtChest(source,taggedOnly=false,point=null,victim=null,localOnly=false){
  const light=taggedOnly||point?1:.45+.55*clamp(p.visibility??1,0,1);
  function visible(at,x,z,range,cos){
   const dx=at.x-from.x,dz=at.z-from.z,d2=dx*dx+dz*dz;
   if(from.distanceToSquared(at)>(range*light)**2||Math.abs(at.y-from.y)>1.5+.6*Math.sqrt(d2))return false;
   if(dx*x+dz*z<cos*Math.sqrt(d2))return false;
   return clearSight(g,from,at)
  }
  function sees(x,z,range,cos){
   return visible(chest,x,z,range,cos)&&(!point||visible(point,x,z,range,cos))
  }
  for(const e of ai.enemies){
   if(taggedOnly&&!e.tagged)continue;
   if(point&&(e===victim||e.ride||e.egress||e.script||e.ghost))continue;
   const local=!!(e.fortGuard||e.lineGuard||e.stationGuard||e.relayGuard||e.clinicGuard||e.pumpGuard||e.baseGuard||e.prisonGuard||e.mastGuard||e.hotelGuard||!e.streetPost);
   if(local!==localOnly||!e.alive||e.asleep||e.held||e.yielded||e.disarmed)continue;
   // The surprised co-driver turns toward the shout. Defer his automatic
   // open-carry report only while he resolves that order. Other eyes count.
   if(!source&&e.challengedUntil>g.ai.debug?.t)continue;
   from.copy(e.pos);from.y+=e.crouch?1.15:1.6;
   if(sees(-Math.sin(e.yaw),-Math.cos(e.yaw),32,.35))return e.id
  }
  if(taggedOnly||localOnly)return '';
  for(const a of g.city?.life?.traffic??[]){
   const apc=a.i?a.army==='apc':true;
   if(a.i>1&&!a.army||a.away||a.captured||source&&a.id===source||a.wreck||a.crew?.empty||!a.dir)continue;
   if(apc&&a.gunnerOut){
    if(!a.driverOut&&a.mesh.position.distanceToSquared(chest)<32**2&&a.crew?.cabEye?.(0,from)&&sees(a.dir.x,a.dir.z,28,.4))return a.id||'boulevard-apc';
    continue
   }
   if(!apc&&a.crew?.cabEye){
    if(a.mesh.position.distanceToSquared(chest)>32**2)continue;
    for(let i=0;i<2;i++)if(a.crew.cabEye(i,from)&&sees(a.dir.x,a.dir.z,28,.25))return a.id||'boulevard-truck';
    continue
   }
   from.copy(a.mesh.position);from.y+=apc?2.45:2;
   if(sees(a.dir.x,a.dir.z,apc?42:28,apc?-.22:.25))return a.id||(apc?'boulevard-apc':'boulevard-truck')
  }
  return ''
 }
 // Only an on-duty witness with a clear view can identify a vehicle.
 // A staffed crossing or failed challenge reaches pursuit even in a
 // sympathetic district. The old unstaffed boom retains its lower heat.
 function ranBarrier(e,pos,check){
  if(!e?.alive||e.asleep||e.held||e.yielded||e.disarmed||g.state!=='playing'||!p.alive)return false;
  if(check&&(!check.car?.id||(check.car.id==='tank'?!p.tankSeat:check.car!==g.vehicles?.mine)))return false;
  if(!clearSight(g,from.copy(e.pos).setY(e.pos.y+1.6),chest.copy(pos).setY(pos.y+.65)))return false;
  file(pos,check?55:37,true,check?.car);ai.challengePost?.(e.id,pos);
  if(check){
   seen=time;
   const {gate,side,reason,raised,broken}=check;
   bus.emit('city:checkpointReport',{gate,side,reason:reason==='wrong'?'wrong':'ran',
    raised:!!raised,broken:!!broken,plate:check.car.id,witness:e.id,pos:pos.clone()})
  }
  g.ui?.toast?.('Checkpoint reported your plate','warn');return true
 }
 // Apply the same range, facing and sight checks to a military takeover.
 // An abandoned hull cannot report its own theft.
 bus.on('vehicle:seized',({id,from:source,pos,car})=>{
  // The convoy handover precedes driver entry. Scout hijacks use a
  // different payload and already engage their surviving crew.
  if(!source||!id||car?.id!==id||!pos)return;
  chest.copy(pos);chest.y+=1;
  if(!observerAtChest(source))return;
  file(pos,45,true,car);seen=time;
  g.ui?.toast?.('Military vehicle reported · Break sight','warn')
 });
 function inspect(){
  const id=witness();
  if(!id){if(challenged)show(0);challenged='';return}
  const aimed=p.tankSeat||g.weapons.aiming;
  if(!challenged)since=time;
  challenged=id;
  if(!aimed&&time-since<2&&time-reported>6)return;
  if(time-reported<3&&(!aimed||aimReport))return;
  const fresh=time-reported>=6;
  file(p.pos,aimed&&(!aimReport||fresh)?55:fresh?32:6,true);
  reported=seen=time;aimReport=aimed||!fresh&&aimReport;
  bus.emit('city:brandish',{pos:p.pos.clone(),observer:id,aimed})
 }
 function watch(){
  inspect();
  // A soldier in contact can refresh a report. An alerted but blinded soldier cannot.
  const observer=ai.enemies.find(e=>!e.fortGuard&&!e.lineGuard&&!e.stationGuard&&!e.relayGuard&&!e.clinicGuard&&!e.pumpGuard&&!e.baseGuard&&!e.prisonGuard&&!e.mastGuard&&!e.hotelGuard&&e.alive&&e.sees>0&&e.state==='combat'&&e.mem?.known&&
    !(p.mode==='drive'&&e.lastSighting?.source==='vehicle-local'));
  if(observer&&time-seen>=2.5){
   // A maintained visual fix confirms a pursuit after one radio interval.
   const sustained=time-seen<3.1&&occupied(districtAt(observer.mem.pos,survey));
   file(observer.mem.pos,6,true);seen=time;
   if(sustained)points=Math.max(41,points)
  }
  if(!cameraOff&&tracked&&tracked===g.vehicles?.mine?.id&&time-readAt>9){
   eye.set(-292.18,g.world.groundAt(-292,-349)+1.15,-349);
   if(eye.distanceToSquared(p.pos)<18**2&&clearSight(g,eye,p.eye())){
    readAt=time;file(p.pos,24,true);g.ui.toast?.('Traffic camera matched the vehicle','warn')
   }
  }
 }
 function update(dt){
  if(dt<=0||g.state!=='playing'){show(0);return}
  time+=dt;
  if(tracked&&(plateTime-=dt)<=0)tracked='';
  if((check-=dt)<=0){check=.25;watch()}
  plateWatch.update(dt,tracked);
  const order=inspection.update(dt,tracked,points>0);
  if(order||inspectionText){
   inspectionText=order;
   if(!points&&!previous&&!challenged){show(0,order);return}
  }
  if(!points&&!previous&&!challenged)return
  const district=districtAt(report,survey),car=g.vehicles?.mine?.id;
  const hidden=!!p.hidden||p.crouched&&p.speed<.35&&!car;
  const far=p.pos.distanceToSquared(report)>80**2;
  const cold=time-last>3;
  if(cold){
   const rate=1.95*(far?1.6:1)*(hidden?1.3:1)*(hidden&&g.city?.progression?.has('vanish')?1.2:1);
   points=Math.max(0,points-dt*rate*(1+influence(district)*.003)*(tracked&&car!==tracked?1.25:1))
  }
  const n=level();
  if(previous<3&&n>=3&&g.city.forts?.offline?.('radio'))next=Math.max(next,time+10);
  if(n!==previous){
   g.journal?.mark('city:heat',{level:n,district});bus.emit('city:heat',{level:n,district});
   if(!n){waves=0;g.ui.toast?.('Search ended','good')}
   previous=n
  }
  if(unloading&&(unloading.truck.captured||unloading.truck.wreck||time>unloading.expires||g.city.life?.sent||!n||dispatch>=3))unloading=null;
  if(unloading&&time>=unloading.at&&time>=next&&!waves&&unloading.truck.speed<=.3){
   const {truck,target}=unloading;unloading=null;
   if(ai.unloadTransport?.(truck,target,dispatch)){
    g.city.life.markSent();dispatch++;waves++;next=time+22;
    g.ui?.toast?.('Patrol leaving the transport','warn')
   }
  }
  // A cold trail, an unseen border crossing or concealment ends the
  // rotating response. Teams already en route keep their old search target.
  const secured=g.city?.territories?.liberated(district);
  const local=!roaming()||districtAt(p.pos,survey)===district;
  // Without a signal tower the call takes longer to arrive, without a reserve nobody is left for a second team (war.js)
  const war=!secured&&g.city?.war?.active?g.city.war:null,deaf=!!war&&!war.works('tower',district),alone=!!war&&!war.works('reserve',district);
  const ordinary=waves<(!secured&&n===5&&!alone?2:1);
  const pursuit=local&&!alone&&n>=3&&time-seen<3&&!p.hidden&&occupied(district);
  if(called){
   // the same things hold it up as any other call: a jammed or destroyed radio, a lost signal tower, a freed district
   const late=g.city.forts?.offline?.('radio')||deaf?10:0,id=districtAt(called.at,survey);
   if(!n||time>called.until+late||!occupied(id)||g.city.resistance?.jammed?.(id))called=null;
   else if(time>=called.from+late&&ai.respondToReport?.(called.at,dispatch,Math.max(3,n),dispatch>=3,called)>0){
    called=null;waves++;dispatch=Math.min(3,dispatch+1);next=time+22;
    g.ui.toast?.('Patrol coming from outside · It will hold the entrance','warn')
   }
  }
  if(!unloading&&!called&&local&&n>=(secured?5:3)&&!cold&&time>=next&&(ordinary||pursuit)&&!g.city.resistance?.jammed?.(district)){
   next=time+8;
   const count=ai.respondToReport?.(report,dispatch,n,pursuit);
   if(count){
    waves++;next=time+(pursuit?25:22)+(g.city.forts?.offline?.('radio')||deaf?10:0);
    if(count>0){
     dispatch=Math.min(3,dispatch+1);
     g.ui.toast?.(pursuit?'Backup called · Break sight or leave the district':
      n===5?'Heavy patrol responding':'Patrol moving to the reported location','warn')
    }
   }
  }
  if(challenged&&time-reported>6&&time-since<2){show(0,'[0] Holster now');return}
  if(!n){show(0);return} // the search is over: from here on update() returns early, so the badge goes now
  show(n,cold?(tracked&&tracked===car?'Change vehicles':hidden&&ai.alert!=='combat'?'Hidden':'Break contact'):pursuit?'Spotted · Break sight':time-seen<3?'Spotted':'Reported')
 }
 // a neighbour on the phone (war-informants.js): the place, and who it is
 const tip=pos=>{file(pos,28,true);seen=Math.max(seen,time-2)};
 function clearPlate(carId){
  let cleared=false;
  if(!carId||tracked===carId){tracked='';plateTime=0;plateWatch.restore(null,'',0);cleared=true}
  if(level()<=1&&time-seen>5&&points>0){points=0;show(0);cleared=true}
  return cleared
 }
 return {update,tip,clearPlate,ranBarrier,taggedWatch,witnessTheft,inspection,papers,plateWatch,get heat(){return level()},get wanted(){return points>0},
  get trackedPlate(){return tracked},
  snapshot(){
   const temporary=temporaryRide(tracked);
   return {plateWatch:temporary?undefined:plateWatch.snapshot(),manifest:papers.snapshot(),passes:inspection.snapshot(),
    orders:inspection.pending(),pressure:{...pressure},tracked:temporary?'':tracked,plateTime:temporary?0:Math.max(0,plateTime),cameraOff,dispatch}
  },
  restore(s){
   papers.restore(s?.manifest);inspection.restore(s?.passes,s?.orders);inspectionText='';unloading=called=null;
   // Campaign checkpoints are only issued when a search has ended.
   lastViolence=-60;reportedCar='';
   points=time=check=previous=next=waves=0;last=seen=hit=readAt=reported=-60;challenged='';aimReport=false;
   for(const k of districts)pressure[k]=clamp(Number(s?.pressure?.[k])||0,0,3);
   tracked=typeof s?.tracked==='string'?s.tracked:'';
   plateTime=clamp(Number(s?.plateTime)||0,0,120);cameraOff=survey||!!s?.cameraOff;
   plateWatch.restore(s?.plateWatch,tracked,plateTime);
   dispatch=clamp(Math.floor(Number(s?.dispatch)||0),0,3);show(0)
  }}
}
