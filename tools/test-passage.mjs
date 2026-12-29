import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const survey=!process.argv.includes('--compact');
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1'+(survey?'&survey=1':''),tag:'travel',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const stats=await p.evaluate(async()=>{
  const g=window.__game;
  g.step(.7);
  const {arrival,refusal}=await import('/src/city/passage.js');
  const {districtAt}=await import('/src/city/occupation.js');
  for(const q of ['baths','stairs','winter','rustaveli','vera','mast'])g.city.progression.award('mission:'+q,{});
  for(let i=0;i<4;i++)g.city.progression.award('relay:'+i,{});
  if(g.city.war?.active)for(const d of ['stairs','liberty','rustaveli','vera','mast'])g.city.war.win(d);
  const saved=g.story.snapshot();saved.roaming=true;g.story.restore(saved);
  g.step(.5);g.weapons.holstered=true;
  const ids=['baths','stairs','liberty','rustaveli','vera','mast'];
  const sites=ids.map(id=>[id,arrival(g,id)?.at.toArray()]);
  g.input.tap('map');g.step(.2);
  return {sites,deny:refusal(g,'stairs'),here:districtAt(g.player.pos),saved:g.city.save(),errors:g.errors}
 });
 console.log(JSON.stringify(stats));
 await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');
 await p.keyboard.press('Enter');console.log(await p.locator('.control-guide').innerText());
 await p.keyboard.press('Enter');
 const after=await p.evaluate(async()=>{
  const g=window.__game;g.step(.9);
  const {districtAt}=await import('/src/city/occupation.js');
  return {at:districtAt(g.player.pos),pos:g.player.pos.toArray(),open:!!document.querySelector('.campaign-map.on'),stored:JSON.parse(localStorage.getItem('ww.city.v1'))?.checkpoint?.player?.pos,errors:g.errors}
 });
 console.log(after);
 assert.deepEqual(after.errors,[]);assert.equal(after.at,'stairs');assert.equal(after.open,false);
 assert.ok(stats.sites.every(([,a])=>a));assert.ok(after.stored[0]<-205)
}finally{await close()}
