import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('No. 5 north linen counter stays behind player clearance, with headroom under the awning',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo}=await import('../src/world/geo.js');
 const {linenHatch}=await import('../src/world/baths-linen.js');
 const {L}=await import('../src/world/textures.js');
 const {Batch}=await import('../src/world/batch.js');
 const {face}=await import('../src/world/arch.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),B=new Batch(),a=[33.7,-46.4],b=[6.3,-47.5],f=face(a,b);
 const before=G.H.slice();
 linenHatch(G,B,a,b);
 assert.deepEqual(G.H,before);
 const apron=new Set();
 let tris=0;
 for(const chunk of B.b.values()){
  tris+=chunk.v/2;
  for(let i=0;i<chunk.v*3;i+=3){
   const [x,y,z]=chunk.p.subarray(i,i+3);
   if(chunk.f[i/3*4]===L.pavers){
    assert.ok(Math.abs(y-G.heightAt(x,z)-.009)<1e-5);
    assert.ok(Math.abs(chunk.u[i/3*2]-x/3)<1e-5);
    assert.ok(Math.abs(chunk.u[i/3*2+1]-z/3)<1e-5);
    if(i%12===0)apron.add([x,z].join());
    continue
   }
   const d=(x-a[0])*f.nx+(z-a[1])*f.nz,h=y-G.heightAt(x,z);
   assert.ok(d>-.222&&d<.96);
   if(h<1.93)assert.ok(d<.28,[x,y,z,d,h].join(','));
   assert.ok(Math.hypot(x-19,z+48.5)>1.14||h>1.93)
  }
 }
 assert.ok(apron.has('19,-49')&&apron.has('20,-51')&&apron.has('18,-48'));
 assert.ok(!apron.has('17,-50'));
 assert.ok(tris>0&&tris<=840,tris+' hatch triangles');
 console.log({tris})
});
