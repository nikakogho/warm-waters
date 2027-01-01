// One pressure per wheel. body.js reads wheel.air (1 full, 0 on the rim); here
// are the hits, the leak, the look and the saved form. An undamaged wheel adds
// nothing to the driving sums, so a sound car drives exactly as before.
import {CAR,TYRE} from './tune.js';
export const WHERE=['Front left','Front right','Rear left','Rear right'];
// how the driver knows the wheel
export const wheelName=(k,i)=>k.body.kit?.bike?(i<2?'Front':'Rear'):WHERE[i];
// Each motorcycle tyre uses paired suspension rays. Keep physical damage
// per ray for the simulation, but quote the number of tyres at the shop.
export const flatTyres=k=>k.body.kit?.bike
 ?Number(damaged(k.body.wheels[0])||damaged(k.body.wheels[1]))+Number(damaged(k.body.wheels[2])||damaged(k.body.wheels[3]))
 :flats(k);
const damaged=w=>w.leak>0||w.air<.5;
export const flats=k=>k.body.wheels.reduce((n,w)=>n+damaged(w),0);
// Outer face of the wheel for bullets, just proud of the hull box beside it.
export const face=kit=>kit?.face??Math.max(.9,(kit?.extents?.[0]||0)+.02);

// Ray in body space against the four wheels as short drums on the x axis.
export function wheelHit(body,o,d,max){
 const X=face(body.kit),R=body.kit?.wheelRadius||CAR.wheel.r;let best=null;
 for(const [i,w] of body.wheels.entries()){
  const side=Math.sign(w.x),dy=o.y-w.y,dz=o.z-w.z;
  const take=(t,x,y,z,n)=>{if(t>1e-4&&t<(best?.t??max))best={t,i,n}};
  // the round outer face
  if(side*d.x<-1e-6){
   const t=(side*X-o.x)/d.x,y=dy+d.y*t,z=dz+d.z*t;
   if(y*y+z*z<R*R)take(t,0,0,0,[side,0,0])
  }
  // the tread
  const a=d.y*d.y+d.z*d.z;if(a<1e-9)continue;
  const b=dy*d.y+dz*d.z,q=b*b-a*(dy*dy+dz*dz-R*R);if(q<0)continue;
  const t=(-b-Math.sqrt(q))/a,x=side*(o.x+d.x*t);
  if(x<X&&x>X-(body.kit?.tyreWidth||CAR.wheel.w)-.06)take(t,0,0,0,[0,(dy+d.y*t)/R,(dz+d.z*t)/R])
 }
 return best
}
// rate: share of the air lost per second. Returns true for a fresh puncture.
export function puncture(k,i,rate=TYRE.leak){
 const w=k.body.wheels[i];if(k.wreck||!w||w.air<=0)return false;
 const fresh=!(w.leak>0)&&w.air===1;w.leak=Math.max(w.leak||0,rate);if(k.body.kit?.bike)k.body.wheels[i^1].leak=w.leak; // one tyre, two rays
 k.body.wake();return fresh
}
export function leak(k,dt){
 for(const w of k.body.wheels)if(w.leak>0){w.air=Math.max(0,w.air-w.leak*dt);if(w.air===0)w.leak=0;k.body.wake()}
}
export function mend(k){for(const w of k.body.wheels){w.air=1;w.leak=0}k.body.wake()}
// null for four good tyres, so old saves and undamaged cars stay the same.
export const saveTyres=k=>k.body.wheels.every(w=>w.air===1&&!w.leak)?null:k.body.wheels.map(w=>w.leak>0?0:+w.air.toFixed(2));
export function restoreTyres(k,v){
 const ok=Array.isArray(v)&&v.length===4&&v.every(a=>Number.isFinite(a)&&a>=0&&a<=1);
 k.body.wheels.forEach((w,i)=>{w.air=ok?v[i]:1;w.leak=0})
}
