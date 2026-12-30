import {Vector3} from 'three';
import {clearSight} from './street-sight.js';

// Give the player a reason when a boxed-in cab is still defended. Reveal
// neither the position of an unseen soldier nor his identity.
export function cover(g,a,except){
 const origin=a.mesh.position,traffic=g.city.life.traffic,escort=traffic[a.i===0?1:0];
 if(a.extra&&traffic.some(b=>b!==a&&(b.i<2||b.army)&&!b.away&&!b.wreck&&!b.captured&&!b.crew?.empty&&
    origin.distanceToSquared(b.mesh.position)<42**2))return 'Escort nearby';
 if(!a.extra&&escort&&escort!==a&&!escort.wreck&&!escort.captured&&!escort.crew?.empty&&origin.distanceToSquared(escort.mesh.position)<42**2)return 'Escort nearby';
 if(g.ai.enemies.some(e=>e!==except&&e.alive&&!e.yielded&&!e.asleep&&!e.held&&!e.disarmed&&
    (e.pos.distanceToSquared(origin)<30**2||except&&e.pos.distanceToSquared(except.pos)<30**2)))return 'Backed by troops';
 return null
}

const delta=new Vector3(),chest=new Vector3();
// Only the co-driver absorbed in examining the obstruction can be
// surprised. A shouted order is audible and will make him turn around.
export function holdUp(g,a,e,eye,ray,started){
 if(!e.alive||e.held||e.disarmed||e.asleep||e.script||e.state==='combat'||e.state==='alarm'||
    g.ai.debug.yields.will(e)<.95||g.city.life.alerted||g.city.occupation?.wanted)return false;
 if(!started){
  if(!e.checkingVan||e.state!=='post'||e.awareness>.15||e.sees>0||g.ai.alert!=='calm')return false;
  const {x,z}=delta.subVectors(eye,e.pos);
  if(x*Math.sin(e.yaw)+z*Math.cos(e.yaw)<.45*Math.hypot(x,z))return false
 }
 chest.copy(e.pos);chest.y+=1.12;
 const d=delta.subVectors(chest,eye).length();
 if(d>4||d<.65||delta.dot(ray)<d*Math.cos(.025+.25/d)||cover(g,a,e))return false;
 return clearSight(g,eye,chest)&&!g.vehicles?.raycast?.(eye,ray,d-.1)
}
