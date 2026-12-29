// Development profile only. Stage a partial operation, then exercise an
// actual page reload and take the return carriage from the upper landing.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&survey=1&cityMast=1&mission=stairs&auto=1&hold=1',tag:'mast-resume',args:['--ww-hidden','--mute-audio']});
try{
 const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await ready();
 const before=await p.evaluate(async()=>{
  const g=window.__game,c=g.city,m=c.chapters.mast;
  const {parkPoint}=await import('/src/city/summit-park.js');
  const original=localStorage.getItem('ww.city.v1');
  g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.8);
  const dead=m.guards.specs[0].id;
  c.chapters.restore({done:['winter','cups','vera','rustaveli'],mast:{running:true,phase:'east',guards:{[dead]:{hp:0}}}});
  g.player.teleport(parkPoint(0,7,.04),0);
  g.step(1.4);
  const saved=c.save(),snap=JSON.parse(localStorage.getItem('ww.city.v1.mast-test'));
  return {saved,point:g.player.pos.toArray(),dead,guards:g.ai.enemies.filter(e=>e.mastGuard).length,phase:snap?.chapters?.mast?.phase,
   isolated:localStorage.getItem('ww.city.v1')===original,errors:g.errors}
 });
 console.log(before);assert.ok(before.saved&&before.isolated);assert.equal(before.phase,'east');assert.deepEqual(before.errors,[]);
 await p.reload();await ready();
 const out=await p.evaluate(dead=>{
  const g=window.__game,c=g.city,i=g.input,F=c.funicular;
  g.step(1);
  const upper={phase:c.chapters.mast.phase,point:g.player.pos.toArray(),dead:c.chapters.mast.snapshot().guards[dead],
   guards:g.ai.enemies.filter(e=>e.mastGuard).length,grounded:g.player.grounded,prompt:g.player.promptText};
  i.tap('interact');g.step(2);const boarded=F.active;
  i.tap('jump');g.step(.85);
  const lower=F.locations[0],p=g.player.pos;
  return {upper,boarded,phase:c.chapters.mast.phase,lower:Math.hypot(p.x-lower.x,p.z-lower.z),errors:g.errors}
 },before.dead);
 console.log(out);assert.deepEqual(out.errors,[]);assert.equal(out.upper.phase,'east');
 assert.equal(out.upper.dead.hp,0);assert.equal(out.upper.guards,before.guards);
 assert.ok(out.upper.grounded&&out.upper.point.every((v,j)=>Math.abs(v-before.point[j])<.2));
 assert.ok(out.boarded&&out.lower<2);assert.equal(out.phase,'east')
}finally{await close()}
