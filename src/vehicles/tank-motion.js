// How a driven tank moves: engine, brakes, skid steering, ground under both tracks, walls and vehicles.
//   const m=tankMotion(g,root,roll)
//   m.update(dt,throttle,steer,brake)   throttle 1 forward, -1 back; steer 1 right (yaw falls), also on the spot
//   m.reset()                           stand still and settle where root now is (after placing it by hand)
//   m.speed                             m/s, negative backwards      m.bump  speed lost to an obstacle in the last update
// Writes root.position (road level) and root.rotation: y is the heading, x and z lean it on slopes.
// The order becomes YXZ, so rotation.y stays the true heading for everyone who reads it.
// The driver sits inside, so the player is no obstacle here; nor are other people, who are the caller's business.
import * as THREE from 'three';

export const DRIVE={ahead:11,back:4.5,pull:2.7,backPull:2.2,coast:1.7,brake:7.5,pivot:.8,spin:2.4,lateral:3.6,hill:1.7,climb:.55,pitch:.52,lean:.38};
const HALF=[1.8,3.55],BELT=[.62,2.1],TRACK=1.336,ROWS=[-2.4,-1.2,0,1.2,2.4],SZ=2*ROWS.reduce((s,z)=>s+z*z,0),SX=10*TRACK*TRACK;
const {abs,min,max,sin,cos,atan,hypot,exp,sign}=Math,clamp=(v,a,b)=>max(a,min(b,v)),to=(v,want,by)=>v+clamp(want-v,-by,by),none=[],SMALL=[1,2.2];

