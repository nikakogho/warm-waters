// Stage confirmed reports in post-Stairs free roam. No combat tick or player damage simulation.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'pursuit',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 const result=await p.evaluate(()=>{
  const g=window.__game,c=g.city,desk=c.occupation,u=g.world.uptown,V=g.THREE.Vector3;
  g.step(.2);g.step(.1);if(!g.weapons.holstered)g.input.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);
  const attempts=[];
  for(const lane of u.lanes){
   const [x,z]=lane.points[Math.floor(lane.points.length/2)];
   const pos=new V(x,u.ground(x,z),z);
   g.player.teleport(pos,0);
   desk.restore(null);
   for(let i=0;i<7;i++){
    g.bus.emit('ai:sighting',{target:pos.toArray()});
    desk.update(.25)
   }
   attempts.push([lane.label,desk.heat,desk.snapshot().dispatch]);
   if(desk.snapshot().dispatch)break
  }
  const pair=g.ai.enemies.filter(e=>e.id.startsWith('watch-')).map(e=>({
   id:e.id,state:e.state,distance:e.pos.distanceTo(g.player.pos),
   visible:g.physics.lineOfSight(g.player.eye(),e.pos.clone().setY(e.pos.y+1.6))
  }));
  for(let i=0;i<300;i++)desk.update(.25);
  return {roam:g.story.roaming,attempts,pair,cooled:!desk.wanted,errors:g.errors}
 });
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);
 assert.ok(result.roam&&result.cooled);
 assert.equal(result.pair.length,2);
 for(const e of result.pair)assert.ok(e.state==='search'&&!e.visible&&e.distance>23)
}finally{await close()}
