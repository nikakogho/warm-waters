import {clearSight} from './street-sight.js';
import {Vector3} from 'three';
import {parcelTransit} from './parcel-transit.js';
import {parcelDetail} from './parcel-detail.js';
import {parcelModel} from './parcel-model.js';

const label={post:'Radio batteries · Checkpoint',truck:'Radio batteries · Supply truck',yard:'Radio batteries · Yard',loose:'Dropped radio batteries'};
const point=q=>new Vector3(q.x,q.y,q.z);
const valid=q=>q&&[q.x,q.y,q.z].every(Number.isFinite);
const siteData=q=>q&&({id:q.id,district:q.district,x:q.x,y:q.y,z:q.z,s:q.s});

// One witnessed confiscation. The supply truck keeps its own route, seats,
// damage and orders. An interrupted transfer leaves the kit at the carrier's
// feet only after he has actually picked it up.
export function installSeizures(g){
 const {city:c,player:p,bus,ai}=g;
 if(!g.world.uptown?.survey){
  // The compact route has no such checkpoint. Archive its full-scale case.
  let archive;
  return {get truckBusy(){return archive?.item?.phase==='truck'},snapshot:()=>archive,restore:s=>{archive=s}}
 }
 const route=parcelTransit(g),{truck}=route,detail=parcelDetail(g),model=parcelModel(g,truck);
 const pos=new Vector3(),hand=new Vector3(),eye=new Vector3();
 let item=null,job=null,serial=0,marker=null,delay=0;
 const riding=()=>item?.phase==='truck'&&!job?.picked;
 const stop=()=>Math.abs(truck.speed)<.35&&!truck.wreck;
 const enabled=()=>!!item&&!job?.picked&&(!riding()||stop())&&p.mode==='walk'&&p.grounded&&!p.handsBusy;
 const save=()=>c.requestSave?.();
 function clear(){
  job?.cancel();job=null;
  if(item&&c.pin?.parcel===item.id){c.pin=null;c.footpath=null}
  marker=item=null;model.hide()
 }
 function present(){
  if(job?.carrying){
   pos.copy(job.drop);hand.copy(job.pos);hand.y-=.245;
   model.show('hand',hand)
  }else if(riding()){
   pos.copy(model.rear());pos.y-=1;
   model.show('truck')
  }else{
   pos.copy(item.site);model.show('ground',pos)
  }
  marker??={parcel:item.id};
  marker.x=pos.x;marker.z=pos.z;
  marker.label=job?.carrying?'Guard carrying radio batteries':label[item.phase];
  if(c.pin?.parcel===item.id)Object.assign(c.pin,marker)
 }
 function phase(name,site){
  item.phase=name;item.site=siteData(site);delay=0;
  present();save()
 }
 function recover(){
  if(!enabled())return;
  const ev={...item,stage:'rescued',pos:pos.clone(),reason:'recovered'};
  clear();
  bus.emit('city:parcelRescued',ev);
  g.ui.toast('Batteries recovered · Sent to the district radio crew','good');
  // A clear view of the theft draws a local search even when holstered.
  for(const e of ai.enemies){
   if(!e.streetPost||!e.alive||e.asleep||e.held||e.yielded||e.pos.distanceToSquared(pos)>17**2)continue;
   const dx=p.pos.x-e.pos.x,dz=p.pos.z-e.pos.z;
   if(dx*Math.sin(e.yaw)+dz*Math.cos(e.yaw)>0&&dx*dx+dz*dz>4)continue;
   eye.copy(e.pos);eye.y+=1.55;
   if(clearSight(g,eye,p.eye())){ai.challengePost?.(e.id,ev.pos);break}
  }
  save()
 }
 bus.on('reset',()=>{
  p.addInteractable({kind:'parcel',id:'seized',pos,radius:1.85,once:false,hold:1.25,
   text:'Recover radio batteries',enabled,onUse:recover})
 });
 bus.on('city:parcelSeized',ev=>{
  if(item||!ev.witnessed)return;
  const guard=ai.enemies.find(e=>e.id===ev.observer);
  const site=route.pickup(ev.post,guard?.home||guard?.pos);
  if(!site)return;
  item={id:++serial,district:ev.district,post:ev.post,known:true};
  if(ev.atWindow){
   job=detail.seize(guard,point(site));
   if(job)job.fromWindow=true
  }
  phase('post',site);
  g.ui.toast('Batteries seized · Recover the yellow bag at the checkpoint [M]','warn')
 });
 function fail(){
  g.ui.toast('Supply truck destroyed · Batteries lost','warn');
  clear();save()
 }
 function destination(){
  const next=route.drop(pos,item.district);
  const yard=next&&g.world.uptown.forts?.find(f=>f.id===next.id);
  return yard?{...next,...yard.at(-6,5)}:next
 }
 function update(dt){
  if(!item||dt<=0||g.state!=='playing')return;
  if(riding()&&truck.wreck){fail();return}
  const loading=item.phase==='post',site=item.site;
  if(loading&&job?.picked&&job.fromWindow){
   job.update(dt);
   if(job.done||job.failed){
    const old=job;job=null;
    if(old.failed)phase('loose',old.drop);
    else phase('post',site)
   }else present();
   return
  }
  if(!job&&!loading&&!riding())return;
  if(!job&&(truck.wreck||truck.captured))return;
  if(!job&&(delay-=dt)>0){if(riding())present();return}
  // A captured yard can no longer receive the case. Keep it on the
  // same truck when no other position has access to this road.
  if(!job&&!loading&&site&&c.forts?.sites?.some(f=>f.id===site.id&&f.captured)){
   phase('truck',destination());return
  }
  const close=site&&Math.abs((truck.s-site.s+truck.road.length*1.5)%truck.road.length-truck.road.length*.5)<16;
  const available=close&&ai.enemies.some(e=>e.alive&&!e.held&&!e.yielded&&
   (loading?e.id==='post-'+site.id||e.id==='post-'+site.id+'-foot':e.fortGuard===site.id));
  const held=route.hold(job||available?site:null,dt);
  if(job){
   job.update(dt);
   if(!job.done&&!held&&(loading||!job.picked))job.cancel();
   if(job.done){
    job=null;
    if(loading){
     // The driver waits for the guard to clear the tailgate. An active
     // troop dispatch always takes priority over collecting another load.
     if(!c.life.transport.manifest.length)truck.stop=Math.max(truck.stop||0,3.5);
     phase('truck',destination());
     g.ui.toast('Take the bag from the rear while stopped · Track [M]','warn')
    }else{
     phase('yard',site);
     g.ui.toast('Batteries unloaded · Recover them inside the yard [M]')
    }
    return
   }
   if(job.failed){
    const old=job;job=null;
    if(old.picked){
     phase('loose',old.drop);g.ui.toast('The guard dropped the batteries [M]');return
    }
    delay=15
   }
  }else if(held){
   const end=point(site),rear=model.rear();
   job=detail.start(site,loading?end:rear,loading?rear:end,loading)
  }
  if(riding()||job)present()
 }
 function snapshot(){
  const held=job?.picked;
  return {serial,item:item?{...item,phase:held?'loose':item.phase,site:siteData(held?job.drop:item.site)}:null}
 }
 function restore(s){
  clear();delay=0;serial=Number.isSafeInteger(s?.serial)?s.serial:0;
  const q=s?.item;
  if(!q||!Number.isSafeInteger(q.id)||!Object.hasOwn(label,q.phase)||!q.district||
     !valid(q.site)&&!(q.phase==='truck'&&!q.site))return;
  item={...q,site:siteData(q.site)};
  if(riding()&&(truck.wreck||truck.captured)){clear();return}
  present()
 }
 return {update,snapshot,restore,get marker(){return marker},
  get truckBusy(){return item?.phase==='truck'||!!job&&!job.fromWindow}
 }
}
