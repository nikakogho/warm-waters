// Stage prior outcomes, Gia and a cleared room. Exercise the actual E prompt.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'picks',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const r=await p.evaluate(async()=>{
  const g=window.__game,{input:i,player:p,city:c}=g;
  const {underground:at}=await import('/src/city/shelter-geometry.js');
  g.render=()=>{};
  g.step(.4);
  for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  g.step(5);
  if(!g.weapons.holstered)i.tap('holster');
  g.step(.6);
  const {watches}=await import('/src/city/shelter.js');
  const health=Object.fromEntries(watches().map(e=>[e.id,0]));
  c.chapters.restore({done:['winter','cups'],shelter:{running:true,bits:3,off:true,health}});
  c.deadLetter.restore({phase:'saved',reported:true});
  const s=c.chapters.shelter;
  p.teleport(at(-19.2,58.54,.08),0);p.pitch=-.56;
  g.step(.6);
  const without=s.locations().length;
  c.deadLetter.restore({phase:'saved',reported:false});g.step(.35);
  const choices=s.locations().length,hint=p.promptText;
  i.set('interact',true);g.step(1.5);const partial=s.snapshot().bits;
  g.step(2.3);i.clear();g.step(.3);
  return {without,choices,hint,partial,state:s.snapshot().bits,next:s.target(),errors:g.errors}
 });
 console.log(r);
 assert.equal(r.without,1);assert.equal(r.choices,2);assert.match(r.hint,/Nino/i);
 assert.equal(r.partial,3);assert.equal(r.state,7);assert.match(r.next.label,/Restore power/);assert.deepEqual(r.errors,[])
}finally{await close()}

