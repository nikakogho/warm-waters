import {R,STEP} from './motor.js';

// Free-roam routes. Check the same three segments followed by the player:
// rise in front of the edge, cross with legs drawn up and settle on support.
// All queries are against the static collision world. Do not change motor.s,
// which is still the player's actual support while a prompt is being drawn.
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>t*t*(3-2*t);
const pad=1.2; // matches movement.recover
export function streetLedge(ctx,P,motor,stand){
 const {physics,world}=ctx,A=P.pos.clone(),B=A.clone(),D=A.clone(),side=A.clone();
 const sample=(o,s,y)=>{o.copy(P.pos).addScaledVector(D,s);o.y=y;return o};
 const floor=(o,top,depth)=>{
  const h=motor.down(o.x,top,o.z,depth);
  return h&&Math.abs(h.face.normal.y)>.79&&physics.surfaces[physics.surf[h.faceIndex]]!=='glass'?h.point.y:null
 };
 function clear(end,peak){
  const bounds=world.bounds;
  if(bounds&&(end.x<bounds.min.x+pad||end.x>bounds.max.x-pad||end.z<bounds.min.z+pad||
    end.z>bounds.max.z-pad||end.y<bounds.min.y||peak+stand>bounds.max.y))return false;
  // Both vertical sweeps are single tall capsules. The head passes below
  // the obstacle's usual standing clearance while the knees are tucked.
  const head=peak+1.49;
  if(!motor.fits(P.pos,head-P.pos.y,.005)||!motor.fits(end,Math.max(stand,head-end.y),.005))return false;
  const steps=Math.ceil(Math.hypot(end.x-P.pos.x,end.z-P.pos.z)/.14);
  for(let i=1;i<steps;i++){
   B.lerpVectors(P.pos,end,i/steps);
   B.y=peak-STEP+.03;
   if(!motor.fits(B,head-B.y,.005))return false
  }
  // Reject isolated spikes and window ledges without room for both feet.
  for(const offset of [-.2,.2]){
   B.copy(end).addScaledVector(side,offset);
   const foot=floor(B,end.y+.21,.42);
   if(foot===null||Math.abs(foot-end.y)>.18)return false
  }
  return true
 }
 return function probe(){
  if(P.handsBusy||P.sliding||P.rockLock||P.vel.y< -6.5)return null;
  D.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));side.set(D.z,0,-D.x);
  const y=P.pos.y,reach=P.grounded?2.25:1.9;
  let edge=Infinity;
  for(const height of [.59,1.06,1.58,2.1]){
   if(height>reach)break;
   const r=physics.raycast(sample(A,0,y+height),D,1.02);
   if(r&&Math.abs(r.normal.y)<.4&&r.normal.dot(D)<-.58&&r.distance<edge)edge=r.distance
  }
  // Balcony slabs can sit entirely between two horizontal probe rays.
  // A downward hit is usable only if the leading face can be reached.
  if(!Number.isFinite(edge)){
   const top=floor(sample(A,.95,y),y+reach+.04,reach-.52);
   if(top===null)return null;
   const hit=physics.raycast(sample(A,0,top-.025),D,1.02);
   if(!hit||hit.normal.dot(D)>-.58)return null;
   edge=hit.distance
  }
  if(edge<R-.025)return null;
  const lip=floor(sample(A,edge+.035,y),y+reach+.04,reach-.36);
  if(lip===null||lip-y<=STEP||lip-y>reach)return null;
  const h=lip-y,peak=lip+.055;
  // Do not drop the player over blind parapets or into a void.
  if(h<1.53){
   const far=floor(sample(A,edge+1.08,y),lip+.15,2.34);
   if(far!==null&&lip-far>.3&&far>=y-.65){
    A.y=far+.005;
    if(clear(A,peak))return {street:true,h,peak,edge,to:A.clone(),vault:true}
   }
  }
  // A broad top is a landing. A handrail isn't.
  const top=floor(sample(A,edge+.47,y),lip+.21,.42);
  if(top===null||Math.abs(top-lip)>.12)return null;
  const room=floor(sample(B,edge+.68,y),lip+.23,.46);
  if(room===null||Math.abs(room-top)>.15)return null;
  A.y=top+.005;
  const high=Math.max(peak,top+.055);
  return clear(A,high)?{street:true,h,peak:high,edge,to:A.clone(),vault:false}:null
 }
}

export function streetStep(P,m,t){
 const up=ease(clamp(t/(m.l.vault?.32:.5)));
 const across=ease(clamp(m.l.vault?(t-.32)/.39:(t-.5)/.42));
 const down=ease(clamp(m.l.vault?(t-.71)/.29:(t-.92)/.08));
 P.pos.lerpVectors(m.from,m.to,across);
 P.pos.y=m.from.y+(m.l.peak-m.from.y)*up+(m.to.y-m.l.peak)*down
}
