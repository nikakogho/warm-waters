import {Vector3} from 'three';
import {yawTo} from './types.js';
import {startSearch} from './calm.js';

// The field transport carries one reserve pair. Land both outside the rear
// wheels. Reject the whole deployment if either side is occupied or off nav.
export function unload(A,truck,report,serial){
 const g=A.ctx;
 if(!A.running||!g.world.MAP?.city||!g.story.roaming||g.mission.id!=='stairs'||
    serial>=3||truck?.i!==1||truck.captured||truck.wreck||truck.speed>.3)return 0;
 const x=truck.dir.z,z=-truck.dir.x,base=truck.mesh.position;
 const people=[];
 for(const i of [0,1]){
  const id='watch-'+serial+'-'+i;
  const side=i?1:-1;
  const exit=base.clone().addScaledVector(truck.dir,-3.45);
  exit.x+=side*.58*x;exit.z+=side*.58*z;exit.y+=1.05;
  const q=base.clone().addScaledVector(truck.dir,-4.65);
  q.x+=side*1.35*x;q.z+=side*1.35*z;
  const at=A.paths.snap(q,new Vector3(),2);
  if(!at||at.distanceToSquared(q)>1.15||g.player.pos.distanceToSquared(at)<9||
    A.enemies.some(e=>e.id===id||e.alive&&e.pos.distanceToSquared(at)<1.3)||
    g.city.life.traffic.some(b=>b!==truck&&!b.captured&&at.distanceToSquared(b.mesh.position)<(b.half+.85)**2)||
    g.vehicles?.cars?.some(c=>at.distanceToSquared(c.body.pos)<4**2)||
    !A.los(exit,at.clone().setY(at.y+1)))return 0;
  people.push({id,exit,at})
 }
 const team=people.map(({id,exit,at})=>{
  const e=A.make({id,type:'rifleman',yaw:yawTo(exit,at)},at,true);
  e.egress={exit,at,t:0};
  e.pos.copy(exit);e.eye.copy(exit);e.eye.y+=1.1;
  return e
 });
 startSearch(A,report,team);
 truck.stop=Math.max(truck.stop,4);
 g.bus.emit('city:unloaded',{pos:base.clone(),target:report.clone(),ids:team.map(e=>e.id)});
 return team.length
}

// A short drop from the tailboard, then crouch on impact. Existing hit zones
// stay on the moving actor and movement takes over at the exact snapped cell.
export function dismount(e,dt){
 const q=e.egress;
 q.t+=dt;
 const u=Math.min(q.t/.46,1);
 e.pos.lerpVectors(q.exit,q.at,u);
 e.pos.y+=(q.exit.y-q.at.y)*u*(1-u);
 e.crouch=true;e.actor.setMove?.(u<1?1.5:0,0,true);
 e.eye.copy(e.pos);e.eye.y+=1.1;
 if(q.t>.72){e.crouch=false;e.egress=null;e.pt=0}
}
