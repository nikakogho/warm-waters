import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCableCue} from '../src/story/cable-cue.js';
import baths from '../src/missions/baths.js';
import {RADIO} from '../src/story/lines.js';
const v=(x,z,y=0)=>({x,y,z});
function scene(){
 const north={id:'north1',alive:true,state:'patrol',pos:v(-27.5,-31.5),home:v(-27.5,-31.5),route:[v(-27.5,-31.5),v(-27.5,-24.5)],ri:0,moving:false,speed:0};
 const street={id:'street1',alive:true,state:'patrol',pos:v(-43,24),route:[v(-43,24),v(-43,4),v(-47,52)],ri:0,moving:false,speed:0};
 const said=[];let id=0;
 const story={talking:false,hush(){},cue(k){said.push(k);return true}};
 const g={ai:{enemies:[north,street],alert:'calm'},player:{mode:'walk',pos:v(-120.6,17.6,45)},world:{markers:{ziplines:[{from:v(-120.6,17.6,47),to:v(-31.5,-27.4,2)}]}}};
 const c=createCableCue(g,story,{landing:'north1',street:'street1'}),run=s=>{for(let k=0;k<s*30;k++)c.update(1/30)};
 const walk=(e,ri)=>{e.moving=true;e.speed=1.3;e.ri=ri},stop=e=>{e.moving=false;e.speed=0;e.pos=e.route[e.ri]};
 return {g,north,street,story,said,c,run,walk,stop}
}
test('she waits while he stands or walks, and says now when he has just stopped',()=>{
 const s=scene();s.run(4);assert.deepEqual(s.said,['cableWait'],'nobody saw him stop: no promise');
 s.walk(s.north,1);s.run(4);assert.equal(s.said.length,1);
 s.stop(s.north);s.run(3);assert.deepEqual(s.said,['cableWait','cableNowFirst']);
 s.walk(s.north,0);s.run(5);s.stop(s.north);s.run(3);assert.deepEqual(s.said.slice(2),['cableNow'],'the warning is said once')
});
test('the man in the street holds it back only on his way up',()=>{
 for(const [ri,z,n] of [[1,16,0],[1,45,1],[2,16,1]]){
  const s=scene();s.walk(s.north,1);s.run(1);s.walk(s.street,ri);s.street.pos=v(-43,z);s.stop(s.north);s.run(2);
  assert.equal(s.said.filter(k=>/Now/.test(k)).length,n,'ri '+ri+' z '+z);
  assert.equal(s.said.includes('cableStreet'),!n,'and she says why')
 }
});
test('silent away from the board, in a fight, on the wire, without the man and while Nanuli speaks',()=>{
 for(const f of [s=>s.g.player.pos.x=-110,s=>s.g.ai.alert='combat',s=>s.g.player.mode='zip',s=>s.north.alive=false,s=>s.north.state='search',s=>s.story.talking=true]){
  const s=scene();f(s);s.run(1);s.walk(s.north,1);s.run(2);s.stop(s.north);s.run(2);assert.deepEqual(s.said,[])
 }
});
test('only the first mission has it, its lines are Tako\'s, and it changes nobody',()=>{
 assert.equal(typeof baths.script,'function');for(const k of ['cableWait','cableStreet','cableNow','cableNowFirst'])for(const l of RADIO[k].v[0])assert.equal(l[0],'Tako');
 const s=scene();const before=JSON.stringify([s.north,s.street]);s.run(5);assert.equal(JSON.stringify([s.north,s.street]),before)
});

test('an early ride clears Wait without blocking travel or issuing another signal',()=>{
 const s=scene(),hidden=[];s.g.ui={hideSubtitle:id=>hidden.push(id)};
 s.run(1);s.g.player.mode='zip';s.run(.1);s.walk(s.north,1);s.run(.5);s.stop(s.north);s.run(1);
 assert.deepEqual(s.said,['cableWait']);assert.ok(hidden.includes('cableWait'));
 assert.equal(s.g.player.mode,'zip')
});
test('a new stride, approach, missing guard or alert retracts the signal before boarding',()=>{
 for(const change of [s=>s.walk(s.north,0),s=>{s.walk(s.street,1);s.street.pos=v(-43,16)},s=>s.g.ai.enemies.shift(),s=>s.g.ai.alert='combat']){
  const s=scene(),hidden=[];s.g.ui={hideSubtitle:id=>hidden.push(id)};
  s.walk(s.north,1);s.run(1);s.stop(s.north);s.run(.3);
  assert.equal(s.said.at(-1),'cableNowFirst');change(s);s.run(.2);
  assert.ok(hidden.includes('cableNowFirst'));assert.equal(s.c.open,false)
 }
});
