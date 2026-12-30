import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBetlemiReminder} from '../src/story/betlemi-reminder.js';
import baths from '../src/missions/baths.js';
import {RADIO} from '../src/story/lines.js';
function scene(){
 const said=[],story={roaming:true,talking:false,rescued:['c0','c1']},flags={covered:false};
 const g={ai:{alert:'calm'},player:{alive:true,pos:{x:-12,y:0,z:-13}},world:{markers:{cages:[{id:'c0'},{id:'c1'}]}},city:{meetup:{x:-464,z:-131.5},pin:null,occupation:{wanted:false}}};
 const r=createBetlemiReminder(g,story,()=>flags.covered),run=(s,fn)=>{for(let k=0;k<s*10;k++){fn?.(k/10);r.update(.1,(id,o)=>{assert.ok(o.valid());said.push(id);return true})}};
 return {g,story,flags,said,r,run}
}
test('one line after a minute without coming closer, and never again',()=>{
 const s=scene();s.run(59);assert.deepEqual(s.said,[]);s.run(3);assert.deepEqual(s.said,['toBetlemi']);s.run(300);assert.equal(s.said.length,1);
 s.r.reset();s.run(62);assert.equal(s.said.length,2,'a new start may say it again')
});
test('who is on the way hears nothing, however long it takes',()=>{
 const s=scene();s.run(240,()=>{s.g.player.pos.x-=.15});assert.deepEqual(s.said,[]);
 const near=scene();near.g.player.pos.x=-400;near.g.player.pos.z=-131;near.run(200);assert.deepEqual(near.said,[])
});
test('it stays silent in a fight, under a search, with a pin, a prisoner left, or before he roams',()=>{
 for(const [name,f] of [['fight',s=>{s.g.ai.alert='combat'}],['search',s=>{s.g.city.occupation.wanted=true}],['order',s=>{s.g.city.occupation.inspection={active:true}}],['pin',s=>{s.g.city.pin={x:0,z:0}}],['prisoner',s=>{s.story.rescued=['c0']}],['mission',s=>{s.story.roaming=false}],['dead',s=>{s.g.player.alive=false}],['no city',s=>{s.g.city=undefined}]]){
  const s=scene();f(s);s.run(200);assert.deepEqual(s.said,[],name)}
});
test('it waits for a card, the map or a voice to end',()=>{
 const s=scene();s.flags.covered=true;s.run(90);assert.deepEqual(s.said,[]);s.flags.covered=false;s.story.talking=true;s.run(5);assert.deepEqual(s.said,[]);
 s.story.talking=false;s.run(1);assert.deepEqual(s.said,['toBetlemi'])
});
test('The Baths brings it along without disturbing the cable',()=>{
 const line=RADIO.toBetlemi;assert.equal(line.once,1);assert.equal(line.v.length,1);assert.equal(line.v[0].length,1);
 const s=scene();s.g.ai.enemies=[];s.g.world.markers.ziplines=[];s.g.player.mode='walk';
 const x=baths.script(s.g,s.story);x.reset();x.update(.1);assert.equal(x.open,false);
 const said=[];for(let k=0;k<620;k++)x.roam(.1,id=>{said.push(id);return true});assert.deepEqual(said,['toBetlemi'])
});
