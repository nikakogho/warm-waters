import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('No. 5 north linen counter stays behind player clearance, with headroom under the awning',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo}=await import('../src/world/geo.js');
 const {linenHatch}=await import('../src/world/baths-linen.js');
 const {Batch}=await import('../src/world/batch.js');
 const {face}=await import('../src/world/arch.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),B=new Batch(),a=[33.7,-46.4],b=[6.3,-47.5],f=face(a,b);
 linenHatch(G,B,a,b);
 let tris=0;
 for(const chunk of B.b.values()){
  tris+=chunk.v/2;
  for(let i=0;i<chunk.v*3;i+=3){
   const [x,y,z]=chunk.p.subarray(i,i+3);
   const d=(x-a[0])*f.nx+(z-a[1])*f.nz,h=y-G.heightAt(x,z);
   assert.ok(d>-.222&&d<.96);
   if(h<1.93)assert.ok(d<.28,[x,y,z,d,h].join(','));
   assert.ok(Math.hypot(x-19,z+48.5)>1.14||h>1.93)
  }
 }
 assert.ok(tris>0&&tris<=840,tris+' hatch triangles');
 console.log({tris})
});
