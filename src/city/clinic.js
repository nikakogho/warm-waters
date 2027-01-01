// West Clinic, Vera: who is down there and what the records are worth. Optional; nothing in the story asks for it.
// Fewer men than Relay No. 6 (three against four), the same kinds, the same posts code and the same rules for a call for help.
import {siteGuards} from './site-guards.js';
import {intercept} from './relay.js';
import {yawTo} from '../ai/types.js';

const receipt='clinic:ledger',districts=['vera','rustaveli'];
const INNER=['clinic-card','clinic-blast','clinic-oneway'];
export function clinicDetail(s){
 const patrol=(name,type,x,to,z)=>{
  const a=s.at(x,z),b=s.at(to,z);
  return {id:s.id+'-'+name,type,pos:a,yaw:yawTo(a,b),patrol:[a,b]}
 };
 return [patrol('hall','rifleman',14,-14,1.9),patrol('wards','rifleman',-15,15,8.5),patrol('records','officer',2.5,15.5,-8.5)]
}

export function installClinic(g){
 const {city:c,bus,player:p}=g,u=g.world.uptown,s=u?.survey&&u.subsurface?.clinic;
 if(!s||g.replayId){
  let archive;
  return {locations:[],target:()=>null,restricted:()=>false,update(){},snapshot:()=>archive,restore(q){archive=q}}
 }
 let copied=false,muted=false,dressed=false,blast=false;
 const on=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const floor=q=>Math.abs(q.y-s.y)<2.4;
 const here=()=>floor(p.pos)&&s.inside(p.pos.x,p.pos.z);
 const free=()=>on()&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 const done=()=>copied||c.progression.claimed(receipt);
 const opened=()=>INNER.some(id=>c.tunnels?.isOpen(id));
 const guards=siteGuards(g,[s],()=>false,()=>{
  bus.emit('city:fortAlarm',{id:s.id,district:'vera',pos:s.phone.clone()})
 },()=>muted,{
  detail:clinicDetail,
  assign(m,e){e.clinicGuard=s.id;if(e.type==='officer')e.radioed=true},
  // the clerk is locked in with his files until a door on his side stands open
  responds:e=>e.type!=='officer'||opened(),
  message:()=>'Clinic guard calling for help · cut the line in the west hall'
 });
 bus.on('city:tunnelOpen',({id,method})=>{if(on()&&id==='clinic-blast'&&method==='blast')blast=true});
 function update(dt){
  guards.update(dt,on());
  if(blast){blast=false;guards.challenge(s,s.at(13.5,-1.5),2)}
 }
 function offer(key,hold,text,available,act){
  const pos=s[key];
  const ready=()=>here()&&p.alive&&p.mode==='walk'&&p.grounded&&!p.carrying&&!g.vehicles?.mine&&
   p.pos.distanceToSquared(pos)<2.3**2&&available()&&free();
  p.addInteractable({id:s.id+'-'+key,pos,kind:'clinic',radius:1.85,once:false,hold,text,
   enabled:ready,onUse(){if(ready()){act();c.requestSave?.()}}})
 }
 bus.on('reset',()=>{
  offer('ledger',3,'Photograph the delivery ledger',()=>!done(),()=>{
   copied=true;
   const labels=intercept(c,districts);
   c.progression.award(receipt,{xp:150});
   g.ui?.subtitle?.('Delivery ledger','“They took our beds in spring. Every blanket since then has an address beside it.”',6);
   g.ui?.toast?.(labels.length?'Marked on M · '+labels.join(' · '):'Ledger copied · all addresses already known','good')
  });
  offer('phone',1.2,'Cut the telephone line · guards will investigate',()=>!muted,()=>{
   muted=true;
   guards.challenge(s,s.at(-16,0));
   g.ui?.toast?.('Telephone line cut · nobody can call out','good')
  });
  offer('trolley',.8,'Take a field dressing',()=>!dressed&&p.medkits<p.maxMedkits,()=>{
   dressed=true;p.medkits++;
   g.audio?.play?.('pickup');g.ui?.toast?.('Field dressing · '+p.medkits+' / '+p.maxMedkits,'good')
  })
 });
 function target(){
  if(!here()||!free()||done())return null;
  const {x,z}=s.ledger;
  return {x,y:s.y,z,label:s.sealed(p.pos.x,p.pos.z)?'Photograph the delivery ledger · records room':
   opened()?'Records room · through the open door':'Records room · pass, or charges at the operating room'}
 }
 return {guards,update,target,restricted:(id,q)=>floor(q)&&guards.restricted(id,q),
  get locations(){
   return on()?[{id:s.id,district:'vera',x:s.x,z:s.z,label:'West Clinic · underground',
    status:done()?'Ledger copied':'Army records',
    summary:done()?'The ledger is copied. Surviving guards still patrol.':
     'Take the stairs in Vera, or the long gallery from the foot of the Rustaveli stairs. The records room opens to a Vera Park tier 1 pass; the operating room door gives way to charges.'+
     (muted?' Telephone line cut.':' The telephone line runs through the box at the west end of the hall.')}]:[]
  },
  snapshot:()=>({copied:done(),muted,dressed,guards:guards.snapshot()}),
  restore(q){copied=q?.copied===true;muted=q?.muted===true;dressed=q?.dressed===true;blast=false;guards.restore(q?.guards)}
 }
}
