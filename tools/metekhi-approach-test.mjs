import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {builder,peaceBridge} from '../src/cine/landmarks.js';
globalThis.location={search:'?city=1&survey=1'};
const {Batch}=await import('../src/world/batch.js');
const {buildGeo}=await import('../src/world/geo.js');
const {face}=await import('../src/world/arch.js');
const {dressBridge,approaches}=await import('../src/world/metekhi-approach.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(data),f=face([-84,-236],[-22,-272]),y=-3.2;
const [west,east]=approaches(G,f,y);

test('Metekhi bends stay beyond the city and meet both deck edges',()=>{
 const up=(a,b,c)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
 for(const s of [1,-1]){
  assert.deepEqual(west.at(-1)(s),f.F(-14,y,s*9));
  assert.deepEqual(east[0](s),f.F(f.len+14,y,s*9));
  const [x,h,z]=west[0](s);
  assert.equal(z,-180);
  assert.ok(Math.abs(G.heightAt(x,z)-h)<.1)
 }
 const roads=data.roads.filter(r=>r.cls==='secondary').flatMap(r=>r.pts);
 for(const path of [west,east]){
  for(const p of path)for(const s of [-1,1])assert.ok(p(s)[2]<=-180);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   assert.ok(up(a(1),b(1),b(-1))>0&&up(a(1),b(-1),a(-1))>0);
   const [x,,z]=b();
   if(b!==west.at(-1))assert.ok(roads.some(([X,Z])=>X===x&&Z===z))
  }
 }
});

test('bridge details stay in existing static batches',()=>{
 const b=new Batch();
 dressBridge(G,b,f,y);
 const skyline=builder();peaceBridge(skyline);
 const g=skyline.build().geometry;
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
 console.log({road:b.tris(),foot:g.attributes.position.count/3});
 assert.ok(b.tris()<1250);
 assert.ok(g.attributes.position.count/3<3400);
 g.computeBoundingBox();assert.ok(g.boundingBox.min.y<=-7&&g.boundingBox.max.y>=15)
});
