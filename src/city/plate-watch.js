import {clearSight} from './street-sight.js';
import {unlit} from '../vehicles/headlights.js';
// A refusal puts one registration on the carrier's radio. This is separate
// from the watch desk's general plate record, which also includes sightings.
// No live coordinates travel over the radio and the match itself adds no heat.
import {Vector3} from 'three';
import {postDistrict} from './territories.js';

const districts=new Set(['liberty','rustaveli','vera','mast']);
export function installPlateWatch(g){
 const {player:p,bus}=g,from=new Vector3(),to=new Vector3();
 let notice=null,scan=0,exposure=0,tracking=false,engaged=false;
 const roaming=()=>g.world.uptown?.survey&&g.mission?.id==='stairs'&&g.story?.roaming;
 const silent=id=>g.city.forts?.offline?.('radio')||g.city.resistance?.jammed?.(id)||
  g.city.territories?.liberated?.(id);
 function clear(){
  notice=null;scan=exposure=0;tracking=engaged=false
 }
 const gone=()=>g.city.life?.traffic?.[0]?.captured;
 bus.on('vehicle:seized',e=>{if(e.from==='boulevard-apc')clear()});
 function decision(stage,check){
  const id=check.car.id;
  if(stage==='cleared'&&notice?.id===id){clear();return}
  if(stage!=='refused'||gone()||!roaming()||!id||tracking&&notice.id===id)return;
  const district=postDistrict(check.post);
  if(!districts.has(district)||silent(district))return;
  clear();notice={id,district,left:120}
 }
 function valid(){
  return !!notice&&g.vehicles?.mine?.id===notice.id&&p.alive&&!p.hidden&&
   g.city.life?.turretReady&&!g.city.life.alerted&&!silent(notice.district)
 }
 function visible(){
  const a=g.city.life.traffic[0],pos=g.vehicles.mine.body.pos;
  if(!a?.crew||a.captured||a.crew.empty||a.wreck||a.gunnerOut)return false;
  from.copy(a.mesh.position);from.y+=2.45;
  to.copy(pos);to.y+=.65;
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
  // Read a passing plate only in front or just alongside. Once identified,
  // the existing rotating turret can follow it to the end of its normal arc.
  // Blackout helps with initial recognition only. A crew already reading
  // the plate must actually lose sight to drop the challenge.
  let range=65;
  if(!tracking&&unlit(g.vehicles.mine)&&g.city.weather?.daylight<.16)
   range=g.city.grid?.darkAt?.(pos)?22:38;
  if(!engaged&&(d>range||dx*a.dir.x+dz*a.dir.z<-.22*d))return false;
  return from.distanceToSquared(to)<85**2&&Math.abs(to.y-from.y)<3+.45*d&&clearSight(g,from,to)
 }
 function update(dt,tracked){
  if(!notice)return;
  if((notice.left-=dt)<=0||!roaming()||tracked!==notice.id||silent(notice.district))return clear();
  if(!valid()){
   if(tracking)clear();
   return
  }
  // A passing patrol polls at most ten times a second. During the brief
  // warning, losing sight cancels the order immediately, even behind a wall.
  if(!tracking&&(scan-=dt)>0)return;
  scan=.1;
  if(!visible()){
   if(tracking)clear();
   return
  }
  const {id,district}=notice;
  if(!tracking){
   tracking=true;
   g.ui?.toast?.('APC checking your plate · Break sight or exit now','warn');
   bus.emit('city:plateWarning',{id,district});
   return
  }
  if(!engaged&&(exposure+=dt)>=1.5){
   engaged=true;
   bus.emit('city:plateMatched',{id,district})
  }
 }
 return {decision,update,
  // Traffic runs before the watch desk. Never transfer the previous frame's
  // permission to an unmarked vehicle or to a driver who just stepped out.
  get tracking(){return tracking&&valid()},
  get engaged(){return engaged&&valid()},
  snapshot:()=>notice&&!tracking?{...notice}:undefined,
  restore(s,tracked,seconds){
   clear();
   if(!gone()&&g.world.uptown?.survey&&tracked&&s?.id===tracked&&districts.has(s.district)&&
    Number.isFinite(s.left)&&s.left>0&&seconds>0){
    notice={id:tracked,district:s.district,left:Math.min(s.left,seconds,120)}
   }
  }}
}
