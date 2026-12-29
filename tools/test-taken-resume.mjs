// Stage a stopped saloon away from the player. Exercise the real transfer
// to physics, campaign save, page reload and checkpoint restore.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'taken-reload',args:['--ww-hidden','--mute-audio']});
try{
 const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:95000});
 await ready();
 const before=await p.evaluate(()=>{
  const g=window.__game,c=g.city;
  g.step(.45);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);c.progression.award('test:rep',{rep:60});
  const t=c.life.traffic.find(a=>a.id==='saloon');t.speed=0;t.stop=6;
  if(!c.hijack.drag(t))throw Error('No transfer');
  g.step(2);
  const k=g.vehicles.cars.find(k=>k.m.taken);
  k.engine=.38;k.spare=0;k.body.wheels[1].air=0;k.view.windows.break(0);
  const saved=c.save();
  return {saved,pos:k.body.pos.toArray(),rep:c.progression.rep,errors:g.errors}
 });
 console.log(before);assert.ok(before.saved);assert.deepEqual(before.errors,[]);
 await p.reload();await ready();
 const after=await p.evaluate(()=>{
  const g=window.__game,all=g.vehicles.cars.filter(k=>k.m.taken),k=all[0];
  return {count:all.length,id:k?.id,pos:k?.body.pos.toArray(),motor:k?.engine,air:k?.body.wheels[1].air,
   spare:k?.spare,broken:k?.view.windows.panes[0].broken,rep:g.city.progression.rep,errors:g.errors}
 });
 console.log(after);assert.equal(after.count,1);assert.deepEqual(after.errors,[]);
 assert.equal(after.id,'street-saloon');assert.equal(after.rep,before.rep);assert.equal(after.motor,.38);
 assert.equal(after.air,0);assert.equal(after.spare,0);assert.ok(after.broken);
 assert.ok(Math.hypot(...after.pos.map((v,i)=>v-before.pos[i]))<.5)
}finally{await close()}
