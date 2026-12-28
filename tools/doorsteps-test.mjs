import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {covered,landing,crossed,chapterEntries} from '../src/city/doorsteps.js';
import {makeSurvey} from '../src/city/ribbon.js';
import {Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {returnTrip,cityKey} from '../src/city/trips.js';
globalThis.location={search:'?city=1&survey=1'};
const {layout}=await import('../src/city/survey.js');
const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const {roads,distance}=makeSurvey(data),u={...layout(roads),roads,ground:()=>2};
test('all three pedestrian gates leave the kerb and centre aisle open',()=>{
 const C=new Colliders(),ph=new Physics();chapterEntries(C,u);ph.build(C.build());
 for(const id of covered){
  const {at,yaw,local}=landing(u,id);
  const vector=new Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  for(const x of [-.5,0,.5]){
   const [a,b]=at(x,0),[i,j]=local({x:a,z:b});
   assert.ok(Math.abs(i-x)+Math.abs(j)<1e-6);
   const hit=ph.raycast(new Vector3(a,3,b),vector,5);
   assert.ok(hit?.distance>3&&hit.distance<3.4,id);
   assert.ok(distance(a,b)>10.7,id);
   assert.ok(distance(...at(x,-3))>13.5,id)
  }
  const [a,b]=at(1.26,0);
  assert.ok(ph.raycast(new Vector3(a,3,b),vector,1)?.distance<1)
 }
});
test('a forward crossing launches once, restoring inside or passing the kerb cannot',()=>{
 assert.equal(crossed([0,-2.1],[0,-2.2]),true);
 for(const [from,to] of [[null,[0,-2.3]],[[0,-2.45],[0,-2.5]],[[0,-2.4],[0,-2]],[[0,1],[0,-2.2]],[[2,-2],[2,-2.25]]]){
  assert.equal(crossed(from,to),false)
 }
});
test('on abort or success face the street without changing city position or equipment',()=>{
 for(const completed of [true,false]){
  let data={survey:true,chapters:{done:['winter'],away:'cups',exitYaw:3.45},checkpoint:{player:{pos:[1,2,3],yaw:.31,pitch:-.27,medkits:2}}};
  const store={getItem:()=>JSON.stringify(data),setItem:(key,value)=>{assert.equal(key,cityKey);data=JSON.parse(value)}};
  assert.ok(returnTrip('cups',completed,store));
  assert.deepEqual(data.checkpoint.player,{pos:[1,2,3],yaw:3.45,pitch:0,medkits:2});
  assert.equal(data.chapters.exitYaw,undefined);
  assert.equal(data.chapters.done.includes('cups'),completed);
  assert.equal(returnTrip('cups',completed,store),false)
 }
});
