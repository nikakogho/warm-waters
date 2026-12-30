// Stage two vacancies and move the observer alongside the actual relief
// truck. Freeze enemy decisions while aiming, leave traffic and LOS live.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&hold=1',tag:'designate',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:170000});
 const r=await p.evaluate(()=>{
  const g=window.__game,c=g.city,t=c.life.transport,P=g.player,I=g.input;
  g.step(.35);const draw=g.render;g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)I.tap('holster');
  g.step(.65);g.ai.update=()=>{};
  c.forts.restore({barracks:{guards:[{hp:0},{hp:0}]}});
  P.teleport(new g.THREE.Vector3(-115,g.world.groundAt(-115,20)+.1,20),0);
  for(let i=0;i<42;i++)c.posts.update(1);
  const b=t.truck,q=b.mesh.position,dir=b.dir;
  const x=q.x-dir.z*6+dir.x*2,z=q.z+dir.x*6+dir.z*2;
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.1,z),0);
  const face=()=>{
   const dx=P.pos.x-q.x,dz=P.pos.z-q.z;
   P.yaw=Math.atan2(dx,dz);
   P.pitch=Math.atan2(q.y+1.65-P.eye().y,Math.hypot(dx,dz))
  };
  g.step(.35);
  face();I.tap('binoculars');
  const trace=[],readings=new Set();
  for(let i=0;i<300;i++){
   face();g.step(1/60,1/60);
   if(i%12===0){
    draw(.2);
    const text=document.querySelector('.convoy-readout')?.textContent;
    if(text)readings.add(text)
   }
   if(i%30===0)trace.push([i,P.binoculars,c.dispatchIntel.marker?.transport,c.resistance.snapshot().order?.left]);
  }
  return {readings:[...readings],destination:c.dispatchIntel.destination(),trace,serial:c.posts.delivery()?.id,order:c.resistance.snapshot().order,errors:g.errors}
 });
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 assert.ok(r.destination&&r.readings.some(q=>q.includes('→ '+r.destination)));
 assert.ok(r.order?.left>55&&r.order.id===r.serial)
}finally{await close()}
