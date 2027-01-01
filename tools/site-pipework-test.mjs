import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {buildPipework} from '../src/city/site-pipework.js';

for(const [kind,x,z] of [['base',-47,-36.72],['prison',-27,-20.72]]){
 test(kind+' steam main stays against the wall above the station',()=>{
  const B=new Batch(),y=24;
  buildPipework(B,{y},kind);
  assert.equal(B.lod,0);
  let triangles=0,bytes=0;
  for(const [key,b] of B.b){
   assert.match(key,/^opaque\|1\|/);
   const g=B.geometry(b);
   triangles+=g.index.count/3;
   bytes+=g.index.array.byteLength;
   for(const attr of Object.values(g.attributes))bytes+=attr.array.byteLength;
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(p.getX(i)-x)<1.25);
    assert.ok(p.getY(i)>y+1.87&&p.getY(i)<y+3.45);
    assert.ok(p.getZ(i)>z-.003&&p.getZ(i)<z+.2);
   }
  }
  assert.equal(triangles,583);
  assert.equal(bytes,71326);
 });
}
