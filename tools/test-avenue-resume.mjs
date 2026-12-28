// Stage a partial job. Exercise the real checkpoint, storage, restore order and AI.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'dispatch-resume',args:['--ww-hidden','--mute-audio']});
try{
 const ready=()=>p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 await ready();
 const before=await p.evaluate(()=>{
  const g=window.__game,c=g.city;
  g.step(.35);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);
  c.chapters.restore({done:['winter','cups','vera'],avenue:{running:true,bits:2,roster:{'dispatch-1-1':0}}});
  g.step(.65);
  return {saved:c.save(),count:g.ai.enemies.filter(e=>e.dispatchGuard).length,errors:g.errors}
 });
 console.log(before);assert.ok(before.saved);assert.equal(before.count,8);
 await p.reload();await ready();
 const after=await p.evaluate(()=>{
  const g=window.__game;g.step(1);
  const ch=g.city.chapters;
  return {mission:g.mission.id,active:ch.avenue.running,bits:ch.avenue.snapshot().bits,
   missing:ch.avenue.health('dispatch-1-1'),count:g.ai.enemies.filter(e=>e.dispatchGuard).length,
   targets:ch.locations.map(q=>q.label),errors:g.errors}
 });
 console.log(after);
 assert.deepEqual(after,{mission:'stairs',active:true,bits:2,missing:0,count:8,targets:['Take the carbon copy'],errors:[]})
}finally{await close()}
