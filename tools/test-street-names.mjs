import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'street-names',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:95000});
 const labels=await p.evaluate(()=>{
  const g=window.__game,u=g.world.uptown;
  g.step(.5);for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.5);
  const rows=[];
  for(const q of u.courtyards){
   g.player.teleport(q.at((q.start+q.end)/2,.2,.06),q.yaw);g.step(.8);
   rows.push(document.querySelector('.zone-readout').textContent)
  }
  return {rows,errors:g.errors}
 });
 console.log(labels);fs.mkdirSync('shots/milestones',{recursive:true});
 await p.screenshot({path:'shots/milestones/street-names.jpg',quality:90});
 assert.deepEqual(labels.errors,[]);assert.equal(labels.rows.length,3);
 for(const [i,name] of ['Besiki','Lermontovi','Kiacheli'].entries())assert.ok(labels.rows[i].includes(name+' yard'));
}finally{await close()}
