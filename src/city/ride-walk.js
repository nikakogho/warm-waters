import {Vector3} from 'three';

const near=(p,q,r)=>p.distanceToSquared(q)<r*r;

export function stepPassenger(actor,walk,faceToward,dt){
 const pos=actor.root.position,to=walk[0]||faceToward;
 actor.root.rotation.y=Math.atan2(pos.x-to.x,pos.z-to.z);
 if(!walk.length)return;
 const d=pos.distanceTo(to);
 pos.lerp(to,Math.min(1,dt*1.85/(d||1)));
 actor.setMove(1.85);
 if(d<=dt*1.85){walk.shift();if(!walk.length)actor.setMove(0)}
}

function curb(g,k,x,z){
 const q=k.body.world(new Vector3(x,0,z),new Vector3());
 q.y=g.world.groundAt(q.x,q.z);
 return q
}
export function passengerDoor(g,k){return curb(g,k,k.body.kit?.bike ? .85 : 1.6,k.body.kit?.bike ? .5 : 0)}

export function passengerApproach(g,k,from){
 const dest=passengerDoor(g,k),a=from;
 if(a.distanceTo(dest)>11)return null;
 // If parked facing the other way, walk around the nearest bumper.
 const side=a.clone().sub(k.body.pos).dot(k.body.R),path=[];
 if(side<.95&&!k.body.kit?.bike){
  const z=(a.clone().sub(k.body.pos).dot(k.body.B)>0?1:-1)*((k.body.kit?.extents?.[1]||2)+.85);
  if(side<0)path.push(curb(g,k,-1.55,z));
  path.push(curb(g,k,1.55,z))
 }
 path.push(dest);
 if(path.some((q,i)=>{
  const prev=path[i-1]||a,up=new Vector3(0,.8,0);
  return Math.abs(q.y-prev.y)>1.5||!g.physics.lineOfSight(prev.clone().add(up),q.clone().add(up))
 }))return null;
 return path
}

export function leaveKerb(g,k,exit){
 // Follow the side he actually stepped out on along the verge.
 const dest=exit.clone().add(new Vector3(5,0,6));dest.y=g.world.groundAt(dest.x,dest.z);
 const path=g.nav.path(exit,dest,{maxNodes:160});
 // The first grid centre can land inside the hull margin. Start at the real door.
 if(path?.length&&near(exit,path[0],1.2)&&near(dest,path.at(-1),1.5)&&
    !path.some((q,i)=>q.link||(i>0&&g.vehicles.inside(q,k,.12))))return path.slice(1);
 return []
}
