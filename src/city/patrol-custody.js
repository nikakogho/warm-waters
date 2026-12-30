import {bindCrewDuty} from './crew.js';
import {readHeads} from '../vehicles/headlights.js';

// Only one ordinary patrol can become persistent at a time. The crew
// already owns the rendered seats; activation adds no occupants or hulls.
export function patrolCustody(g,groups,loops){
 const slots=new Map(),detached=new Set();
 let active=null;
 const allowed=()=>{
  const c=g.city;
  return g.world.uptown?.survey&&g.mission?.id==='stairs'&&g.story?.roaming&&!g.replayId&&g.ai?.isReal&&
   !g.metro?.active&&!c.chapters?.running&&!c.chapters?.inside&&!c.boxing?.active&&!c.armyRaids?.scene&&
   !c.occupation?.inspection?.active
 };
 const free=a=>!a.wreck&&!a.captured&&!a.away&&!a.prisoners&&!a.berth&&!a.held;
 function controller(slot){
  const {a,seats}=slot;
  if(slot.duty)return slot.duty;
  const duty=bindCrewDuty(g,a,seats);
  const check=duty.roadblock,order=duty.demand;
  duty.hit=(...args)=>{
   const result=seats.hit(...args);
   if(result)g.city.requestSave?.();
   return result
  };
  duty.roadblock=(dt,blocker)=>{
   const blocked=!!blocker&&free(a)&&allowed();
   slot.idle=blocked?0:slot.idle+dt;
   return check(dt,blocked?blocker:null)
  };
  duty.demand=(...args)=>free(a)&&allowed()&&order(...args);
  return slot.duty=duty
 }
 function activate(slot){
  if(slot.duty)slot.duty.restore(slot.seats.snapshot());
  active=slot;slot.idle=0;
  slot.a.crew=controller(slot)
 }
 for(const group of groups){
  if(!group.army||group.call)continue;
  for(const a of group.members){
   const seats=a.crew;
   if(!seats)continue;
   const slot={a,seats,group};
   slots.set(a.id,slot);
   seats.roadblock=(dt,blocker)=>{
    if(!blocker||active||dt<=0||a.driverOut||Math.abs(a.speed)>.25||a.stop>0||!free(a)||detached.has(slot)||
       group.state!=='out'||group.members.some(m=>m.away)||!g.player.alive||g.player.mode!=='walk'||!allowed()||
       g.player.pos.distanceToSquared(a.mesh.position)>70**2||g.ai.alert!=='calm'||g.city.life.alerted||g.city.occupation?.wanted)return false;
    activate(slot);g.city.requestSave?.();
    return slot.duty.roadblock(dt,blocker)
   }
  }
 }
 function custody(slot){
  const {prisoner,away}=slot.duty.snapshot();
  if(prisoner||away?.released)return {id:slot.a.id,prisoner,away}
 }
 function release(){
  if(!active)return;
  const {a,seats}=active;
  if(custody(active))detached.add(active);
  a.crew=seats;active=null;
  g.city?.requestSave?.()
 }
 function update(){
  // Street-post IDs remain stable after a group leaves. A vehicle can run
  // its next route, but cannot produce a second copy of a living prisoner.
  for(const slot of detached){
   slot.duty.roadblock(0,null);
   if(!custody(slot))detached.delete(slot)
  }
  if(active&&active.idle>2&&!active.duty.away&&active.seats.hp.every(h=>h===2)&&!custody(active))release()
 }
 function snapshot(){
  if(!active&&!detached.size)return;
  const saved={};
  if(detached.size)saved.custody=Array.from(detached,custody).filter(Boolean);
  if(active){
   const {a,group}=active;
   saved.id=a.id;saved.loop=loops.indexOf(a.road);saved.district=a.road.district;
   saved.members=group.members.map(m=>({id:m.id,s:m.s,shift:m.shift,speed:m.speed,
    health:m.health,fire:m.fire,stop:m.stop,blind:m.blind,crew:m.crew.snapshot()}))
  }
  return {reservation:saved}
 }
 function reset(saved){
  if(active)active.a.crew=active.seats;
  active=null;detached.clear();
  if(!saved)return;
  if(Array.isArray(saved.custody))for(const q of saved.custody.slice(0,slots.size)){
   const slot=slots.get(q?.id);
   if(!slot||q.id===saved.id||(!q.prisoner&&!q.away?.released))continue;
   controller(slot).restore({prisoner:q.prisoner,away:q.away?.released?q.away:null});
   detached.add(slot)
  }
  const slot=slots.get(saved.id),road=loops[saved.loop],rows=saved.members;
  if(!slot||!Number.isInteger(saved.loop)||!road||road.district!==saved.district||
     !Array.isArray(rows)||rows.length!==slot.group.members.length)return;
  const group=slot.group;
  if(!rows.every((r,i)=>r?.id===group.members[i].id&&[r.s,r.shift,r.speed,r.health,r.fire,r.stop].every(Number.isFinite)&&
    r.s>=0&&r.s<road.length&&r.health>=0&&r.health<=group.members[i].max&&r.crew))return;
  activate(slot);
  group.state='out';group.district=road.district;group.passed=true;
  group.members.forEach((a,i)=>{
   const r=rows[i];
   a.road=road;a.s=r.s;a.health=r.health;a.wreck=!r.health;a.away=false;a.detonate=null;
   a.fire=Math.min(9,Math.max(0,r.fire));a.speed=a.wreck?0:Math.max(-15,Math.min(20,r.speed));
   a.shift=Math.min(5,Math.max(-5,r.shift));a.stop=Math.min(15,Math.max(0,r.stop));
   a.held=false;a.smoke=a.veer=a.still=0;a.blind=readHeads(r.blind);
   a.mesh.material.color.setScalar(a.wreck?.04:.45+.55*a.health/a.max);
   if(a.glass)a.glass.visible=!a.wreck;
   const index=Math.floor(a.s/road.step)%road.pts.length;
   a.mesh.position.copy(road.pts[index]);a.dir.subVectors(road.pts[(index+1)%road.pts.length],a.mesh.position).normalize();
   a.crew.restore(r.crew)
  })
 }
 return {snapshot,reset,update,
  available(a){
   const slot=slots.get(a.id);
   if(slot?.a!==a||slot.group.state!=='out'||slot.group.busy||!free(a)||!allowed())return false;
   // Reservations persist a complete group. Never snapshot a half-retired
   // escort or recycle the missing slot into a saved convoy.
   if(active&&active!==slot&&active.group===slot.group)return false;
   // An investigator who has dropped his weapon can still call for
   // help until tied or released. An active driver has a separate gate.
   const guard=slot===active&&slot.duty.snapshot().away?.custody;
   return !guard||guard.tied||guard.released
  },
  detach(a){if(active?.a===a)release()},
  hold:group=>active?.group===group&&active.duty.away,
  retire(group){if(active?.group===group)release()}
 }
}
