// The garage already limits dynamic ray queries to actual weapon code.
// Extend that query with the moving meshes. Resolve damage on the winning
// impact only, so a vehicle behind a closer enemy or wall is not hit.
import * as T from 'three';
import {installCrew} from './crew.js';
import {fleetGeometry} from '../vehicles/fleet.js';
import {bare} from '../vehicles/army.js';
import {HULL} from '../vehicles/tune.js';
import {breakHead,readHeads} from '../vehicles/headlights.js';
import {patrolCrew} from './army-traffic.js';
import {initEngineState,isEngineWeakpoint,damageEngine,salvageEngine,stepDisabledVehicle} from './convoy-disable.js';
// Raycaster descends invisible parents. Ignore folded, dismounted and
// hidden LOD branches before deciding whether the hull or a person won.
function exposed(hit){
 for(let m=hit.object;m;m=m.parent)if(!m.visible||m.userData.inactive)return false;
 return true
}
const ids=['boulevard-apc','boulevard-truck','saloon','taxi','compact'];
const health=[390,225,130,130,130];
const clamp=T.MathUtils.clamp;
export function installConvoy(g,traffic,react){
 const {vehicles:S,bus,weapons:W}=g,impacts=new WeakMap(),local=new T.Vector3(),back=new T.Matrix4(),caster=new T.Raycaster();
 const d=new T.Vector3(),fx=W.fx;
 const paint=a=>{
  a.mesh.material.color.setScalar(a.wreck?.04:.45+.55*a.health/a.max);
  if(a.glass)a.glass.visible=!a.wreck
 };
 const helm=bare(fleetGeometry('helm','near'));
 let weapon='',foe=false,riding;
 for(const a of traffic){
  a.id=a.id||ids[a.i];a.health=a.max=a.army?health[a.army==='apc'?0:1]:health[a.i]??130;a.fire=a.smoke=a.stop=a.shift=0;
  a.speed=8;a.wreck=false;initEngineState(a);
  const m=a.mesh.material=a.mesh.material.clone();
  for(const child of a.mesh.children)child.material=m;
  if(a.army)a.crew=patrolCrew(g,a,helm,a.army==='truck'?riding??=bare(fleetGeometry('helm-passenger','near')):helm);
  if(a.i<2)a.crew=installCrew(g,a,helm,a.i===1?bare(fleetGeometry('helm-passenger','near')):helm);
 }
 if(S?.raycast){
  // The existing car impact emits sparks without leaving a decal floating
  // in space as the vehicle moves away. Bolts still treat the skin as metal.
  const impact=fx.impact;
  if(impact)fx.impact=function(p,n,s,k){
   const hit=impacts.get(p);
   if(hit?.part&&fx.flesh)return fx.flesh(p,hit.direction);
   return impact.call(this,p,n,hit?'car':s,k)
  };
  const staticCars=S.raycast;
  function trace(o,dir,max,optics){
   let result=staticCars.call(S,o,dir,max);
   caster.set(o,d.copy(dir).normalize());caster.far=result?.distance??max;
   caster.near=.005;
   for(const a of traffic){
    const m=a.mesh;
    if(o.distanceToSquared(m.position)>(caster.far+6)**2||!m.visible)continue;
    if(optics&&caster.ray.distanceSqToPoint(m.position)>36)continue;
    m.updateWorldMatrix(true,true);
    const h=caster.intersectObject(m,true).find(exposed);
    if(!h)continue;
    let part=h.object;
    while(part!==m&&part.userData.seat===undefined&&!part.userData.rider)part=part.parent;
    // Near skinned and distant fallback meshes share the seat's userData.
    while(part.parent&&part.parent.userData===part.userData)part=part.parent;
    const {seat,rider}=part.userData;
    if(optics){
     caster.far=h.distance;
     result={distance:h.distance,point:h.point,vehicle:a,seat:part.userData.changing?undefined:seat,rider};
     continue
    }
    const crew=seat===undefined&&!rider?null:{seat,rider,direction:d.clone(),distance:h.distance,
     part:part.worldToLocal(local.copy(h.point)).y>(rider?2.21:.46)?'head':'body'};
    impacts.set(h.point,{a,...crew,turret:h.object.name==='Boulevard turret'});
    caster.far=h.distance;
    result={point:h.point,distance:h.distance,...(crew&&{crewSeat:seat,convoy:a.id}),surface:'metal',normal:h.face.normal.clone().transformDirection(h.object.matrixWorld)}
   }
   return result
  };
  // Same visible triangles as a shot, without creating an impact receipt.
  S.raycast=(o,dir,max)=>trace(o,dir,max,false);
  S.scanSeat=(o,dir,max)=>trace(o,dir,max,true);
  const enemyFire=W.enemyFire;
  W.enemyFire=function(...args){
   foe=true;try{return enemyFire.apply(this,args)}finally{foe=false}
  }
 }
 function hit(a,amount,by,turret=false){
  if(a.captured||a.away||a.wreck||amount<=0)return;
  a.health=Math.max(0,a.health-amount);
  a.wreck=a.health===0;paint(a);
  const pos=a.mesh.position.clone(),id=a.id;
  const army=a.i<2||!!a.army;
  if(army)bus.emit('city:convoyHit',{id,pos,by,health:a.health});
  if(a.wreck){
   a.speed=0;a.fire=9;a.crew?.destroy(by);a.raidCargo?.destroy();
   // Defer blast until after the projectile loop. A rocket and a burning
   // neighbour must not recursively explode the same hull twice.
   a.detonate=by;
   // the reward for the supply convoy is paid for its own two vehicles only
   if(army)bus.emit('city:convoyDown',{id:a.army?undefined:id,pos,by});
   else bus.emit('city:trafficWreck',{id,pos,by})
  }
  react(a,turret,by);
 }
 bus.on('shot',e=>{if(e.by==='player')weapon=e.weapon});
 bus.on('impact',({point})=>{
  const h=impacts.get(point);if(!h||h.a.captured)return;
  impacts.delete(point);
  // A headlight shot out stays out. The hull takes the bullet as before.
  let weak=false;
  if(!h.part&&!h.turret&&!h.a.wreck){
   local.copy(point).applyMatrix4(back.copy(h.a.mesh.matrixWorld).invert());
   const lost=breakHead(h.a,h.a.lamps?.at?.(local)||0);
   weak=isEngineWeakpoint(h.a,local);
   if(lost)g.ai?.noise?.(point.clone(),10,'glass')
  }
  const damage=foe?HULL.bullet.enemy:(HULL.bullet[weapon]||9);
  if(h.part){
   const by=foe?'enemy':'player';
   const t=g.city?.life?.transport;
   const cargo=t?.truck===h.a?t:h.a.raidCargo;
   const result=h.rider?cargo?.hitRider(h.rider,damage):h.a.crew.hit(h.seat,damage,by);
   if(h.rider&&result){
    if(result.killed)bus.emit('city:riderDown',{id:h.rider,truck:h.a,by});
    g.city.requestSave?.()
   }
   if(result&&!foe){
    if(g.stats)g.stats.hits=(g.stats.hits||0)+1;
    bus.emit('weapon:hit',{part:h.part,killed:result.killed,distance:h.distance})
   }
   bus.emit('city:convoyHit',{id:h.a.id,pos:h.a.mesh.position.clone(),by,health:h.a.health});
   react(h.a,false,by,true);return
  }
  const by=foe?'enemy':'player';
  if(weak){const justDisabled=damageEngine(g,h.a,damage*1.4,point,by);if(justDisabled&&!h.a._patchBound&&g.player?.addInteractable){h.a._patchBound=true;const v=h.a,p=g.player;p.addInteractable({kind:'salvage-engine',id:'patch-engine:'+v.id,pos:v.mesh.position,once:false,low:true,hold:1.5,radius:4.5,text:'Patch engine & douse fire',enabled:()=>!v.captured&&!v.wreck&&!!v.engineDead&&v.cookoff>0&&p.mode==='walk'&&p.grounded&&!p.handsBusy,onUse(){salvageEngine(g,v)}})}}
  hit(h.a,damage*(h.turret?1.6:weak?1.35:h.a.i===0||h.a.army==='apc'?.82:1),by,h.turret)
 });
 bus.on('explosion',({pos,radius=6,by='player'})=>{
  for(const a of traffic){
   if(a.captured||a.away||a.wreck)continue;
   const m=a.mesh,p=m.worldToLocal(pos.clone());
   const dist=Math.hypot(Math.max(0,Math.abs(p.x)-a.width),Math.max(0,Math.abs(p.z)-a.half),Math.max(0,p.y-(a.i===1||a.army==='truck'?3:2),-p.y));
   if(dist>=radius)continue;
   if(dist>1&&!g.physics.lineOfSight(pos,m.position.clone().setY(m.position.y+1)))continue;
   hit(a,(radius>7.5?460:255)*(1-dist/radius),by)
  }
 });
 // The actual hull follows the road even when restored from a checkpoint.
 // Keep references to its live position and bind one reward to each vehicle.
 if(g.player?.addInteractable)bus.on('reset',()=>{
  for(const a of traffic.slice(0,2)){
   const key='salvage:'+a.id,p=g.player;a._patchBound=false;
   const available=()=>!a.captured&&a.wreck&&a.fire<=0&&!a.detonate&&p.mode==='walk'&&p.grounded&&
    !p.handsBusy&&!g.city.progression.claimed(key);
   p.addInteractable({kind:'salvage',id:key,pos:a.mesh.position,once:false,low:true,hold:2.4,
    radius:4.7,text:a.i?'Search transport for tools':'Search carrier for dispatch papers',
    enabled:()=>{
     if(!available())return false;
     const dx=p.pos.x-a.mesh.position.x,dz=p.pos.z-a.mesh.position.z;
     return Math.abs(dx*a.dir.z-dz*a.dir.x)<a.width+1.55
    },
    onUse(){
     if(!available())return;
     const w=g.city.progression;
     if(!w.award(key,{xp:60,cash:a.i?35:65,influence:6,district:'rustaveli'}))return;
     if(a.i&&w.award('tools:utility',{}))g.ui.toast('Insulated tools · Trip yellow street breakers at night','good');
     else g.ui.toast(a.i?'Recovered spare parts':'Dispatch papers delivered to the resistance','good');
     g.city.requestSave()
    }
   })
  }
 });
 function update(dt){
  weapon='';
  for(const a of traffic){
   if(a.captured||a.away)continue;
   const m=a.mesh,p=m.position;
   a.crew?.update(dt);
   stepDisabledVehicle(g,a,dt,v=>hit(v,v.health,'player'));
   if(a.detonate){
    const by=a.detonate;a.detonate=null;
    W.explode?.(p.clone().setY(p.y+.9),a.i<2||a.army?5.5:3.5,105,by)
   }
   if(a.health>=a.max*.62&&!a.engineLimp&&!a.engineDead)continue;
   a.fire=Math.max(0,a.fire-dt);
   if(!m.visible||a.wreck&&!a.fire)continue;
   if((a.smoke-=dt)>0)continue;
   a.smoke=a.fire?.06:.08+.35*a.health/a.max;
   const apc=a.i===0||a.army==='apc',lorry=a.i===1||a.army==='truck';
   const engine=p.clone().addScaledVector(a.dir,apc?-1.8:lorry?2.8:1.5);
   engine.y+=apc?1.95:lorry?1.86:1;
   fx.smoke?.(engine,.8,a.fire?.09:.32);
   if(a.fire)fx.flame?.(engine,1.2,1)
  }
 }
 // Patrols are not saved: after loading new ones are on the road wherever the district is still occupied.
 const snapshot=()=>traffic.filter(a=>!a.extra).map(({id,health,fire,speed,s,shift,stop,crew,captured,blind})=>({id,...(blind?{lamps:blind}:{}),...(captured?{captured:true}:{}),health,fire,speed,s,shift,stop,...(crew?{crew:crew.snapshot()}:{})}));
 function restore(saved,primaryLength,distance){
  for(const a of traffic){
   if(a.extra)continue;
   const length=a.road?.length??primaryLength;
   const q=Array.isArray(saved)?saved.find(v=>v?.id===a.id):null;
   const value=(field,min,max,def=0)=>Number.isFinite(q?.[field])?clamp(q[field],min,max):def;
   a.health=value('health',0,a.max,a.max);a.wreck=!a.health;a.blind=readHeads(q?.lamps);
   initEngineState(a);if(a.wreck)a.engineHp=0;
   a.captured=a.i<2&&!a.wreck&&q?.captured===true;
   paint(a);a.crew?.restore(a.captured?{...q?.crew,driver:0,second:0,wait:0}:q?.crew);
   a.fire=value('fire',0,9);a.detonate=null;
   a.speed=a.wreck?0:value('speed',0,16,8);a.stop=value('stop',0,15);
   a.s=value('s',0,length,(distance+a.offset+length)%length);a.shift=value('shift',-4,4)
  }
 }
 return {update,hit,snapshot,restore}
}
