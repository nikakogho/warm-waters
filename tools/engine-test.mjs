import test from 'node:test';
import assert from 'node:assert/strict';
import {ENGINE,TYRE} from '../src/vehicles/tune.js';
import {fresh,strain,run,patch,fixWheel,saveEngine,restoreEngine,bay} from '../src/vehicles/engine.js';
import {variants} from '../src/vehicles/transport.js';
const car=()=>{const k={running:true,wreck:false,body:{power:1,wake(){},wheels:[0,1,2,3].map(()=>({air:1,leak:0}))}};fresh(k);return k};
test('a sound or lightly hurt engine pulls exactly as before',()=>{
 const k=car();run(k,1);assert.equal(k.body.power,1);strain(k,.3);run(k,1);assert.equal(k.body.power,1)
});
test('wear announces each stage once and ends dead',()=>{
 const k=car(),seen=[];for(let i=0;i<60;i++){const s=strain(k,.03);if(s)seen.push(s)}
 assert.deepEqual(seen,['rough','stall','dead']);run(k,.1);assert.equal(k.body.power,0);assert.equal(k.engine,0)
});
test('a failing engine cuts out for a moment, then catches again; it never stays off',()=>{
 const k=car();k.engine=.15;let off=0,longest=0,cuts=0,t=0;
 for(let i=0;i<120*60;i++){if(run(k,1/60)==='cut')cuts++;if(k.body.power===0){off++;t++;longest=Math.max(longest,t)}else t=0}
 assert.ok(cuts>8&&cuts<25,cuts);assert.ok(longest/60<=ENGINE.out[1]+.05);assert.ok(off/7200<.35);
 k.engine=.5;k.cut=1;run(k,.1);assert.ok(k.body.power>ENGINE.pull&&k.body.power<1)
});
test('roadside work: engine patched not renewed, one spare, then a patch that holds',()=>{
 const k=car();assert.equal(patch(k),false);k.engine=0;assert.ok(patch(k));assert.equal(k.engine,ENGINE.patched);run(k,.1);assert.equal(k.body.power,1);
 const w=k.body.wheels;w[0].air=0;w[3].air=0;w[3].leak=.5;assert.equal(fixWheel(k,1),false);
 assert.equal(fixWheel(k,0),'spare');assert.equal(w[0].air,1);assert.equal(fixWheel(k,3),'patched');assert.equal(w[3].air,TYRE.patched);assert.equal(w[3].leak,0);
 assert.equal(fixWheel(k,3),false);k.wreck=true;w[0].air=0;k.engine=0;assert.equal(fixWheel(k,0),false);assert.equal(patch(k),false)
});
test('saves: nothing for a sound car, damage back, bad data ignored',()=>{
 const k=car();assert.equal(saveEngine(k),null);k.engine=.2;k.spare=0;const v=JSON.parse(JSON.stringify(saveEngine(k))),n=car();restoreEngine(n,v);
 assert.equal(n.engine,.2);assert.equal(n.spare,0);assert.ok(n.body.power<1);
 for(const bad of [undefined,null,{engine:NaN},{engine:4},{engine:'x',spare:9}]){restoreEngine(n,bad);assert.equal(n.engine,1);assert.equal(n.spare,1);assert.equal(n.body.power,1)}
});
test('the engine bay is the front of every chassis',()=>{for(const kit of [undefined,...Object.values(variants)])assert.ok(bay(kit)<(kit?.bike?0:-.9)&&bay(kit)>-(kit?.extents[1]||1.9))});
