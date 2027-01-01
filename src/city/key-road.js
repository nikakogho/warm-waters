import {Vector3} from 'three';
import {strike} from './traffic-crash.js';

// Distance is measured along the surveyed closed loop, not time. A van
// parked across either lane holds both vehicles rather than phasing them.
export function poseKeyCar(car,road,distance,ground){
 const {pts,step,length}=road,n=pts.length,k=((distance%length+length)%length)/step;
 const i=Math.floor(k)%n,p=car.mesh.position;
 p.copy(pts[i]).lerp(pts[(i+1)%n],k%1);
 const y=ground?.(p.x,p.z);
 if(Number.isFinite(y))p.y=y+.035;
 const a=pts[(i+n-1)%n],b=pts[(i+1)%n],c=pts[(i+2)%n];
 car.dir.subVectors(b,a).lerp(car.tmp.subVectors(c,pts[i]),k%1);
 const pitch=Math.atan2(car.dir.y,Math.hypot(car.dir.x,car.dir.z));
 car.dir.y=0;car.dir.normalize();
 car.yaw=Math.atan2(car.dir.x,car.dir.z);
 car.mesh.rotation.set(-pitch,car.yaw,0,'YXZ');
 car.door.copy(car.at(1.34,0))
}
export function keyBody(model,id){
 const {mesh}=model;
 return Object.assign(model,{id,dir:new Vector3(),tmp:new Vector3(),door:new Vector3(),
  speed:0,yaw:0,width:.93,half:2.17,active:true,
  at(x,z,y=0){
   const {x:a,z:b}=this.dir,p=mesh.position;
   return new Vector3(p.x+b*x+a*z,p.y+y,p.z-a*x+b*z)
  }})
}
function relative(a,p){
 const {dir,mesh}=a,dx=p.x-mesh.position.x,dz=p.z-mesh.position.z;
 return [dx*dir.z-dz*dir.x,dx*dir.x+dz*dir.z]
}
export function gapAhead(g,a,other){
 let gap=Infinity,own=false;
 function check(p,width,half,player=false){
  if(Math.abs(p.y-a.mesh.position.y)>2.35||p.distanceToSquared(a.mesh.position)>24**2)return;
  const [x,z]=relative(a,p),d=z-half-a.half;
  if(z<=0||Math.abs(x)>a.width+width+.12||d>=gap)return;
  gap=d;own=player
 }
 if(!g.vehicles?.mine)check(g.player.pos,.34,.36,true);
 for(const k of g.vehicles?.cars||[])check(k.body.pos,1.03,2.34,k===g.vehicles.mine);
 for(const k of g.city.life?.traffic||[])if(!k.away&&!k.captured)check(k.mesh.position,k.width,k.half);
 for(const k of other)if(k!==a&&k.active&&!k.paired)check(k.mesh.position,k.width,k.half);
 for(const w of g.city.life?.walkers||[])for(const actor of w.actors||[])if(actor?.root.visible)check(actor.root.position,.32,.34);
 return {gap:Math.max(0,gap-.24),own}
}
// Contact uses the traffic crash response for the player's driven car. On
// foot push only out of the nearest face, never from a basement or balcony.
export function touchKeyCar(g,a,crash){
 const b=g.vehicles?.mine?.body,p=b?.pos||g.player.pos;
 if(!b&&g.player.mode!=='walk'||p.distanceToSquared(a.mesh.position)>8**2)return;
 const dy=p.y-a.mesh.position.y;
 if(dy< -1.3||dy>1.45)return;
 const [x,z]=relative(a,p),dir=a.dir;
 const [w,h]=b?.kit?.extents||[1,2.2];
 const cos=b?Math.abs(b.B.dot(dir)):0,sin=b?Math.abs(dir.x*b.B.z-dir.z*b.B.x):0;
 const dx=a.width+(b?w*cos+h*sin:.34)-Math.abs(x),dz=a.half+(b?h*cos+w*sin:.36)-Math.abs(z);
 if(dx<=0||dz<=0)return;
 const n=dx<dz?a.tmp.set(dir.z,0,-dir.x).multiplyScalar(Math.sign(x)||1):a.tmp.copy(dir).multiplyScalar(Math.sign(z)||1);
 if(b){
  const result=strike(a,b,n);
  if(result?.v>6)crash(a,(result.v-5)*6);
  b.p0?.addScaledVector(n,Math.min(dx,dz));b.wake?.()
 }
 p.addScaledVector(n,Math.min(dx,dz))
}
