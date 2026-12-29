// Engine wear, separate from the hull. 1 is sound. Below `rough` it loses pull,
// below `stall` it cuts out now and then, at 0 it is dead until somebody
// opens the bonnet. body.power stays exactly 1 for a sound engine.
import {ENGINE,TYRE} from './tune.js';
import {saveGun,restoreGun} from './mounted.js';
const clamp=v=>Math.min(1,Math.max(0,v));
// Front of the body in local z; hits ahead of this line reach the engine.
export const bay=kit=>-((kit?.extents[1]||1.9)-.95);
export function fresh(k){k.off=false;k.crank=0;k.body.off=false;k.engine=1;k.spare=1;k.cut=0;k.nextCut=ENGINE.every[0];k.body.power=1}
export function strain(k,n){
 if(k.wreck||!(n>0)||k.engine<=0)return false;
 const was=k.engine;k.engine=clamp(k.engine-n);if(k.engine<.02)k.engine=0;
 // the worst news first: one hit can take it from sound to dead
 return k.engine===0?'dead':was>ENGINE.stall&&k.engine<=ENGINE.stall?'stall':was>ENGINE.rough&&k.engine<=ENGINE.rough?'rough':false
}
// The key: cut the engine to roll quietly, or start it again. A dead engine does not start.
export function ignition(k,on){
 if(k.wreck||on===!k.off||on&&(k.engine??1)<=0)return false;
 k.off=!on;k.running=on;k.crank=on?ENGINE.crank:0;k.body.off=!on;k.body.wake();return true
}
// How far a vehicle is heard, in metres. With the engine off only the tyres are left.
export const hum=k=>{const B=k.body,v=B.speed;return k.wreck?0:k.running&&k.engine!==0&&!(k.cut>0)?10+Math.min(28,2*v+7*Math.abs(B.in.throttle)):v<1?0:Math.min(9,1.5+.45*v)};
// Returns 'cut' on the frame the engine drops out.
export function run(k,dt,random=Math.random){
 const e=k.engine??1,B=k.body;let event=false;
 if(k.crank>0)k.crank-=dt;if(k.off||k.crank>0){B.power=0;k.cut=0;return false}
 if(e>=ENGINE.rough){B.power=1;k.cut=0;return false}
 if(e<=0){B.power=0;return false}
 if(e<ENGINE.stall&&k.running){
  if(k.cut>0)k.cut-=dt;
  else if((k.nextCut-=dt)<=0){k.cut=ENGINE.out[0]+random()*(ENGINE.out[1]-ENGINE.out[0]);k.nextCut=ENGINE.every[0]+random()*(ENGINE.every[1]-ENGINE.every[0]);event='cut'}
 }else k.cut=0;
 B.power=k.cut>0?0:ENGINE.pull+(1-ENGINE.pull)*e/ENGINE.rough;
 return event
}
// Work done by hand beside the road. A full repair belongs to the garage.
export function patch(k){if(k.wreck||k.engine>=ENGINE.patched)return false;k.engine=ENGINE.patched;k.cut=0;k.body.power=1;return true}
export function fixWheel(k,i){
 const w=k.body.wheels[i];if(k.wreck||!w||!(w.leak>0||w.air<.5))return false;
 const spare=k.spare>0;if(spare)k.spare--;w.leak=0;w.air=spare?1:TYRE.patched;if(k.body.kit?.bike)Object.assign(k.body.wheels[i^1],{leak:0,air:w.air});k.body.wake();return spare?'spare':'patched'
}
// the belt of a mounted gun travels with it, so that the garage needs one hook
export const saveEngine=k=>(k.engine??1)===1&&(k.spare??1)===1&&saveGun(k)===undefined?null:{engine:+(k.engine??1).toFixed(3),spare:k.spare??1,belt:saveGun(k)};
export function restoreEngine(k,v){fresh(k);if(Number.isFinite(v?.engine)&&v.engine>=0&&v.engine<=1)k.engine=v.engine;if(v?.spare===0)k.spare=0;restoreGun(k,v?.belt);run(k,0)}
