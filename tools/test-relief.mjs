import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const survey=process.argv.includes('--survey');
const {p,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1'+(survey?'&survey=1':''),tag:'relief',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
 const result=await p.evaluate(()=>{
  const g=window.__game,c=g.city,t=c.life.transport,events=[],V=g.THREE.Vector3;
  g.step(.2);g.step(.1);if(!g.weapons.holstered)g.input.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);
  const draw=g.render;g.render=()=>{};
  const party=()=>g.ai.enemies.filter(e=>e.id.startsWith('post-parliament'));
  for(const e of party())g.ai.kill(e,{by:'player',weapon:'ak',stealth:true});
  g.player.teleport(new V(-115,g.world.groundAt(-115,20)+.1,20),0);
  c.occupation.restore(null);
  for(let i=0;i<42;i++)c.posts.update(1);
  const load=structuredClone(t.manifest),pin=c.posts.delivery(),stop=t.stop;
  if(load.length!==2)return {load,pin,stop,roam:g.story.roaming,states:party().map(e=>e.state),saved:c.posts.snapshot(),errs:g.errors};
  g.bus.on('city:reliefLanded',q=>events.push([q.id,q.pos.toArray()]));
  const saved=c.life.snapshot();c.life.restore(saved);
  t.truck.s=stop;t.truck.speed=0;
  g.step(3,1/30);
  const state=()=>party().map(e=>({id:e.id,type:e.type,state:e.state,d:e.pos.distanceTo(e.home),at:e.pos.toArray(),home:e.home.toArray()}));
  const initial=state(),remaining=t.manifest.length,truck=t.truck.mesh.position.toArray();
  g.step(27,1/30);g.render=draw;
  return {load,pin,events,remaining,initial,truck,final:state(),errors:g.errors,stock:c.posts.snapshot().stock}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);assert.equal(result.load.length,2);
 assert.equal(result.remaining,0);assert.equal(result.events.length,2);
 assert.equal(result.stock,6);assert.deepEqual(result.final.map(e=>e.type),['heavy','rifleman']);
 // A guard at the edge of a raised pavement may shift to neighbouring
 // standable cells. Require a settled post and the actual second beat.
 assert.deepEqual(result.final.map(e=>e.state),['post','patrol']);
 assert.ok(result.final[0].d<3);
 assert.ok(result.final[1].d<=21)
}finally{await close()}