export function tankMotion(g,root,roll){
 const ray=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,-1,0)),box=new THREE.Box3(new THREE.Vector3(-HALF[0]+.02,BELT[0],-HALF[1]+.02),new THREE.Vector3(HALF[0]-.02,BELT[1],HALF[1]-.02));
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),P=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1);
 const now={x:0,y:0,z:0,yaw:0,pitch:0,lean:0},next={...now},kept={...now};let v=0,w=0,bump=0,loose=0;
 // the ground plane under both tracks at a place; false where a tank cannot stand
 function settle(s,from){
  const bvh=g.physics.bvh,c=cos(s.yaw),n=sin(s.yaw),gz=-Math.tan(from.pitch),gx=Math.tan(from.lean);let sum=0,sz=0,sx=0,lost=0;
  for(const side of [-1,1])for(const z of ROWS){
   const x=side*TRACK,px=s.x+x*c+z*n,pz=s.z-x*n+z*c;
   // where the present plane would be there: a step is judged against it
   const dx=px-from.x,dz=pz-from.z,fc=cos(from.yaw),fn=sin(from.yaw),flat=from.y+gz*(dx*fn+dz*fc)+gx*(dx*fc-dz*fn);
   ray.origin.set(px,flat+1.25,pz);const h=bvh.raycastFirst(ray,THREE.DoubleSide,0,2.25);let y=flat;
   if(!h)lost++;else{y=h.point.y;if(y>flat+DRIVE.climb)return false}
   sum+=y;sz+=y*z;sx+=y*x
  }
  if(lost>4)return false;
  s.y=sum/10;s.pitch=-atan(sz/SZ);s.lean=atan(sx/SX);
  return !(abs(s.pitch)>DRIVE.pitch&&abs(s.pitch)>=abs(from.pitch)||abs(s.lean)>DRIVE.lean&&abs(s.lean)>=abs(from.lean))
 }
 const walled=s=>{M.compose(P.set(s.x,s.y,s.z),Q.setFromEuler(E.set(s.pitch,s.yaw,s.lean)),ONE);return g.physics.bvh.intersectsBox(box,M)};
 // two boxes on the road; returns how deep they overlap, 0 when apart
 function deep(s,p,axis,a,b){
  const dx=p.x-s.x,dz=p.z-s.z;if(abs(dx)>12||abs(dz)>12||abs(p.y-s.y)>2.8)return 0;
  const X=sin(s.yaw),Z=cos(s.yaw),l=hypot(axis.x,axis.z)||1,x=axis.x/l,z=axis.z/l,c=abs(x*X+z*Z),n=abs(x*Z-z*X),[A,B]=HALF;
  return max(0,min(A+c*a+n*b-abs(dx*Z-dz*X),B+c*b+n*a-abs(dx*X+dz*Z),a+c*A+n*B-abs(dx*z-dz*x),b+c*B+n*A-abs(dx*x+dz*z)))
 }
 // a vehicle stops the tank unless they already touch and this step moves them apart
 function met(s){
  const hit=(p,axis,a,b)=>{const d=deep(s,p,axis,a,b);return d>0&&d>=deep(now,p,axis,a,b)-1e-6};
  for(const car of g.vehicles?.cars??none){const b=car.body,[a,l]=b.kit?.extents??SMALL;if(hit(b.pos,b.B,a,l))return true}
  for(const t of g.city?.life?.traffic??none)if(!t.captured&&hit(t.mesh.position,t.dir,t.width,t.half))return true;
  return false
 }
 function free(d,turn,side=0){
  Object.assign(next,now);next.yaw+=turn;const h=now.yaw+turn/2;next.x+=sin(h)*d+cos(h)*side;next.z+=cos(h)*d-sin(h)*side;
  if(!settle(next,now)||met(next))return false;
  if(walled(next)&&!loose)return false;
  return true
 }
 function reset(){
  v=w=bump=0;root.rotation.order='YXZ';
  Object.assign(now,{x:root.position.x,y:root.position.y,z:root.position.z,yaw:root.rotation.y,pitch:0,lean:0});
  for(let i=0;i<3;i++){Object.assign(next,now);if(!settle(next,now))break;Object.assign(now,next)}
  // put down against a wall: it may creep a couple of metres to get clear
  loose=walled(now)?2.5:0;root.position.y=now.y;root.rotation.x=now.pitch;root.rotation.z=now.lean
 }
 function step(h,throttle,steer,brake){
  const D=DRIVE,pushing=throttle&&(abs(v)<.15||sign(v)===sign(throttle)),up=-sin(now.pitch)*sign(throttle),effort=(1-.3*min(1,abs(w)/D.pivot))*clamp(1-D.hill*up,.3,1.12); // turning and hills cost speed, downhill gives a little
  if(brake||throttle&&!pushing)v=to(v,0,D.brake*h);
  else if(throttle){const top=(throttle>0?D.ahead:D.back)*abs(throttle)*effort,pull=throttle>0?D.pull:D.backPull;v=abs(v)>top?to(v,sign(v)*top,D.coast*h):to(v,sign(throttle)*top,pull*(1.25-.85*min(1,abs(v)/D.ahead))*h)}
  else v=to(v,0,D.coast*h);
  if(loose)v=clamp(v,-1,1);
  const most=min(D.pivot,D.lateral/max(abs(v),.1));w=to(w,-steer*most*(brake?.6:1),D.spin*h*(steer?1:1.6));
  let d=v*h,turn=w*h;if(!d&&!turn)return;
  const x=now.x,z=now.z,yaw=now.yaw,shift=.045;
  if(!free(d,turn)){
   const was=abs(v);
   // scrape along if only the turn or only the way ahead is blocked; a corner against a wall eases off sideways or lengthwise
   if(turn&&(free(0,turn)||[[0,shift],[0,-shift],[shift,0],[-shift,0]].some(([a,b])=>free(a,turn,b)))){v=0}
   else if(d&&turn&&free(d,0))w=0;
   else{v=w=0;bump=max(bump,was);return}
   if(!v)bump=max(bump,was)
  }
  Object.assign(now,next);if(loose&&!walled(now))loose=0;else if(loose)loose=max(0,loose-hypot(now.x-x,now.z-z)-.2*abs(turn));
  const run=(now.x-x)*sin(now.yaw)+(now.z-z)*cos(now.yaw),bend=(now.yaw-yaw)*TRACK;
  left+=run-bend;right+=run+bend
 }
 let left=0,right=0;
 function update(dt,throttle=0,steer=0,brake=false){
  bump=0;if(!(dt>0))return;dt=min(dt,.12);throttle=clamp(throttle,-1,1);steer=clamp(steer,-1,1);left=right=0;
  // someone else moved the tank since the last call
  if(abs(root.position.x-kept.x)>.001||abs(root.position.z-kept.z)>.001||abs(root.rotation.y-kept.yaw)>.001)reset();
  const n=Math.ceil(dt*30-1e-9);for(let i=0;i<n;i++)step(dt/n,throttle,steer,brake);
  const a=1-exp(-13*dt),b=1-exp(-8*dt);root.position.set(now.x,root.position.y+(now.y-root.position.y)*a,now.z);
  root.rotation.set(root.rotation.x+(now.pitch-root.rotation.x)*b,now.yaw,root.rotation.z+(now.lean-root.rotation.z)*b);
  kept.x=now.x;kept.z=now.z;kept.yaw=now.yaw;if(left||right)roll?.(left,right)
 }
 kept.x=Infinity;
 return {update,reset(){reset();kept.x=now.x;kept.z=now.z;kept.yaw=now.yaw},get speed(){return v},get bump(){return bump}}
}
