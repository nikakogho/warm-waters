import test from 'node:test';
import assert from 'node:assert/strict';
import {startChapterReplay} from '../src/city/replay-chapters.js';
import {landing} from '../src/city/doorsteps.js';
import stairs from '../src/missions/stairs.js';

function fixture(){
 const log=[],markers={enemySpawns:stairs.enemies,alarms:stairs.alarms.map(id=>({id}))};
 const uptown={survey:true,cityMast:true,chapters:{cups:[2,3],vera:[-2,3],rustaveli:[4,3],mast:[5,6]},
  roads:[[[0,0],[10,8]],[[0,0],[10,10]]],ground:()=>2};
 const chapters={kitchen:{},shelter:{},avenue:{},mast:{},
  restore(s){this.saved=s;this.nextId=['winter','cups','vera','rustaveli','mast'].find(id=>!s.done.includes(id))}};
 return {mission:stairs,city:{chapters},world:{uptown,markers,groundAt:uptown.ground,setAlarmDisabled:id=>log.push(id)},
  bus:{emitTo:(...args)=>log.push(args)},weapons:{},story:{enterRoaming(){this.roaming=true}},
  player:{teleport(pos,yaw){this.pos=pos;this.yaw=yaw}},log,
  startMission(d,o){log.push([d,o,markers.enemySpawns]);return true}}
}

const done=['winter'];
for(const id of ['cups','vera','rustaveli','mast']){
 const expected=[...done];done.push(id);
 test(id+' begins at a live city entrance, with no backdated awards or garrison',()=>{
  const g=fixture();
  assert.equal(startChapterReplay(g,id,'rebel'),true);
  assert.deepEqual(g.log,[['rebel',{skipIntro:true},[]],...stairs.alarms.flatMap(id=>[id,['ai','alarm:disabled',{id}]])]);
  assert.equal(g.world.markers.enemySpawns,stairs.enemies);
  assert.deepEqual(g.city.chapters.saved,{done:expected});
  assert.equal(g.story.roaming,true);assert.equal(g.weapons.holstered,true);
  if(id==='cups'||id==='vera'){
   const gate=landing(g.world.uptown,id),[a,b]=gate.local(g.player.pos);
   assert.ok(Math.abs(a)<1e-6&&Math.abs(b-2.5)<1e-6);
   assert.equal(g.player.yaw,gate.yaw)
  }
  assert.equal(g.player.pos.y,2.08)
 })
}
test('unsupported routes and invalid pavement do not reset gameplay',()=>{
 for(const id of ['winter','stairs','unknown','cups','mast','vera']){
  const g=fixture();
  if(id==='cups')g.world.uptown.survey=false;
  if(id==='mast')g.world.uptown.cityMast=false;
  if(id==='vera')g.world.groundAt=()=>NaN;
  assert.equal(startChapterReplay(g,id,'rebel'),false);
  assert.deepEqual(g.log,[])
 }
});
test('failed reset leaves shared world markers intact',()=>{
 const g=fixture();g.startMission=()=>{throw Error('reset')};
 assert.throws(()=>startChapterReplay(g,'cups','rebel'),/reset/);
 assert.equal(g.world.markers.enemySpawns,stairs.enemies)
});
