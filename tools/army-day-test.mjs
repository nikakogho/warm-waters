// The shared limits for raids, roof snipers and daily life.
import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from 'three';
globalThis.location={search:'?city=1'};
const {Bus}=await import('../src/core/bus.js'),{installArmyDay,LIMIT,NEAR}=await import('../src/city/army-day.js');
const make=()=>{const g={bus:new Bus(),player:{pos:new Vector3(),eye:()=>new Vector3(0,1.7,0)},camera:{getWorldDirection:v=>v.set(0,0,-1)},physics:{lineOfSight:()=>true},city:{}};return {g,day:installArmyDay(g)}};
test('never more heads around the player than the limit, and room again when a scene ends',()=>{
 const {day}=make();const a=day.take('a',{x:0,z:60,men:LIMIT.men});assert.ok(a);
 assert.equal(day.take('b',{x:0,z:-90,men:1}),null);
 assert.ok(day.take('far',{x:0,z:NEAR+90,men:4}),'one far off does not count');
 a.end();assert.ok(day.take('b',{x:0,z:-90,men:1}))
});
test('a higher difficulty has more of it and sooner, a squad and a raid fit on each',async()=>{
 const {DIFFICULTY}=await import('../src/core/difficulty.js'),{g,day}=make(),seen=[];
 for(const id of ['story','rebel','partisan']){g.difficulty=DIFFICULTY[id];seen.push({...day.limit,wait:day.wait(300)});assert.ok(day.limit.men>=6)}
 assert.deepEqual({...seen[1],wait:0},{...LIMIT,wait:0});
 for(const i of [0,1]){assert.ok(seen[i].men<seen[i+1].men&&seen[i].snipers<seen[i+1].snipers);assert.ok(seen[i].wait>seen[i+1].wait)}
});
test('two scenes never share a pavement, a sniper may stand above one',()=>{
 const {day}=make();assert.ok(day.take('a',{x:0,z:60,men:2}));
 assert.equal(day.take('b',{x:20,z:60,men:2}),null);assert.ok(day.take('roof',{x:5,z:60,snipers:1}))
});
test('nothing appears in front of him, a restart clears everything',()=>{
 const {g,day}=make();assert.equal(day.unseen({x:0,y:0,z:-60}),false);assert.equal(day.unseen({x:0,y:0,z:60}),true);assert.equal(day.unseen({x:0,y:0,z:5}),false);
 day.take('a',{x:0,z:60,men:2});g.bus.emit('reset');assert.equal(day.leases.size,0)
});
