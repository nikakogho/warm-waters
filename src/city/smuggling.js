import {civilianStart} from './civilian-start.js';
// An optional case at the transport van's original bay. Keep the case in
// that particular vehicle, including when the driver gets out or saves.
import {Vector3} from 'three';
import {along} from './survey-sites.js';
import {smugglingProp} from './smuggling-prop.js';

const id='east-transport',post='camera',district='rustaveli';
const phases=['ready','loaded','across','delivered','seized','lost'];
const near=(p,q,r)=>(p.x-q.x)**2+(p.z-q.z)**2<r*r;
export function installSmuggling(g,makeModel=smugglingProp){
 const {world:w,city:c,bus,player:p}=g,u=w.uptown;
 const van=u?.survey&&g.vehicles?.cars?.find(a=>a.id===id);
 const gate=c.posts?.approaches?.find(a=>a.post===post);
 let phase='ready',tracking=false,ordered=false,waiting='';
 const previous=new Vector3();
 const save={
  snapshot:()=>({phase,...(waiting&&{waiting}),...(tracking&&!ordered&&{approach:previous.toArray()})}),
  restore(s){
   phase=phases.includes(s?.phase)?s.phase:'ready';
   ordered=false;
   waiting=phase==='seized'&&['post-camera','post-camera-foot','gate-camera-r','gate-camera-l'].includes(s?.waiting)?s.waiting:'';
   const a=s?.approach;
   tracking=phase==='loaded'&&Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
   if(tracking)previous.fromArray(a)
  }
 };
 if(!van||!gate||!u.relays?.[1])return save;
 const ground=([x,z])=>new Vector3(x,w.groundAt(x,z),z);
 const bay=ground(along(u.roads[0],1375,-9)),crate=ground(along(u.roads[0],1371.6,-10.65));
 const relay=ground(u.relays[1]),door=new Vector3();
 const model=makeModel(g,van);
 const live=()=>phase==='loaded'||phase==='across';
 const viable=()=>!van.wreck&&!van.burning&&!van.body.dead;
 const parked=()=>!g.vehicles.mine&&van.body.speed<.5;
 const local=()=>!c.bases?.active&&!c.prisons?.active&&!c.deadLetter?.active&&!c.extraction?.active&&g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.inside&&!g.metro?.active&&
  !c.boxing?.active&&!c.chapters?.running&&!c.activities?.summary?.();
 const calm=()=>g.ai.alert==='calm'&&!c.occupation.wanted&&!c.life.alerted;
 const ready=()=>local()&&calm()&&parked()&&viable()&&p.alive&&p.grounded&&p.mode==='walk'&&
  !p.blocked&&!p.handsBusy&&!p.carrying&&!p.binoculars;
 const room=()=>c.resistance.canSupply(district);
 function available(){
  return phase==='ready'&&viable()&&near(van.body.pos,bay,2.4)&&local()&&
   !c.territories.liberated(district)&&!c.seizures.marker&&!c.roadInspections.active?.parcel&&
   !c.occupation.inspection.hasPass(post,id)&&room()&&c.resistance.report(district)?.intel>0&&
   g.ai.enemies.some(e=>(e.id==='post-camera'||e.id==='post-camera-foot')&&e.alive&&!e.yielded&&!e.disarmed)
 }
 function rear(){
  if(phase==='ready')return crate;
  door.set(0,0,2.7).applyQuaternion(van.body.q).add(van.body.pos);
  door.y=w.groundAt(door.x,door.z);
  return door
 }
 function change(next){
  if(c.pin?.cargo){c.pin=null;c.footpath=null}
  phase=next;tracking=ordered=false;c.requestSave?.()
 }
 function load(){
  change('loaded');
  const hint=c.occupation.papers?.available?.()?'Roll at 3-15 km/h and hold Y, then stop at the guard.':
   'Wait for daylight. Use a forged manifest or recover the bag after a search.';
  g.ui.subtitle('Rustaveli radio','A search costs us the batteries. '+hint,7)
 }
 const atRelay=()=>near(van.body.pos,relay,14);
 function deliver(){
  if(!c.resistance.supply(district)){
   g.ui.toast('Radio stores full · The case stays in your van','warn');return
  }
  change('delivered');
  g.ui.toast('Radio batteries delivered · Rustaveli crew +1 tool','good')
 }
 bus.on('reset',()=>{
  function offer(key,text,pos,radius,eligible,act){
   const enabled=()=>ready()&&eligible();
   const item={kind:'cargo',id:key,text,hold:1.1,radius,pos,once:false,
    enabled(){this.deny=!g.weapons.holstered?'[0] Holster to handle batteries':null;return enabled()},
    onUse(){if(g.weapons.holstered&&enabled())act()}};
   p.addInteractable(key==='van-load'?civilianStart(g,item):item)
  }
  offer('van-load','Hide batteries in van · Confiscated if searched',crate,1.75,available,load);
  offer('van-drop','Unload batteries · Rustaveli crew +1 tool',door,1.95,
   ()=>phase==='across'&&atRelay()&&!near(p.pos,relay,2.5),deliver)
 });
 bus.on('city:inspection',e=>{
  if(!live()||e.car!==id||e.post!==post)return;
  if(e.stage==='cancelled'&&ordered)tracking=false;
  ordered=e.stage==='ordered';
  if(e.stage!=='cleared'||e.manifest)return;
  change('seized');
  // The player can leave the loaded van for hours. Keep any earlier
  // seizure on the truck until its own recovery (or loss) frees the slot.
  waiting=e.observer;
  if(c.seizures.marker)g.ui.toast('Van searched · Recover the first bag to locate the second','warn');
  else releaseCase(van.body.pos.clone())
 });
 function releaseCase(pos){
  const observer=waiting;waiting='';
  bus.emit('city:parcelSeized',{car:id,post,observer,stage:'seized',witnessed:true,district,atWindow:false,pos});
  c.requestSave?.()
 }
 function crossing(){
  const pos=van.body.pos,x=pos.x-gate.x,z=pos.z-gate.z;
  // Use the same approach strip as inspection.js. A pin, layout swap,
  // restored vehicle or driverless roll can't complete the crossing.
  if(Math.abs(x*gate.dz-z*gate.dx)>8){tracking=false;return}
  if(g.vehicles.mine!==van||p.mode!=='drive'){
   // Keep a parked driver's progress. Rolling beyond their parked
   // position without them, including a stolen vehicle, breaks the chain.
   if(tracking&&previous.distanceToSquared(pos)>1)tracking=false;
   return
  }
  const along=x*gate.dx+z*gate.dz;
  if(along<=-31)tracking=true;
  else if(tracking&&previous.distanceToSquared(pos)>5**2)tracking=false;
  if(tracking&&along>=8){
   change('across');
   if(!c.occupation.inspection.active)g.ui.toast('Batteries aboard · Park by the orange relay, then open the rear')
  }
  previous.copy(pos)
 }
 function update(dt){
  if(dt<=0)return;
  if(waiting&&!c.seizures.marker)releaseCase();
  if(live()){
   if(!viable()){
    change('lost');g.ui.toast('Transport destroyed · Radio batteries lost','warn')
   }else{
    rear();
    if(phase==='loaded')crossing()
   }
  }
  model.show(live()?'loaded':phase==='ready'&&near(p.pos,crate,65)&&available()?'ready':'hidden')
 }
 function target(map=false){
  if(phase==='ready'){
   if(!map||!available())return null;
   return {x:crate.x,z:crate.z,label:'Smuggle batteries · Holster by the van’s rear'}
  }
  if(!live()||!local()||!map&&g.vehicles.mine!==van&&!near(p.pos,van.body.pos,28))return null;
  const pos=van.body.pos;
  const retry=phase==='loaded'&&!tracking&&(pos.x-gate.x)*gate.dx+(pos.z-gate.z)*gate.dz>-31;
  const point=g.vehicles.mine!==van&&!near(p.pos,van.body.pos,28)?van.body.pos:retry?bay:phase==='loaded'?gate:relay;
  const label=point===van.body.pos?'Batteries · Return to the van':
   retry?'Batteries · Approach checkpoint from van bay':
   phase==='loaded'?'Batteries · Drive through Rustaveli checkpoint':
   !atRelay()?'Batteries · Park by orange relay':!calm()?'Batteries · Lose the search':
   !room()?'Batteries · Radio stores full':'Batteries · Holster and unload at rear';
  return {x:point.x,z:point.z,label}
 }
 return {...save,update,rear,target,get available(){return available()},get phase(){return phase},
  searchable:(car,station)=>live()&&car===id&&station===post,
  get locations(){
   const point=target(true);
   if(!point)return [];
   const summary=phase==='ready'?'Hide the yellow case in the transport van. A search costs you the load.':
    phase==='loaded'?'In daylight, roll at 3-15 km/h and hold Y for a forged manifest. Then stop 5-10 m before the barrier. A search costs the load.':
    'Park at the orange relay. Unload at the rear when the street is calm.';
   return [{...point,cargo:true,status:'Rustaveli · 1 crew tool',summary}]
  }}
}
