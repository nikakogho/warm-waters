import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1&survey=1',tag:'nardi',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const state=await p.evaluate(()=>{
  const g=window.__game,P=g.player;
  g.step(.65);
  const {x,z}=g.city.residents.table;
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z+1.45)+.09,z+1.45),0);
  P.pitch=-.36;g.step(.65);g.render(0);
  const prompt=P.promptText;
  g.input.tap('interact');g.step(.05);
  return {prompt,state:g.state,xp:g.city.progression.xp,errors:g.errors}
 });
 console.log(state);assert.match(state.prompt,/Nardi/);
 await p.locator('#race article').screenshot({path:'shots/milestones/nardi.png',timeout:6000});
 for(let n=0;n<40&&await p.locator('#race nav button').count();n++)await p.keyboard.press('1');
 const result=await p.locator('#race h2').innerText({timeout:3000});
 console.log(result);assert.match(result,/win/);
 await p.keyboard.press('Escape');
 const after=await p.evaluate(()=>{const g=window.__game;g.step(.15);return {state:g.state,xp:g.city.progression.xp,errors:g.errors}});
 console.log(after);assert.equal(after.state,'playing');assert.deepEqual(after.errors,[]);
 assert.equal(after.xp,state.xp+(result==='You win'?40:0));
}finally{await close()}
