import {Vector3} from 'three';
import {clearSight} from './street-sight.js';
import {cabWindow,seats} from '../vehicles/army.js';

// Driveable cars use -Z forward. This military traffic mesh faces +Z,
// so the driver, steering wheel and open side window are on local +X.
export function driverExit(g,a){
 const paths=g.ai?.debug?.paths;
 if(!paths||a.i!==1&&a.i!==0&&!a.army)return null;
 const point=(x,z)=>a.mesh.localToWorld(new Vector3(x,0,z));
 const carrier=a.i===0||a.army==='apc';
 const target=carrier?point(2.65,1.55):point(2.45,1.25),step=carrier?point(1.94,1.55):point(1.56,1.42);
 const p=paths.snap(target,new Vector3(),2);
 if(!p||p.distanceToSquared(target)>.8**2||Math.abs(p.y-target.y)>.5||
    p.distanceToSquared(point(1.32,-.1))<1||
    !paths.ok(p.x,p.y,p.z)||!paths.clear2(step,p))return null;
 const local=a.mesh.worldToLocal(p.clone());
 if(local.x<(carrier?2.08:1.95)||local.z<.72||local.z>(carrier?2.35:1.98))return null;
 // The static nav doesn't account for cars, traffic or people. Test the
 // step as well as the landing, so a blocker can't sit between the two.
 function occupied(q,axis,w,h){
  const dx=axis?.x??0,dz=axis?.z??1;
  for(const at of [step,p]){
   if(Math.abs(at.y-q.y)>2.8)continue;
   const x=at.x-q.x,z=at.z-q.z;
   if(Math.abs(x*dz-z*dx)<w+.48&&Math.abs(x*dx+z*dz)<h+.48)return true
  }
  return false
 }
 const life=g.city?.life;
 for(const b of life?.traffic??[])if(b!==a&&occupied(b.mesh.position,b.dir,b.width,b.half))return null;
 for(const {body:b} of g.vehicles?.cars??[])if(occupied(b.pos,b.B,...(b.kit?.extents??[1,2.2])))return null;
 const near=q=>q&&(q.distanceToSquared(p)<1||q.distanceToSquared(step)<.75**2);
 if(near(g.player.pos)||g.ai.enemies?.some(e=>e.alive&&near(e.pos)))return null;
 for(const people of [life?.walkers,life?.crossings,g.city?.residents?.people]){
  for(const w of people??[]){
   if(w.actor?.root.visible&&near(w.actor.root.position))return null;
   if(w.actors?.some(v=>v?.root.visible&&near(v.root.position)))return null
  }
 }
 return p
}

// where the driver's head is, and his side window: plane x, heights, along z
const built={head:[.51,2.411,1.56],x:1.11,y:[1.96,2.75],z:[1.12,2.08]};
const head=new Vector3(),origin=new Vector3(),direction=new Vector3(),delta=new Vector3();
export function aimedAtDriver(g,a,eye,ray){
 if(a.i!==1&&a.i!==0&&!a.army||!a.mesh.visible||eye.distanceToSquared(a.mesh.position)>13**2)return false;
 const m=a.mesh,cab=cabWindow()||built;
 if(a.i===0||a.army==='apc'){
  // The carrier has an open hatch, not a side window. Require a direct
  // hit on this driver's exposed head above the actual armour.
  head.fromArray(seats('apc')?.[0]||[.65,1.572,1.12]);head.y+=.63;
  m.localToWorld(head);
  const d=eye.distanceTo(head);
  if(d<2.5||d>9||delta.copy(ray).normalize().multiplyScalar(d).add(eye).distanceToSquared(head)>.21**2)return false;
  const hit=g.vehicles?.raycast?.(eye,ray,d+.26);
  return hit?.crewSeat===0&&hit.convoy===a.id&&hit.point.distanceToSquared(head)<.27**2&&clearSight(g,eye,hit.point)
 }
 head.fromArray(cab.head);
 m.worldToLocal(origin.copy(eye));
 const distance=delta.subVectors(head,origin).length();
 if(distance<2.5||distance>9||origin.x<=1.16)return false;
 direction.copy(ray).normalize();
 m.worldToLocal(delta.copy(eye).add(direction)).sub(origin);
 if(delta.x>=0)return false;
 // Reject shots through the front glass, side pillars and door panel.
 const t=(cab.x-origin.x)/delta.x,y=origin.y+t*delta.y,z=origin.z+t*delta.z;
 if(y<cab.y[0]||y>cab.y[1]||z<cab.z[0]||z>cab.z[1])return false;
 if(delta.multiplyScalar(distance).add(origin).distanceToSquared(head)>.18**2)return false;
 // Only query the fleet after the cheap tests. The convoy's nearest-hit
 // query includes the real driver's face, helmet, window frame and mirrors.
 const hit=g.vehicles?.raycast?.(eye,direction,distance+.2);
 if(!hit?.point||hit.car||hit.convoy&&(hit.convoy!==a.id||hit.crewSeat!==0))return false;
 m.worldToLocal(delta.copy(hit.point));
 return delta.y>head.y-.161&&delta.distanceToSquared(head)<.18**2&&clearSight(g,eye,hit.point)
}
