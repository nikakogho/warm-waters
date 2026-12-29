// Stage prior story receipts and a public approach, then walk through
// the opening without overriding health, detection, weapons or AI.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&hold=1',tag:'yard-contact',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 const r=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input;
  g.step(.4);g.render=()=>{};
  g.step(.6);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.4);if(!g.weapons.holstered)I.tap('holster');g.step(.6);
  const site=g.world.uptown.forts.find(q=>q.id==='depot');
  let elapsed=0,first=null,call=null;
  g.bus.on('ai:sighting',({enemyId})=>{if(enemyId?.startsWith('fort-depot-'))first??=elapsed});
  g.bus.on('city:fortAlarm',q=>{if(q.id==='depot')call=elapsed});
  P.teleport(site.at(0,15,.08),site.yaw);P.pitch=0;
  const start={holstered:g.weapons.holstered,mode:P.mode,wanted:g.city.occupation.wanted,alert:g.ai.alert,restricted:g.city.forts.restricted('depot',P.pos)};
  for(;elapsed<2;elapsed+=.1)g.step(.1,1/30);
  const after={holstered:g.weapons.holstered,wanted:g.city.occupation.wanted,restricted:g.city.forts.restricted('depot',P.pos)};
  const peaceful=first===null&&g.weapons.holstered;
  const guards=g.ai.enemies.filter(e=>e.fortGuard==='depot').length;
  I.set('forward',true);
  for(;elapsed<10&&P.alive;elapsed+=.1){
   if(elapsed>4.25)I.clear();
   g.step(.1,1/30)
  }
  const loc=site.inside(P.pos.x,P.pos.z);
  return {start,after,peaceful,guards,loc,first,call,hp:P.health,alive:P.alive,wanted:g.city.occupation.wanted,errors:g.errors}
 });
 console.log(r);assert.deepEqual(r.errors,[]);assert.ok(r.peaceful);assert.equal(r.guards,5);
 assert.ok(r.loc&&r.first!==null&&r.first>0);
 if(r.call!==null)assert.ok(r.call-r.first>=3.3)
}finally{await close()}
