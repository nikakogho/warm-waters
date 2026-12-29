// Stage the observer opposite the hotel, then use the actual binoculars,
// view direction and occlusion cuts. Check campaign discovery on restore.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&hold=1',tag:'hotel-scout',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:95000});
 const result=await p.evaluate(()=>{
  const g=window.__game,c=g.city,P=g.player,h=g.world.uptown.hotel,r=c.hotelRecon;
  g.step(.5);for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.55);
  const q=h.at(0,35);q.y=g.world.groundAt(q.x,q.z)+.07;
  P.teleport(q,0);g.step(.4);g.input.tap('binoculars');
  for(const s of [[-10,7.38,1.55],[0,7.38,1.55],[-6,7.54,1.18],[9,7.6,1.28]]){
   // The kerb tree occludes the red phone from the first position.
   // Observe from directly opposite the phone instead of bypassing LOS.
   if(s[0]===9){
    const side=h.at(10,35);side.y=g.world.groundAt(side.x,side.z)+.07;
    P.teleport(side,0);g.step(.35);if(!P.binoculars)g.input.tap('binoculars')
   }
   const v=h.at(...s).sub(P.eye());P.yaw=Math.atan2(-v.x,-v.z);P.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));
   g.step(1.25,1/60)
  }
  const bit=r.snapshot();r.restore(null);const empty=r.locations.length;r.restore(bit);
  return {bit,empty,labels:r.locations.map(x=>x.label),errors:g.errors}
 });
 console.log(result);assert.deepEqual(result.errors,[]);assert.equal(result.empty,0);assert.equal(result.bit,15)
}finally{await close()}
