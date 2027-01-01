import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {portals,pointAt} from '../src/metro/entrances.js';
import {buildForecourts} from '../src/metro/forecourt.js';

test('M1 cases and lamps leave outward foot traffic clear at both street grades',()=>{
 const B=new Batch(),records=[],ground=(x,z)=>x*.024+z*.008;
 buildForecourts({scan:{put(...a){records.push(a)}}},B,{ground},null);
 assert.equal(records.filter(a=>a[0]==='industrial_wall_lamp').length,4);
 assert.equal(records.filter(a=>a[0]==='planter_box_02').length,1);
 assert.equal(records.length,8);
 for(const [,x,y,z,,,options] of records){
  assert.ok(options.range<=44);
  for(const s of portals){
   const [a,b]=pointAt(s,.55);
   assert.ok(Math.hypot(x-a,z-b)>3.7);
   assert.ok(Math.hypot(x-s.x,z-s.z)>3.7)
  }
  assert.ok(y>ground(x,z))
 }
 let vertices=0;
 for(const b of B.b.values()){
  vertices+=b.v;
  for(let j=0;j<3*b.v;j+=3){
   const [x,y,z]=b.p.subarray(j,j+3);
   const s=portals.find(a=>Math.hypot(a.x-x,a.z-z)<6);
   assert.ok(s);assert.ok(y-ground(s.x,s.z)>.066);
   const depth=(x-s.x)*Math.sin(s.yaw)+(z-s.z)*Math.cos(s.yaw);
   assert.ok(depth<.27)
  }
 }
 assert.ok(vertices>0&&vertices<3000)
});
