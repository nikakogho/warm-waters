// Staged mechanical disablement & emergency crew bail-out for military convoy vehicles (trucks & APCs).
// Shooting the exposed engine block or side fuel tank deals bonus damage, triggers heavy smoke & limp speed,
// stalls the vehicle with a burning cook-off countdown, and forces surviving cab crew to bail out on foot.
import * as THREE from 'three';

const COOKOFF_TIME=7.5;
const up=new THREE.Vector3(0,1,0);

export const engineMax=a=>(a.i===0||a.army==='apc')?140:85;

// Check if a local-space bullet hit struck the military vehicle's engine block or exposed fuel tank.
export function isEngineWeakpoint(a,local){
 if(!local)return false;
 const apc=a.i===0||a.army==='apc',lorry=a.i===1||a.army==='truck';
 if(lorry){
  // Ural front engine hood/grille (+Z forward) OR exposed side saddle fuel tank.
  const hood=local.z>1.35&&local.y>.45&&local.y<2.05&&Math.abs(local.x)<1.1;
  const fuel=Math.abs(local.x)>.78&&local.z>-.95&&local.z<1.15&&local.y>.25&&local.y<1.25;
  return hood||fuel
 }
 if(apc){
  // BTR rear engine louver deck (-Z rear) OR side fuel cell panels.
  const deck=local.z<-1.10&&local.y>.75;
  const fuel=Math.abs(local.x)>.95&&local.z<-.25&&local.y>.35&&local.y<1.35;
  return deck||fuel
 }
 return false
}

export function initEngineState(a){
 const army=a.i<2||!!a.army;
 a.engineMax=army?engineMax(a):0;
 a.engineHp=a.engineMax;
 a.engineLimp=false;
 a.engineDead=false;
 a.cookoff=0;
 a.bailed=false
}

// Spawn surviving cab crew onto the street beside the burning vehicle as live combat enemies.
export function bailCrew(g,a,by='player'){
 if(a.bailed||a.wreck||a.captured)return 0;
 a.bailed=true;
 const snap=a.crew?.snapshot?.();
 const liveSeats=[];
 if(snap){
  if(snap.driver>0)liveSeats.push({role:'driver',side:-1});
  if(snap.second>0)liveSeats.push({role:'gunner',side:1})
 }
 // Clear seated figures inside the cab so there are never duplicate soldiers.
 a.crew?.destroy?.(by);
 const spawned=[];
 const p=a.mesh.position,dir=a.dir||new THREE.Vector3(0,0,1);
 const rightX=dir.z,rightZ=-dir.x;
 for(let i=0;i<liveSeats.length;i++){
  const s=liveSeats[i];
  const off=(a.width||1.3)+1.15;
  const dest=new THREE.Vector3(p.x+rightX*s.side*off,p.y,p.z+rightZ*s.side*off);
  const spec={
   id:`bail-${a.id}-${i}-${Math.floor((g.time||0)*10)}`,
   type:s.role==='gunner'&&(a.i===0||a.army==='apc')?'heavy':'rifleman',
   pos:dest,
   yaw:Math.atan2(-(g.player?.pos?.x-dest.x||0),-(g.player?.pos?.z-dest.z||1)),
   district:a.district||'rustaveli',
   patrol:[]
  };
  const e=g.ai?.deployPost?.(spec,a)??g.ai?.make?.(spec,dest,true);
  if(e){
   if(g.player?.pos&&e.mem){e.mem.pos.copy(g.player.pos);e.mem.known=true;e.mem.t=g.time||0}
   g.ai?.engage?.(e,{quiet:false});
   spawned.push(e)
  }
 }
 g.bus?.emit?.('city:convoyDisabled',{id:a.id,pos:p.clone(),bailed:spawned.length,by});
 return spawned.length
}

export function damageEngine(g,a,amount,point,by='player'){
 if(!(a.engineMax>0)||a.wreck||a.captured||amount<=0)return false;
 if(a.engineHp===undefined)initEngineState(a);
 const prev=a.engineHp;
 a.engineHp=Math.max(0,a.engineHp-amount);
 if(point){
  g.weapons?.fx?.puffs?.(point,'metal',up,1.5);
  g.weapons?.fx?.smoke?.(point,.7,.18)
 }
 if(!a.engineLimp&&a.engineHp<=a.engineMax*.5&&a.engineHp>0){
  a.engineLimp=true;
  if(by==='player')g.ui?.toast?.('Engine damaged · Convoy slowing','good')
 }
 if(prev>0&&a.engineHp===0){
  a.engineDead=true;
  a.engineLimp=true;
  a.stop=Math.max(a.stop||0,COOKOFF_TIME+4);
  a.cookoff=COOKOFF_TIME;
  a.fire=Math.max(a.fire||0,COOKOFF_TIME);
  if(a.mesh?.position)g.weapons?.smoke?.deploy?.(a.mesh.position,{id:'convoy:'+a.id,radius:5.2,dur:6.0,dense:false});
  const bailed=bailCrew(g,a,by);
  if(by==='player')g.ui?.toast?.(bailed?'Engine disabled · Crew bailing out!':'Engine disabled · Vehicle burning','good');
  return true
 }
 return false
}

export function salvageEngine(g,a){
 if(!a||!a.engineDead||a.wreck||a.captured)return false;
 a.engineDead=false;
 a.engineLimp=false;
 a.cookoff=0;
 a.fire=0;
 a.stop=0;
 a.engineHp=Math.max(25,Math.round((a.engineMax||85)*.45));
 a.health=Math.max(a.health||0,Math.round((a.max||225)*.4));
 g.audio?.playAt?.('impact_metal',a.mesh?.position||g.player?.pos,{volume:.75,pitch:.8});
 g.ui?.toast?.('Engine patched & fire doused · Vehicle salvageable!','good');
 g.bus?.emit?.('city:convoySalvaged',{id:a.id,pos:a.mesh?.position?.clone?.()});
 return true
}

export function stepDisabledVehicle(g,a,dt,onCookoff){
 if(!a.engineDead||a.wreck||a.captured)return;
 a.stop=Math.max(a.stop||0,2);
 if(a.mesh?.position)g.weapons?.smoke?.deploy?.(a.mesh.position,{id:'convoy:'+a.id,radius:5.2,dur:3.5,dense:false});
 if(a.cookoff>0){
  a.cookoff=Math.max(0,a.cookoff-dt);
  if(a.cookoff===0)onCookoff(a)
 }
}
