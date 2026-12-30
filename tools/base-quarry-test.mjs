import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location={search:'?city=1&survey=1'};
const {buildGeo}=await import('../src/world/geo.js');
const {bathsBase}=await import('../src/city/base-sites.js');
const {quarryBank}=await import('../src/city/base-quarry.js');
const {Batch}=await import('../src/world/batch.js');
test('quarry ledges stay outside the Baths deck and share the far atlas budget',()=>{
 const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),s=bathsBase(),B=new Batch({chunk:175});
 quarryBank(B,G,s);
 assert.ok(B.tris()>0&&B.tris()<4800);
 let count=0;
 for(const batch of B.b.values())for(let j=0;j<batch.v;j++){
  const [x,y,z]=batch.p.subarray(j*3,j*3+3);
  assert.ok([x,y,z].every(Number.isFinite));
  assert.ok(!s.inside(x,z),'deck intersection at '+x+','+z);
  if(y>70)count++;
 }
 assert.ok(count>100);
});
