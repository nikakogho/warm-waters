// Stage progression receipts, never mutate a soldier. The existing campaign
// store and AI handle immediate stand-down, save, reload and deployment.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'control',args:['--ww-hidden','--mute-audio']});
try{
 const ready=()=>p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 await ready();
 const result=await p.evaluate(()=>{
  const g=window.__game,c=g.city,T=c.territories,events=[],retired=[],deaths=[];
  const guards=()=>g.ai.enemies.filter(e=>e.streetPost&&e.id.startsWith('post-')).length;
  g.bus.on('city:control',q=>events.push(q));
  g.bus.on('city:postWithdrawn',q=>retired.push(q));
  g.bus.on('enemy:killed',q=>deaths.push(q.enemy.id));
  g.step(.2);g.step(.1);if(!g.weapons.holstered)g.input.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);
  const before=guards(),state=()=>T.status('vera').state,states=[state()];
  for(const t of c.war.list('vera'))c.progression.award((t.kind==='base'?'fort:':'war:')+t.id,{});
  states.push(state());
  c.chapters.restore({done:['winter','cups','vera'],pending:'vera'});
  g.step(.2);states.push(state());g.step(6);
  return {before,states,events,retired,deaths,after:guards(),saved:c.save(),errors:g.errors}
 });
 console.log(result);
 assert.equal(result.before,10);
 assert.deepEqual(result.states,['occupied','contested','liberated']);
 assert.equal(result.after,8);
 assert.equal(result.retired.length,2);
 assert.deepEqual(result.deaths,[]);assert.ok(result.saved);assert.deepEqual(result.errors,[]);
 await p.reload();await ready();
 const restored=await p.evaluate(()=>{
  const g=window.__game;g.step(2);
  return {state:g.city.territories.status('vera').state,posts:g.ai.enemies.filter(e=>e.streetPost&&e.id.startsWith('post-')).length,errors:g.errors}
 });
 console.log(restored);assert.deepEqual(restored,{state:'liberated',posts:8,errors:[]})
}finally{await close()}
