// A tip changes only the existing short stop. Do not reset a shop timer,
// rush a crossing or borrow either hand from the umbrella, bag or paper.
import {Vector3} from 'three';
import {clearSight} from './street-sight.js';

export function hearCourier(w){
 if(w.cross||w.watch||w.browsing||w.resting||w.held||w.fear||w.paper&&w.chat)return;
 w.wait=Math.max(w.wait||0,2);
 w.courier={t:0,look:new Vector3()}
}
export function endCourier(w){
 if(!w.courier)return;
 w.actors[0]?.aimAt?.(null);
 w.courier=null
}

// Sample only once, when the listener turns. The look stays on the place
// they saw, never tracking a soldier through the next wall.
function glance(g,w,at,look){
 const eye=at.clone();eye.y+=1.55;
 let near=22**2,guard;
 for(const e of g.ai?.enemies||[]){
  if(!e.alive||e.held||e.yielded||e.tied)continue;
  const d=at.distanceToSquared(e.pos);
  if(d>3**2&&d<near&&Math.abs(e.pos.y-at.y)<3){near=d;guard=e}
 }
 if(guard){
  look.copy(guard.pos);look.y+=1.48;
  if(clearSight(g,eye,look))return
 }
 const ahead=w.phase>w.span?-6:6;
 look.set(at.x+w.dx*ahead,eye.y,at.z+w.dz*ahead)
}

export function courierLook(g,w,dt){
 const cue=w.courier;
 if(!cue)return;
 cue.t+=dt;
 if(cue.t>=2||w.fear||w.watch||w.held||w.browsing||!w.wait)return endCourier(w);
 const a=w.actors[0],at=a.root.position,{look,t}=cue;
 if(t<1.18){
  look.copy(g.player.pos);
  // A small nod after the body has had time to turn, even from behind.
  const dip=Math.max(0,1-Math.abs(t-.88)/.2);
  look.y+=1.56-.32*Math.max(1,Math.hypot(look.x-at.x,look.z-at.z))*dip
 }else if(!cue.glanced){
  glance(g,w,at,look);cue.glanced=true;cue.yaw=a.root.rotation.y
 }
 a.aimAt?.(look);
 const yaw=Math.atan2(at.x-look.x,at.z-look.z);
 if(!cue.glanced)return yaw;
 // A glance leads with the eyes. Keep the feet largely facing the player.
 const d=yaw-cue.yaw;
 return cue.yaw+Math.max(-.85,Math.min(.85,Math.atan2(Math.sin(d),Math.cos(d))))
}
